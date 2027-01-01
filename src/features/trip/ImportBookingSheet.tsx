import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { isEmptyBooking, isJourneyKind } from '@/domain/bookingImport';
import { useCurrentUserId } from '@/data/session';
import { todayISO } from '@/domain/dates';
import type { ShareSettings } from '@/domain/permissions';
import { canSaveStay } from '@/domain/savedStays';
import type { CurrencyCode, ISODate } from '@/domain/types';
import { SaveFor } from '@/features/common/SaveFor';
import { analyseTicketFile } from '@/features/tickets/analyseTicket';
import { emptyDetection } from '@/features/tickets/ticketModel';
import { t, tn } from '@/i18n';
import { pickDocuments, pickImages, type DocumentsResult, type PickedDocument } from '@/services/documents';
import { deleteFile } from '@/services/files';
import { haptics } from '@/services/haptics';
import { CAN_READ_IMAGE_TEXT } from '@/services/imageText';
import { useSavedStays } from '@/services/savedStays';
import { readClipboardText } from '@/services/share';
import { Button, Icon, InfoButton, PressableScale, ProgressBar, Sheet, Text, TextField, useTheme, useToast } from '@/ui';

import { ImportItemCard } from './ImportItemCard';
import {
  addItem,
  asStay,
  hasImportContent,
  itemFromDocument,
  itemFromText,
  pendingTickets,
  sortItems,
  staysToKeep,
  type PendingImport,
  type PendingItem,
} from './importBookingModel';

export interface ImportBookingSheetProps {
  visible: boolean;
  /** Import déjà validé (on le rouvre pour le retoucher), sinon `null`. */
  initial: PendingImport | null;
  tripCurrency: CurrencyCode;
  /** Ouvert depuis « Où dormez-vous ? » : ce qu'on ne reconnaît pas est le logement, à ces dates. */
  stay?: { start: ISODate; end: ISODate };
  /** On part à plusieurs : un logement ou une activité s'ajoute « Juste moi » ou « Tout le gang ». */
  together?: boolean;
  onClose: () => void;
  onUse: (pending: PendingImport, share?: ShareSettings) => void;
}

/**
 * « Importer » : on choisit TOUS ses documents d'un coup (PDF, captures, photos, cartes Wallet) ou on
 * colle un mail ; l'app les lit un par un et range chaque réservation. Tout est lu sur le téléphone,
 * rien n'est envoyé. Chaque réservation reste modifiable avant « Ajouter ».
 */
export function ImportBookingSheet({ visible, initial, tripCurrency, stay, together = false, onClose, onUse }: ImportBookingSheetProps) {
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const savedStays = useSavedStays(useCurrentUserId() ?? '');
  // Ouverte avec `key` neuve à chaque fois (voir ImportBookingBlock) : on repart de ce qui a été validé.
  const [items, setItems] = useState<PendingItem[]>(initial?.items ?? []);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [picking, setPicking] = useState(false);
  const [mail, setMail] = useState<string | null>(null);
  // Fichiers copiés pendant CETTE ouverture : effacés si l'on ferme sans « Ajouter ».
  const added = useRef<string[]>([]);
  // Fenêtre fermée pendant la lecture : on arrête là.
  const closed = useRef(false);
  const nextId = useRef(0);
  const newId = () => `${Date.now()}-${(nextId.current += 1)}`;

  useEffect(() => {
    closed.current = false;
    return () => {
      closed.current = true;
    };
  }, []);

  const readAll = async (documents: PickedDocument[]) => {
    added.current.push(...documents.map((document) => document.file));
    for (const [index, document] of documents.entries()) {
      if (closed.current) return;
      setProgress({ done: index, total: documents.length });
      let item: PendingItem;
      try {
        const { detection, text } = await analyseTicketFile(document);
        item = itemFromDocument(newId(), { document, detection }, text, todayISO());
      } catch (error) {
        // Un document illisible n'arrête pas les autres : il est gardé, à compléter à la main.
        console.warn('[import] document illisible', error);
        item = itemFromDocument(newId(), { document, detection: emptyDetection() }, '', todayISO());
      }
      if (closed.current) return;
      setItems((current) => sortItems(addItem(current, stay ? asStay(item, stay) : item)));
    }
    haptics.success();
  };

  const choose = async (pick: () => Promise<DocumentsResult>) => {
    if (busy) return;
    setPicking(true);
    try {
      const result = await pick();
      if (result.status === 'error') {
        const key = result.message === 'unsupported_type' ? 'unsupported' : result.message === 'import_failed' ? 'importFailed' : 'pickerFailed';
        return void toast.show(t(`tickets.source.${key}`), { tone: 'danger' });
      }
      if (result.status !== 'ok') return;
      if (closed.current) {
        for (const document of result.documents) void deleteFile(document.file);
        return;
      }
      if (result.skipped) toast.show(tn('trip.import.skipped', result.skipped), { tone: 'danger' });
      await readAll(result.documents);
    } finally {
      setPicking(false);
      setProgress(null);
    }
  };

  const addMail = (text: string): boolean => {
    const item = itemFromText(newId(), text, todayISO());
    if (isEmptyBooking(item.booking)) {
      toast.show(t('trip.import.nothing'));
      return false;
    }
    setItems((current) => sortItems(addItem(current, stay ? asStay(item, stay) : item)));
    setMail(null);
    haptics.light();
    return true;
  };

  const paste = async () => {
    const copied = await readClipboardText();
    // Rien de copié, ou copie refusée par le navigateur : on ouvre le champ.
    if (!copied.trim()) return setMail('');
    if (!addMail(copied)) setMail(copied);
  };

  const remove = (item: PendingItem) => {
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    for (const { document } of item.tickets) {
      // Un document ajouté pendant cette ouverture n'est utilisé nulle part : on efface sa copie.
      if (!added.current.includes(document.file)) continue;
      added.current = added.current.filter((file) => file !== document.file);
      void deleteFile(document.file);
    }
  };

  const close = () => {
    closed.current = true;
    for (const file of added.current) void deleteFile(file);
    added.current = [];
    onClose();
  };

  const use = (share?: ShareSettings) => {
    // Ni nom ni adresse : on ne saurait pas lequel c'est.
    if (!staysToKeep(kept).every(canSaveStay)) return void toast.show(t('stay.where.keepMissing'), { tone: 'danger' });
    // Documents retirés qui venaient d'une ouverture précédente : plus personne ne s'en sert.
    const files = new Set(pendingTickets({ items: kept }).map((ticket) => ticket.document.file));
    for (const { document } of pendingTickets(initial)) {
      if (!files.has(document.file)) void deleteFile(document.file);
    }
    added.current = [];
    haptics.success();
    onUse({ items: kept }, share);
  };

  const busy = picking || progress !== null;
  const kept = items.filter((item) => hasImportContent(item, tripCurrency));
  // Un trajet ou un billet reste à soi ; un logement ou une activité peut être pour tout le gang.
  const ask = together && kept.some(({ booking }) => booking.startDate !== null && !isJourneyKind(booking.kind));
  const web = Platform.OS === 'web';

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={t('trip.import.title')}
      scroll
      footer={
        items.length ? (
          <SaveFor
            title={tn('trip.import.use', kept.length)}
            ask={ask}
            note={t('trip.import.gangNote')}
            disabled={kept.length === 0 || busy}
            onSave={use}
            testID="import-use"
          />
        ) : undefined
      }
      testID="import-sheet">
      <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
        <PressableScale
          onPress={() => void choose(pickDocuments)}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={`${t('trip.import.choose')}. ${t('trip.import.chooseHint')}`}
          style={[
            styles.drop,
            {
              gap: spacing.xs,
              padding: items.length ? spacing.md : spacing.xl,
              borderRadius: radius.lg,
              borderColor: colors.primary,
              backgroundColor: colors.primarySoft,
              opacity: busy ? 0.6 : 1,
            },
          ]}
          testID="import-choose">
          {items.length ? null : <Icon name="documents-outline" size={36} color={colors.primary} />}
          <Text variant="headline" tone="primary" align="center">
            {t(items.length ? 'trip.import.chooseMore' : 'trip.import.choose')}
          </Text>
          {items.length ? null : (
            <Text variant="footnote" tone="secondary" align="center">
              {t('trip.import.chooseHint')}
            </Text>
          )}
        </PressableScale>

        <View style={[styles.row, { gap: spacing.sm }]}>
          {web ? null : (
            <Button
              title={t('trip.import.photos')}
              icon="images-outline"
              variant="secondary"
              size="sm"
              onPress={() => void choose(pickImages)}
              disabled={busy}
              style={styles.flex}
              testID="import-photos"
            />
          )}
          <Button
            title={t('trip.import.paste')}
            icon="clipboard-outline"
            variant="secondary"
            size="sm"
            onPress={() => void paste()}
            disabled={busy}
            style={styles.flex}
            testID="import-paste"
          />
        </View>

        {mail !== null ? (
          <View style={{ gap: spacing.sm }}>
            <TextField
              label={t('trip.import.pasteLabel')}
              value={mail}
              onChangeText={setMail}
              placeholder={t('trip.import.pastePlaceholder')}
              multiline
              testID="import-text"
            />
            <Button title={t('trip.import.read')} variant="tonal" size="sm" onPress={() => addMail(mail)} disabled={!mail.trim()} testID="import-read" />
          </View>
        ) : null}

        {progress ? (
          <View accessibilityLiveRegion="polite">
            <ProgressBar
              value={progress.done / progress.total}
              label={t('trip.import.reading', { n: progress.done + 1, total: progress.total })}
              testID="import-progress"
            />
          </View>
        ) : null}

        {items.map((item) => (
          <ImportItemCard
            key={item.id}
            item={item}
            tripCurrency={tripCurrency}
            savedStays={savedStays}
            onChange={(next) => setItems((current) => current.map((entry) => (entry.id === next.id ? next : entry)))}
            onRemove={() => remove(item)}
          />
        ))}

        <InfoButton
          label={t('trip.import.infoLabel')}
          title={t('trip.import.infoTitle')}
          lines={[t('trip.import.info1'), t(CAN_READ_IMAGE_TEXT ? 'trip.import.info2' : 'trip.import.info2App'), t('trip.import.info3')]}
          testID="import-info"
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  drop: { alignItems: 'center', borderWidth: 1.5, borderStyle: 'dashed' },
  flex: { flex: 1 },
});
