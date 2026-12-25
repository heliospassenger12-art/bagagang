import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { emptyOuting, type BookingDraft, type BookingKind } from '@/domain/bookingImport';
import { addDays, deviceTimeZone, formatDateRange, formatDateTime, formatDayShort, parseISODate, toISODate } from '@/domain/dates';
import { splitBring } from '@/domain/excursion';
import type { CurrencyCode } from '@/domain/types';
import { DateChoices } from '@/features/tickets/DateChoices';
import { t, tn } from '@/i18n';
import { Card, Chip, DateField, Icon, IconButton, PressableScale, Text, TextField, a11yState, useTheme, type IconName } from '@/ui';

import { bookingCurrency, isRoundTrip, itemPrice, itemTitle, needsHelp, type PendingItem } from './importBookingModel';

const KIND_ICONS: Record<BookingKind, IconName> = {
  lodging: 'bed-outline',
  flight: 'airplane-outline',
  train: 'train-outline',
  bus: 'bus-outline',
  boat: 'boat-outline',
  car: 'car-outline',
  activity: 'ticket-outline',
  excursion: 'compass-outline',
  other: 'document-outline',
};
const KINDS = Object.keys(KIND_ICONS) as BookingKind[];

const clockOf = (date: Date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

function clockDate(clock: string | null): Date | null {
  if (!clock) return null;
  const date = new Date();
  date.setHours(Number(clock.slice(0, 2)), Number(clock.slice(3)), 0, 0);
  return date;
}

function whenText({ booking, tickets }: PendingItem): string {
  const at = (time: string | null) => (time ? ` ${t('trip.import.at', { time })}` : '');
  if (!booking.startDate) {
    const wallet = tickets.find((ticket) => ticket.detection.startsAt)?.detection.startsAt;
    return wallet ? formatDateTime(wallet, deviceTimeZone()) : '';
  }
  if (isRoundTrip(booking)) {
    return t('trip.import.roundTrip', {
      out: `${formatDayShort(booking.startDate)}${at(booking.startTime)}`,
      back: `${formatDayShort(booking.endDate!)}${at(booking.endTime)}`,
    });
  }
  return `${formatDateRange(booking.startDate, booking.endDate ?? booking.startDate)}${at(booking.startTime)}`;
}

export interface ImportItemCardProps {
  item: PendingItem;
  tripCurrency: CurrencyCode;
  onChange: (item: PendingItem) => void;
  onRemove: () => void;
}

/** Une réservation reconnue : l'essentiel sur deux lignes ; toucher pour vérifier ou corriger. */
export function ImportItemCard({ item, tripCurrency, onChange, onRemove }: ImportItemCardProps) {
  const { colors, spacing } = useTheme();
  const [open, setOpen] = useState(false);
  // Tel que tapé : sinon la virgule que l'on vient d'écrire disparaîtrait.
  const [bringText, setBringText] = useState<string | null>(null);
  const { booking } = item;
  const edit = (changes: Partial<BookingDraft>) => onChange({ ...item, booking: { ...booking, ...changes } });
  const title = itemTitle(item);
  const help = needsHelp(item);
  const excursion = booking.kind === 'excursion';
  const outing = booking.outing ?? emptyOuting();
  // Excursion : l'heure du rendez-vous est l'essentiel. On le dit si elle manque, ou si c'est celle du départ.
  const timeNote = !excursion || help
    ? null
    : booking.startTime === null
      ? t('trip.import.meetingMissing')
      : booking.startTime === outing.startTime
        ? t('trip.import.departureTaken')
        : null;
  const details = help
    ? t('trip.import.toComplete')
    : [whenText(item), itemPrice(item, tripCurrency), item.tickets.length > 1 ? tn('trip.import.files', item.tickets.length) : '']
        .filter(Boolean)
        .join(' · ');

  return (
    <Card padding="sm" testID="import-item">
      <PressableScale
        onPress={() => setOpen((value) => !value)}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${details}. ${t('trip.import.check')}`}
        {...a11yState({ expanded: open })}
        style={[styles.row, styles.head, { gap: spacing.md }]}
        testID="import-item-open">
        <Icon name={help ? 'alert-circle-outline' : KIND_ICONS[booking.kind]} size={24} color={help ? colors.warning : colors.primary} />
        <View style={styles.flex}>
          <Text weight="semibold" numberOfLines={1}>
            {title}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={2} testID="import-item-details">
            {details}
          </Text>
          {timeNote ? (
            <Text variant="footnote" tone="warning" testID="import-item-time-note">
              {timeNote}
            </Text>
          ) : null}
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} tone="secondary" />
      </PressableScale>

      {booking.dateChoices ? (
        <DateChoices
          choices={booking.dateChoices}
          selected={booking.startDate}
          onChoose={({ date, time }) =>
            edit({ startDate: date, startTime: time, ...(booking.kind === 'lodging' ? { endDate: booking.endDate && booking.endDate > date ? booking.endDate : addDays(date, 1) } : { endDate: null, endTime: null }) })
          }
        />
      ) : null}
      {open ? (
        <View style={{ gap: spacing.md, paddingTop: spacing.md }}>
          <View style={[styles.row, styles.wrap, { gap: spacing.sm }]}>
            {KINDS.map((kind) => (
              <Chip
                key={kind}
                label={t(`trip.import.kind.${kind}`)}
                selected={booking.kind === kind}
                onPress={() => edit({ kind })}
                testID={`import-kind-${kind}`}
              />
            ))}
          </View>
          <View style={[styles.row, styles.top, { gap: spacing.md }]}>
            <DateField
              label={t('trip.import.start')}
              value={booking.startDate ? parseISODate(booking.startDate) : null}
              onChange={(date) => {
                const startDate = toISODate(date);
                const late = !booking.endDate || booking.endDate <= startDate;
                // Une nuit au moins : la fin d'un logement suit l'arrivée, le lendemain.
                edit({
                  startDate,
                  dateChoices: undefined,
                  ...(late && booking.kind === 'lodging' ? { endDate: addDays(startDate, 1) } : booking.endDate && booking.endDate < startDate ? { endDate: null, endTime: null } : {}),
                });
              }}
              style={styles.flex}
              short
              testID="import-start"
            />
            <DateField
              label={t('trip.import.end')}
              value={booking.endDate ? parseISODate(booking.endDate) : null}
              openAt={booking.startDate ? parseISODate(booking.kind === 'lodging' ? addDays(booking.startDate, 1) : booking.startDate) : null}
              onChange={(date) => edit({ endDate: toISODate(date) })}
              minimumDate={booking.startDate ? parseISODate(booking.startDate) : undefined}
              style={styles.flex}
              short
              testID="import-end"
            />
          </View>
          {excursion ? (
            <>
              <View style={[styles.row, styles.top, { gap: spacing.md }]}>
                <DateField
                  label={t('trip.import.meetingTime')}
                  mode="time"
                  value={clockDate(booking.startTime)}
                  onChange={(date) => edit({ startTime: clockOf(date) })}
                  style={styles.flex}
                  testID="import-meeting-time"
                />
                <DateField
                  label={t('trip.import.returnTime')}
                  mode="time"
                  value={clockDate(booking.endTime)}
                  onChange={(date) => edit({ endTime: clockOf(date), endDate: booking.endDate ?? booking.startDate })}
                  style={styles.flex}
                  testID="import-return-time"
                />
              </View>
              <TextField
                label={t('trip.import.provider')}
                value={outing.provider}
                onChangeText={(provider) => edit({ outing: { ...outing, provider } })}
                testID="import-provider"
              />
              <TextField
                label={t('trip.import.bring')}
                value={bringText ?? outing.bring.join(', ')}
                onChangeText={(text) => {
                  setBringText(text);
                  edit({ outing: { ...outing, bring: splitBring(text) } });
                }}
                testID="import-bring"
              />
            </>
          ) : null}
          <TextField label={t(excursion ? 'trip.import.meetingPlace' : 'trip.import.address')} value={booking.address} onChangeText={(address) => edit({ address })} testID="import-address" />
          <View style={[styles.row, styles.top, { gap: spacing.md }]}>
            <View style={styles.flex}>
              <TextField
                label={t('trip.import.price', { currency: bookingCurrency(item, tripCurrency) })}
                value={item.amountText}
                onChangeText={(amountText) => onChange({ ...item, amountText })}
                keyboardType="decimal-pad"
                testID="import-price"
              />
            </View>
            <View style={styles.flex}>
              <TextField
                label={t('trip.import.reference')}
                value={booking.reference}
                onChangeText={(reference) => edit({ reference })}
                autoCapitalize="characters"
                testID="import-reference"
              />
            </View>
          </View>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Text variant="footnote" tone="secondary" numberOfLines={2} style={styles.flex}>
              {item.tickets.map((ticket) => ticket.document.fileName).join(' · ')}
            </Text>
            <IconButton icon="trash-outline" onPress={onRemove} accessibilityLabel={t('trip.import.itemRemove', { title })} testID="import-item-remove" />
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  top: { alignItems: 'flex-start' },
  wrap: { flexWrap: 'wrap' },
  head: { minHeight: 48 },
  flex: { flex: 1 },
});
