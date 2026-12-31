import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import { db, useRow } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { todayISO } from '@/domain/dates';
import { canManage } from '@/domain/permissions';
import { isTransportTicket } from '@/domain/tickets';
import type { PlanEvent } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { useTogether } from '@/features/common/SaveFor';
import { goBackOr, planEventPath, planningPath, ticketsPath } from '@/features/planning/planDisplay';
import { ImportBookingSheet, itemFromDocument, needsWholeBooking, saveImport, TripUnavailable, type PendingImport } from '@/features/trip';
import { t } from '@/i18n';
import { pickTicketDocument, pickTicketImage, type DocumentResult, type PickedDocument } from '@/services/documents';
import { deleteFile } from '@/services/files';
import { haptics } from '@/services/haptics';
import { attachTicketToEvent, createTicket } from '@/services/tickets';
import { ActionSheet, Button, Card, Divider, Icon, ListRow, Screen, ScreenHeader, Text, useTheme, useToast, type IconName } from '@/ui';

import { TicketForm } from './TicketForm';
import { WalletImportSheet } from './WalletImportSheet';
import { analyseTicketFile } from './analyseTicket';
import { emptyDetection, scopeAfterImport, type TicketDetection, type TicketScope } from './ticketModel';

type Source = 'document' | 'library' | 'camera';

/**
 * Ajout d'un billet : on l'importe (ou on le saisit), puis on vérifie ce qui a été reconnu. Un billet de TRANSPORT
 * depuis « Billets et papiers » ; un concert, un musée ou un événement depuis « Programme » (`?for=program`).
 */
export default function NewTicketScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <NewTicket ctx={ctx} />;
}

function NewTicket({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me } = ctx;
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const together = useTogether(trip, me.id);
  const params = useLocalSearchParams<{ for?: string; event?: string; mail?: string }>();
  // Billet d'une excursion ou d'un logement déjà au programme : il s'y relie au lieu de créer un second événement.
  const linked = useRow('planEvents', params.event);
  const forEvent = linked && linked.tripId === tripId && canManage(linked, me.id) && !linked.ticketId ? linked : null;
  const [scope, setScope] = useState<TicketScope>(params.for === 'program' ? 'program' : 'transport');
  const [importMenu, setImportMenu] = useState(false);
  // « Plusieurs à la fois, ou un mail » : tout est ajouté en privé au voyage (billets, étapes, prix).
  // `?mail=1` (« Lire ma confirmation » d'Excursions) l'ouvre tout de suite.
  const [severalOpen, setSeveralOpen] = useState(params.mail === '1');
  const [severalKey, setSeveralKey] = useState(0);
  // Réservation déjà lue (`read`) : un aller-retour sur un seul PDF, un hôtel avec ses deux dates.
  const [read, setRead] = useState<PendingImport | null>(null);
  const openSeveral = (found: PendingImport | null = null) => {
    setRead(found);
    setSeveralKey((key) => key + 1);
    setSeveralOpen(true);
  };
  const [step, setStep] = useState<'source' | 'form'>('source');
  const [picked, setPicked] = useState<PickedDocument | null>(null);
  const [detection, setDetection] = useState<TicketDetection>(emptyDetection);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [walletOpen, setWalletOpen] = useState(false);
  // Choix fait dans la feuille Wallet : le sélecteur ne s'ouvre qu'une fois la feuille fermée.
  const afterWallet = useRef<Source | null>(null);

  // Fichier importé mais billet jamais enregistré (retour arrière) : on ne laisse pas traîner la copie.
  const pendingFile = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (pendingFile.current) void deleteFile(pendingFile.current);
    },
    [],
  );

  const dropPending = () => {
    if (pendingFile.current) void deleteFile(pendingFile.current);
    pendingFile.current = null;
  };

  const leave = () => goBackOr(forEvent ? planEventPath(tripId, forEvent.id) : scope === 'program' ? planningPath(tripId) : ticketsPath(tripId));

  /** La confirmation d'un logement déjà au programme : il a son titre, ses dates et son adresse, il ne manque que le document. */
  const joinStay = async (stay: PlanEvent, document: PickedDocument, found: TicketDetection) => {
    const { startsAt, startTimezone: timezone, title, location } = stay;
    const ticket = await createTicket(
      tripId,
      {
        type: 'hotel',
        title,
        location,
        startsAt,
        timezone,
        file: document.file,
        fileKind: document.fileKind,
        fileName: document.fileName,
        barcode: found.barcode,
        reference: found.reference || stay.reference,
      },
      me.id,
    );
    pendingFile.current = null;
    await attachTicketToEvent(ticket.id, stay.id, me.id);
    toast.show(t('planning.document.added'), { tone: 'success' });
    leave();
  };

  const handleResult = async (result: DocumentResult, source: Source) => {
    switch (result.status) {
      case 'cancelled':
        return;
      case 'denied':
        setNotice(t('tickets.source.cameraDenied'));
        return;
      case 'unavailable':
        setNotice(source === 'camera' ? t('tickets.source.cameraUnavailable') : t('common.notAvailableOnWeb'));
        return;
      case 'error':
        toast.show(
          result.message === 'unsupported_type'
            ? t('tickets.source.unsupported')
            : result.message === 'import_failed'
              ? t('tickets.source.importFailed')
              : t('tickets.source.pickerFailed'),
          { tone: 'danger' },
        );
        return;
      case 'ok': {
        dropPending();
        pendingFile.current = result.document.file;
        const { detection: detected, text } = await analyseTicketFile(result.document);
        haptics.light();
        if (forEvent?.type === 'lodging') return joinStay(forEvent, result.document, detected);
        // Le formulaire d'un billet n'a qu'une date : une réservation entière passe par l'import, déjà rempli.
        const item = forEvent ? null : itemFromDocument('read', { document: result.document, detection: detected }, text, todayISO());
        if (item && needsWholeBooking(item)) return openSeveral({ items: [item] });
        setPicked(result.document);
        setDetection(detected);
        setScope((current) => scopeAfterImport(current, detected.type));
        setStep('form');
      }
    }
  };

  const pick = async (source: Source) => {
    if (busy) return;
    setNotice(null);
    setBusy(true);
    try {
      const result = source === 'document' ? await pickTicketDocument('tickets', { images: true }) : await pickTicketImage(source);
      await handleResult(result, source);
    } catch (error) {
      console.warn('[billets] import impossible', error);
      toast.show(t('tickets.source.pickerFailed'), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const manual = () => {
    dropPending();
    setPicked(null);
    setDetection(emptyDetection());
    setStep('form');
  };

  const backToSource = () => {
    dropPending();
    setPicked(null);
    setDetection(emptyDetection());
    setStep('source');
  };

  if (step === 'form') {
    return (
      <TicketForm
        // Une nouvelle clé par fichier : le formulaire repart des informations reconnues.
        key={picked?.file ?? 'manual'}
        ctx={ctx}
        picked={picked}
        detection={detection}
        scope={forEvent ? 'program' : scope}
        forEvent={forEvent}
        onChangeFile={backToSource}
        onSaved={() => {
          pendingFile.current = null;
        }}
      />
    );
  }

  const web = Platform.OS === 'web';
  const joining = forEvent?.type === 'lodging';
  // Navigateur : le sélecteur s'ouvre PENDANT le toucher (Safari le refuse ensuite), et propose lui-même les photos.
  const importFile = () => (web ? void pick('document') : setImportMenu(true));
  const fromWallet = (source: Source) => {
    setWalletOpen(false);
    if (web) void pick(source);
    else afterWallet.current = source;
  };
  return (
    <Screen
      scroll
      header={<ScreenHeader title={t(joining ? 'planning.document.add' : `tickets.source.${scope}.title`)} back={leave} />}
      testID="ticket-source-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        {/* Le geste principal, seul ; le reste vient après, en petit. */}
        <Card style={{ gap: spacing.md }}>
          <View style={[styles.row, { gap: spacing.md }]}>
            <View style={[styles.bubble, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
              <Icon name={joining ? 'bed-outline' : forEvent ? 'ticket-outline' : scope === 'program' ? 'musical-notes-outline' : 'airplane-outline'} size={22} tone="primary" />
            </View>
            <View style={styles.flex}>
              <Text variant="headline" accessibilityRole="header">
                {forEvent ? forEvent.title : t(`tickets.source.${scope}.intro`)}
              </Text>
              <Text variant="footnote" tone="secondary">
                {t(joining ? 'planning.document.addHint' : 'tickets.source.importHint')}
              </Text>
            </View>
          </View>
          <Button title={t('tickets.source.import')} variant="accent" fullWidth onPress={importFile} disabled={busy} testID="ticket-source-document" />
        </Card>

        <View style={{ gap: spacing.sm }}>
          <Text variant="subhead" weight="medium" tone="secondary">
            {t('tickets.source.other')}
          </Text>
          <Card padding="none">
            <SourceRow first title={t('tickets.source.wallet')} icon="wallet-outline" onPress={() => setWalletOpen(true)} disabled={busy} testID="ticket-source-wallet" />
            {/* Sur le site, « Prendre une photo » est déjà dans le menu de l'iPhone. */}
            {web ? null : <SourceRow title={t('tickets.source.camera')} icon="camera-outline" onPress={() => void pick('camera')} disabled={busy} testID="ticket-source-camera" />}
            {/* Relier un billet à une étape : un seul fichier, sinon l'import en créerait une seconde. */}
            {forEvent ? null : <SourceRow title={t('tickets.source.several')} icon="documents-outline" onPress={() => openSeveral()} disabled={busy} testID="import-open" />}
            {/* Un logement déjà au programme n'attend que son document : rien à écrire. */}
            {joining ? null : <SourceRow title={t('tickets.source.manual')} icon="create-outline" onPress={manual} disabled={busy} testID="ticket-source-manual" />}
          </Card>
        </View>

        {busy ? (
          <View style={[styles.row, { gap: spacing.sm }]} testID="ticket-source-busy">
            <ActivityIndicator color={colors.primary} />
            <Text variant="subhead" tone="secondary">
              {t('tickets.source.analysing')}
            </Text>
          </View>
        ) : null}

        {notice ? (
          <View
            style={[
              styles.row,
              { backgroundColor: colors.warningSoft, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
            ]}
            accessibilityLiveRegion="polite"
            testID="ticket-source-notice">
            <Icon name="alert-circle-outline" size={20} tone="warning" />
            <Text variant="subhead" style={styles.flex}>
              {notice}
            </Text>
          </View>
        ) : null}

        <View style={[styles.row, { gap: spacing.sm }]}>
          <Icon name="lock-closed-outline" size={16} tone="secondary" />
          <Text variant="footnote" tone="secondary" style={styles.flex}>
            {t('tickets.source.privacy')}
          </Text>
        </View>

      </View>
      <ActionSheet
        visible={importMenu}
        onClose={() => setImportMenu(false)}
        title={t('tickets.source.import')}
        actions={[
          { key: 'files', label: t('tickets.source.fromFiles'), icon: 'document-attach-outline', onPress: () => void pick('document') },
          { key: 'photos', label: t('tickets.source.fromPhotos'), icon: 'image-outline', onPress: () => void pick('library') },
        ]}
      />
      <ImportBookingSheet
        key={`import-${severalKey}`}
        visible={severalOpen}
        initial={read}
        tripCurrency={trip.baseCurrency}
        together={together}
        onClose={() => {
          setSeveralOpen(false);
          // Déjà lue puis abandonnée : on ne laisse pas traîner sa copie.
          if (read) dropPending();
        }}
        onUse={(pending, share) => {
          setSeveralOpen(false);
          // Le document est gardé avec la réservation (ou déjà effacé par la feuille, si on l'a retiré).
          pendingFile.current = null;
          void saveImport(tripId, pending, trip.baseCurrency, me.id, share)
            .then(({ failed, ticketIds }) => {
              toast.show(t(failed ? 'trip.import.failed' : share?.visibility === 'group' ? 'trip.import.addedGang' : 'trip.import.added'), { tone: failed ? 'danger' : 'success' });
              // Un seul billet de transport : la liste propose, une fois, de montrer ce trajet au gang.
              const only = ticketIds.length === 1 ? db.get('tickets', ticketIds[0]) : undefined;
              if (scope === 'transport' && only && isTransportTicket(only)) router.dismissTo(`${ticketsPath(tripId)}?offer=${only.id}`);
              else leave();
            })
            .catch((error: unknown) => toast.show(errorMessage(error), { tone: 'danger' }));
        }}
      />
      <WalletImportSheet
        visible={walletOpen}
        onClose={() => setWalletOpen(false)}
        onPickFile={() => fromWallet('document')}
        onPickScreenshot={() => fromWallet('library')}
        onClosed={() => {
          const next = afterWallet.current;
          afterWallet.current = null;
          if (next) void pick(next);
        }}
      />
    </Screen>
  );
}

/** Une façon d'ajouter un billet ; un trait la sépare de celle du dessus. */
function SourceRow({ first = false, title, icon, onPress, disabled, testID }: { first?: boolean; title: string; icon: IconName; onPress: () => void; disabled: boolean; testID: string }) {
  const { spacing } = useTheme();
  return (
    <>
      {first ? null : <Divider inset={spacing.lg} />}
      <ListRow title={title} left={<Icon name={icon} size={22} tone="secondary" />} onPress={onPress} disabled={disabled} chevron testID={testID} />
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  bubble: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
