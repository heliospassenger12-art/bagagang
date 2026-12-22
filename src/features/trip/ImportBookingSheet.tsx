import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { emptyBooking, isEmptyBooking, parseBooking, type BookingDraft } from '@/domain/bookingImport';
import { formatDateRange, formatDayShort, todayISO } from '@/domain/dates';
import type { CurrencyCode } from '@/domain/types';
import { analyseTicketFile } from '@/features/tickets/analyseTicket';
import { t } from '@/i18n';
import { pickTicketDocument, pickTicketImage, type DocumentResult } from '@/services/documents';
import { deleteFile } from '@/services/files';
import { haptics } from '@/services/haptics';
import { readClipboardText } from '@/services/share';
import { Button, Icon, IconButton, InfoButton, Sheet, Text, TextField, useTheme, useToast, type IconName } from '@/ui';

import {
  amountTextOf,
  bookingCurrency,
  eventTitle,
  hasImportContent,
  type PendingImport,
  type PendingTicket,
} from './importBookingModel';

export interface ImportBookingSheetProps {
  visible: boolean;
  /** Import déjà validé (on le rouvre pour le retoucher), sinon `null`. */
  initial: PendingImport | null;
  tripCurrency: CurrencyCode;
  onClose: () => void;
  onUse: (pending: PendingImport) => void;
}

const TICKET_ICONS: Record<string, IconName> = {
  flight: 'airplane-outline',
  train: 'train-outline',
  bus: 'bus-outline',
  boat: 'boat-outline',
  concert: 'musical-notes-outline',
  hotel: 'bed-outline',
  other: 'ticket-outline',
};

/**
 * « Importer » : coller le mail de confirmation et/ou ajouter des billets. Le texte d'un PDF ajouté
 * est lu lui aussi (s'il n'y a pas déjà un mail collé). Tout est lu sur le téléphone, rien n'est
 * envoyé. Ce qui est trouvé s'affiche aussitôt et reste modifiable.
 */
export function ImportBookingSheet({ visible, initial, tripCurrency, onClose, onUse }: ImportBookingSheetProps) {
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  // Ouverte avec `key` neuve à chaque fois (voir ImportBookingBlock) : on repart de ce qui a été validé.
  const [text, setText] = useState(initial?.text ?? '');
  const [booking, setBooking] = useState<BookingDraft>(() => initial?.booking ?? emptyBooking());
  const [amountText, setAmountText] = useState(initial?.amountText ?? '');
  const [tickets, setTickets] = useState<PendingTicket[]>(initial?.tickets ?? []);
  const [busy, setBusy] = useState(false);
  // Le texte affiché vient d'un PDF ajouté (et non d'un mail collé) : on le dit sous le champ.
  const [fromPdf, setFromPdf] = useState(false);
  // Fichiers copiés pendant CETTE ouverture : effacés si l'on ferme sans « Utiliser ».
  const added = useRef<string[]>([]);
  // Texte du champ au moment où un fichier finit d'être lu (le choix du fichier prend du temps).
  const currentText = useRef(initial?.text ?? '');

  const read = (value: string, pdf = false) => {
    currentText.current = value;
    setFromPdf(pdf && value.trim() !== '');
    setText(value);
    const parsed = parseBooking(value, todayISO());
    setBooking(parsed);
    setAmountText(amountTextOf(parsed));
  };

  const paste = async () => {
    const copied = await readClipboardText();
    if (!copied.trim()) return void toast.show(t('trip.import.pasteEmpty'));
    read(copied);
    haptics.light();
  };

  const addTicket = async (pick: () => Promise<DocumentResult>) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await pick();
      if (result.status === 'cancelled') return;
      if (result.status === 'denied') return void toast.show(t('tickets.source.cameraDenied'), { tone: 'danger' });
      if (result.status === 'unavailable') return void toast.show(t('common.notAvailableOnWeb'), { tone: 'danger' });
      if (result.status === 'error') {
        const unsupported = result.message === 'unsupported_type';
        return void toast.show(t(unsupported ? 'tickets.source.unsupported' : 'tickets.source.importFailed'), { tone: 'danger' });
      }
      added.current.push(result.document.file);
      const { detection, text: fileText } = await analyseTicketFile(result.document);
      setTickets((current) => [...current, { document: result.document, detection }]);
      // PDF : son texte remplit le champ s'il est vide (un mail déjà collé garde la priorité).
      if (fileText && !currentText.current.trim()) read(fileText, true);
      else if (detection.source === 'pdfScan') toast.show(t('trip.import.pdfScan'));
      else if (detection.source === 'pdfLocked') toast.show(t('trip.import.pdfLocked'));
      haptics.light();
    } catch (error) {
      console.warn('[import] billet impossible', error);
      toast.show(t('tickets.source.pickerFailed'), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const removeTicket = (file: string) => {
    setTickets((current) => current.filter((ticket) => ticket.document.file !== file));
    // Un billet ajouté pendant cette ouverture n'est utilisé nulle part : on efface sa copie.
    if (added.current.includes(file)) {
      added.current = added.current.filter((entry) => entry !== file);
      void deleteFile(file);
    }
  };

  const close = () => {
    for (const file of added.current) void deleteFile(file);
    added.current = [];
    onClose();
  };

  const pending: PendingImport = { text, booking, amountText, tickets };
  const canUse = hasImportContent(pending, tripCurrency);
  const currency = bookingCurrency(pending, tripCurrency);
  const found = useMemo(() => !isEmptyBooking(booking), [booking]);

  const use = () => {
    // Billets retirés qui venaient d'une ouverture précédente : plus personne ne s'en sert.
    const kept = new Set(tickets.map((ticket) => ticket.document.file));
    for (const ticket of initial?.tickets ?? []) {
      if (!kept.has(ticket.document.file)) void deleteFile(ticket.document.file);
    }
    added.current = [];
    haptics.success();
    onUse(pending);
  };

  const at = (time: string | null) => (time ? ` ${t('trip.import.at', { time })}` : '');
  const roundTrip = booking.kind !== 'lodging' && booking.kind !== 'other' && booking.endDate && booking.endDate !== booking.startDate;
  const dates = !booking.startDate
    ? ''
    : roundTrip
      ? t('trip.import.roundTrip', {
          out: `${formatDayShort(booking.startDate)}${at(booking.startTime)}`,
          back: `${formatDayShort(booking.endDate!)}${at(booking.endTime)}`,
        })
      : `${formatDateRange(booking.startDate, booking.endDate ?? booking.startDate)}${at(booking.startTime)}`;

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={t('trip.import.title')}
      scroll
      footer={<Button title={t('trip.import.use')} onPress={use} disabled={!canUse} size="lg" fullWidth testID="import-use" />}
      testID="import-sheet">
      <View style={{ gap: spacing.md, paddingBottom: spacing.md }}>
        <TextField
          label={t('trip.import.pasteLabel')}
          value={text}
          onChangeText={read}
          placeholder={t('trip.import.pastePlaceholder')}
          multiline
          right={
            text ? (
              <IconButton icon="close-circle" onPress={() => read('')} accessibilityLabel={t('trip.import.clear')} testID="import-clear" />
            ) : (
              <Button title={t('trip.import.paste')} icon="clipboard-outline" variant="tonal" size="sm" onPress={() => void paste()} testID="import-paste" />
            )
          }
          testID="import-text"
        />

        {fromPdf ? (
          <Text variant="footnote" tone="secondary" testID="import-from-pdf">
            {t('trip.import.fromPdf')}
          </Text>
        ) : null}

        {text.trim() && !found ? (
          <Text variant="footnote" tone="secondary" testID="import-nothing">
            {t('trip.import.nothing')}
          </Text>
        ) : null}

        {!text.trim() ? (
          <InfoButton
            label={t('trip.import.shotLabel')}
            title={t('trip.import.shotTitle')}
            lines={[t('trip.import.shotLine1'), t('trip.import.shotLine2'), t('trip.import.shotLine3')]}
            testID="import-shot-info"
          />
        ) : null}

        {found ? (
          <View style={{ gap: spacing.sm }} testID="import-found">
            <View style={[styles.row, { gap: spacing.sm }]}>
              <Icon name={booking.kind === 'lodging' ? 'bed-outline' : 'pricetag-outline'} size={20} color={colors.primary} />
              <Text variant="headline">{eventTitle(booking)}</Text>
            </View>
            {dates ? (
              <View style={[styles.row, { gap: spacing.sm }]} accessible accessibilityLabel={`${t('trip.import.dates')} : ${dates}`}>
                <Icon name="calendar-outline" size={20} color={colors.primary} />
                <Text testID="import-dates">{dates}</Text>
              </View>
            ) : null}
            <TextField
              label={t('trip.import.address')}
              value={booking.address}
              onChangeText={(address) => setBooking((current) => ({ ...current, address }))}
              testID="import-address"
            />
            <View style={[styles.row, { gap: spacing.md }]}>
              <View style={styles.flex}>
              <TextField
                label={t('trip.import.price', { currency })}
                value={amountText}
                onChangeText={setAmountText}
                keyboardType="decimal-pad"
                testID="import-price"
              />
              </View>
              <View style={styles.flex}>
              <TextField
                label={t('trip.import.reference')}
                value={booking.reference}
                onChangeText={(reference) => setBooking((current) => ({ ...current, reference }))}
                autoCapitalize="characters"
                testID="import-reference"
              />
              </View>
            </View>
          </View>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <Text variant="subhead" weight="medium" tone="secondary">
            {t('trip.import.tickets')} · {t('trip.import.ticketsHint')}
          </Text>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Button title={t('trip.import.ticketFile')} icon="document-outline" variant="secondary" size="sm" onPress={() => void addTicket(() => pickTicketDocument())} disabled={busy} style={styles.flex} testID="import-ticket-file" />
            <Button title={t('trip.import.ticketPhoto')} icon="image-outline" variant="secondary" size="sm" onPress={() => void addTicket(() => pickTicketImage('library'))} disabled={busy} style={styles.flex} testID="import-ticket-photo" />
            <Button title={t('trip.import.ticketCamera')} icon="camera-outline" variant="secondary" size="sm" onPress={() => void addTicket(() => pickTicketImage('camera'))} disabled={busy} style={styles.flex} testID="import-ticket-camera" />
          </View>
          {tickets.map((ticket) => {
            const title = ticket.detection.title.trim() || t(`tickets.types.${ticket.detection.type}`);
            // Jour et heure lus dans le document : montrés, pour qu'on voie ce qui ira au programme.
            const { day, time } = ticket.detection;
            const when = day && time ? `${formatDayShort(day)}${at(time)}` : '';
            return (
              <View
                key={ticket.document.file}
                style={[styles.row, styles.ticket, { gap: spacing.sm, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, paddingLeft: spacing.md }]}
                testID="import-ticket">
                <Icon name={TICKET_ICONS[ticket.detection.type] ?? 'ticket-outline'} size={20} color={colors.primary} />
                <View style={styles.flex}>
                  <Text numberOfLines={1}>{title}</Text>
                  {when ? (
                    <Text variant="footnote" tone="secondary" numberOfLines={1} testID="import-ticket-when">
                      {when}
                    </Text>
                  ) : null}
                </View>
                <IconButton icon="close" onPress={() => removeTicket(ticket.document.file)} accessibilityLabel={t('trip.import.ticketRemove', { title })} testID="import-ticket-remove" />
              </View>
            );
          })}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  ticket: { minHeight: 48 },
  flex: { flex: 1 },
});
