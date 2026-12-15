import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { goBackOr, ticketsPath } from '@/features/planning/planDisplay';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import {
  pickTicketDocument,
  pickTicketImage,
  scanBarcodeFromImage,
  type DocumentResult,
  type PickedDocument,
} from '@/services/documents';
import { deleteFile } from '@/services/files';
import { haptics } from '@/services/haptics';
import { passToTicketDraft, readPkpass } from '@/services/pkpass';
import { Card, Divider, Icon, ListRow, Screen, ScreenHeader, Text, useTheme, useToast, type IconName } from '@/ui';

import { TicketForm } from './TicketForm';
import { WalletImportSheet } from './WalletImportSheet';
import { detectFromImage, detectFromPass, detectFromPdf, emptyDetection, type TicketDetection } from './ticketModel';

type Source = 'document' | 'library' | 'camera';

/** Regarde ce que le fichier importé nous apprend (code-barres, carte Wallet, nom du fichier). */
async function analyse(document: PickedDocument): Promise<TicketDetection> {
  if (document.fileKind === 'image') {
    const barcode = await scanBarcodeFromImage(document.file);
    return detectFromImage(barcode, document.fileName, new Date());
  }
  if (document.fileKind === 'pkpass') {
    const pass = await readPkpass(document.file);
    return detectFromPass(pass ? passToTicketDraft(pass) : null, pass?.barcode ?? null, document.fileName);
  }
  return detectFromPdf(document.fileName);
}

/** Ajout d'un billet : on choisit d'abord d'où il vient, puis on vérifie ce qui a été reconnu. */
export default function NewTicketScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <NewTicket ctx={ctx} />;
}

function NewTicket({ ctx }: { ctx: TripContext }) {
  const { tripId } = ctx;
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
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
        const detected = await analyse(result.document);
        setPicked(result.document);
        setDetection(detected);
        setStep('form');
        haptics.light();
      }
    }
  };

  const pick = async (source: Source) => {
    if (busy) return;
    setNotice(null);
    setBusy(true);
    try {
      const result = source === 'document' ? await pickTicketDocument() : await pickTicketImage(source);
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
        onChangeFile={backToSource}
        onSaved={() => {
          pendingFile.current = null;
        }}
      />
    );
  }

  const bubble = (icon: IconName) => (
    <View style={[styles.bubble, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
      <Icon name={icon} size={22} tone="primary" />
    </View>
  );

  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('tickets.source.title')} back={() => goBackOr(ticketsPath(tripId))} />}
      testID="ticket-source-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        <Text variant="title2">{t('tickets.source.intro')}</Text>
        <Card padding="none">
          <ListRow
            title={t('tickets.source.wallet')}
            subtitle={t('tickets.source.walletHint')}
            left={bubble('wallet-outline')}
            onPress={() => setWalletOpen(true)}
            disabled={busy}
            chevron
            testID="ticket-source-wallet"
          />
          <Divider inset={spacing.lg} />
          <ListRow
            title={t('tickets.source.document')}
            subtitle={t('tickets.source.documentHint')}
            left={bubble('document-attach-outline')}
            onPress={() => pick('document')}
            disabled={busy}
            chevron
            testID="ticket-source-document"
          />
          <Divider inset={spacing.lg} />
          <ListRow
            title={t('tickets.source.library')}
            subtitle={t('tickets.source.libraryHint')}
            left={bubble('image-outline')}
            onPress={() => pick('library')}
            disabled={busy}
            chevron
            testID="ticket-source-library"
          />
          <Divider inset={spacing.lg} />
          <ListRow
            title={t('tickets.source.camera')}
            subtitle={t('tickets.source.cameraHint')}
            left={bubble('camera-outline')}
            onPress={() => pick('camera')}
            disabled={busy}
            chevron
            testID="ticket-source-camera"
          />
          <Divider inset={spacing.lg} />
          <ListRow
            title={t('tickets.source.manual')}
            subtitle={t('tickets.source.manualHint')}
            left={bubble('create-outline')}
            onPress={manual}
            disabled={busy}
            chevron
            testID="ticket-source-manual"
          />
        </Card>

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
      <WalletImportSheet
        visible={walletOpen}
        onClose={() => setWalletOpen(false)}
        onPickFile={() => {
          afterWallet.current = 'document';
          setWalletOpen(false);
        }}
        onPickScreenshot={() => {
          afterWallet.current = 'library';
          setWalletOpen(false);
        }}
        onClosed={() => {
          const next = afterWallet.current;
          afterWallet.current = null;
          if (next) void pick(next);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  bubble: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
