import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { emptyOuting, isJourneyKind, type BookingDraft, type BookingKind } from '@/domain/bookingImport';
import { emptyLeg, type BookingLeg } from '@/domain/bookingLegs';
import { addDays, deviceTimeZone, formatDateRange, formatDateTime, formatDayShort, parseISODate, toISODate } from '@/domain/dates';
import { splitBring } from '@/domain/excursion';
import { canSaveStay, isSamePlace, type SavedStay } from '@/domain/savedStays';
import type { CurrencyCode } from '@/domain/types';
import { DateChoices } from '@/features/tickets/DateChoices';
import { t, tn } from '@/i18n';
import { Card, Chip, DateField, Icon, IconButton, PressableScale, SwitchRow, Text, TextField, a11yState, useTheme, type IconName } from '@/ui';

import { bookingCurrency, isRoundTrip, itemPrice, itemTitle, needsHelp, stayOf, type PendingItem } from './importBookingModel';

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
  /** « Mes logements » : celui qui y est déjà n'est pas proposé. */
  savedStays: readonly SavedStay[];
  onChange: (item: PendingItem) => void;
  onRemove: () => void;
}

/** L'heure d'arrivée, et le lendemain quand elle est plus tôt que celle du départ (« 23:40 → 06:10 »). */
const arriving = (leg: BookingLeg, arrival: string, departure: string | null): BookingLeg => ({
  ...leg,
  arrival,
  arrivalDays: departure !== null && arrival < departure ? 1 : 0,
});

/** Une réservation reconnue : l'essentiel sur deux lignes ; toucher pour vérifier ou corriger. */
export function ImportItemCard({ item, tripCurrency, savedStays, onChange, onRemove }: ImportItemCardProps) {
  const { colors, spacing } = useTheme();
  const [open, setOpen] = useState(false);
  // Tel que tapé : sinon la virgule que l'on vient d'écrire disparaîtrait.
  const [bringText, setBringText] = useState<string | null>(null);
  const { booking } = item;
  const edit = (changes: Partial<BookingDraft>) => onChange({ ...item, booking: { ...booking, ...changes } });
  const title = itemTitle(item);
  const help = needsHelp(item);
  const stay = stayOf(item);
  const keep = item.keepStay === true;
  const offerKeep = stay !== null && (keep || !savedStays.some((one) => isSamePlace(one, stay)));
  const excursion = booking.kind === 'excursion';
  const outing = booking.outing ?? emptyOuting();
  // Une voiture louée se rend et se reprend au même endroit : ni gares ni heure de départ à ne pas manquer.
  const journey = isJourneyKind(booking.kind) && booking.kind !== 'car';
  const roundTrip = isRoundTrip(booking);
  const out = booking.outbound ?? emptyLeg();
  const back = booking.inbound ?? emptyLeg();
  /** Une gare corrigée à l'aller l'est aussi au retour, quand c'était la même. */
  const rename = (side: 'from' | 'to', name: string) => {
    const other = side === 'from' ? 'to' : 'from';
    edit({ outbound: { ...out, [side]: name }, ...(booking.inbound && back[other] === out[side] ? { inbound: { ...back, [other]: name } } : {}) });
  };
  // Train, vol, excursion : l'heure est l'essentiel. On le dit si elle manque, ou si c'est celle du départ de la sortie.
  const timeNote = help
    ? null
    : journey
      ? booking.startTime === null
        ? t('trip.import.leavesMissing')
        : roundTrip && booking.endTime === null
          ? t('trip.import.backMissing')
          : null
      : !excursion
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
              label={t(journey ? 'trip.import.out' : 'trip.import.start')}
              value={booking.startDate ? parseISODate(booking.startDate) : null}
              onChange={(date) => {
                const startDate = toISODate(date);
                const late = !booking.endDate || booking.endDate <= startDate;
                // Une nuit au moins : la fin d'un logement suit l'arrivée, le lendemain.
                edit({
                  startDate,
                  dateChoices: undefined,
                  ...(late && booking.kind === 'lodging' ? { endDate: addDays(startDate, 1) } : booking.endDate && booking.endDate < startDate ? { endDate: null, endTime: null, inbound: undefined } : {}),
                });
              }}
              style={styles.flex}
              short
              testID="import-start"
            />
            <DateField
              label={t(journey ? 'trip.import.back' : 'trip.import.end')}
              value={booking.endDate && (!journey || roundTrip) ? parseISODate(booking.endDate) : null}
              openAt={booking.startDate ? parseISODate(booking.kind === 'lodging' ? addDays(booking.startDate, 1) : booking.startDate) : null}
              onChange={(date) =>
                edit({
                  endDate: toISODate(date),
                  // Un retour ajouté à la main : la même route, à l'envers ; son heure reste à écrire.
                  ...(journey && !roundTrip ? { endTime: null, inbound: { ...emptyLeg(), from: out.to, to: out.from } } : {}),
                })
              }
              minimumDate={booking.startDate ? parseISODate(booking.startDate) : undefined}
              style={styles.flex}
              short
              testID="import-end"
            />
          </View>
          {journey ? (
            <>
              <View style={[styles.row, styles.top, { gap: spacing.md }]}>
                <DateField
                  label={t('trip.import.leaves')}
                  mode="time"
                  value={clockDate(booking.startTime)}
                  onChange={(date) => edit({ startTime: clockOf(date) })}
                  style={styles.flex}
                  testID="import-leaves"
                />
                <DateField
                  label={t('trip.import.arrives')}
                  mode="time"
                  value={clockDate(out.arrival)}
                  onChange={(date) => edit({ outbound: arriving(out, clockOf(date), booking.startTime) })}
                  style={styles.flex}
                  testID="import-arrives"
                />
              </View>
              {roundTrip ? (
                <View style={[styles.row, styles.top, { gap: spacing.md }]}>
                  <DateField
                    label={t('trip.import.backLeaves')}
                    mode="time"
                    value={clockDate(booking.endTime)}
                    onChange={(date) => edit({ endTime: clockOf(date) })}
                    style={styles.flex}
                    testID="import-back-leaves"
                  />
                  <DateField
                    label={t('trip.import.backArrives')}
                    mode="time"
                    value={clockDate(back.arrival)}
                    onChange={(date) => edit({ inbound: arriving(back, clockOf(date), booking.endTime) })}
                    style={styles.flex}
                    testID="import-back-arrives"
                  />
                </View>
              ) : null}
              <View style={[styles.row, styles.top, { gap: spacing.md }]}>
                <View style={styles.flex}>
                  <TextField label={t('trip.import.from')} value={out.from} onChangeText={(name) => rename('from', name)} testID="import-from" />
                </View>
                <View style={styles.flex}>
                  <TextField label={t('trip.import.to')} value={out.to} onChangeText={(name) => rename('to', name)} testID="import-to" />
                </View>
              </View>
            </>
          ) : null}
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
          {journey ? null : (
            <TextField label={t(excursion ? 'trip.import.meetingPlace' : 'trip.import.address')} value={booking.address} onChangeText={(address) => edit({ address })} testID="import-address" />
          )}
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
      {offerKeep ? (
        <>
          <SwitchRow
            label={t('stay.where.keep')}
            description={t('stay.where.keepHint')}
            icon="bookmark"
            value={keep}
            onValueChange={(keepStay) => onChange({ ...item, keepStay })}
            style={styles.keep}
            testID="import-keep"
          />
          {keep ? (
            <TextField
              label={t('stay.where.nameLabel')}
              placeholder={t('stay.where.nameExample')}
              value={booking.name ?? ''}
              onChangeText={(name) => edit({ name })}
              error={canSaveStay(stay) ? undefined : t('stay.where.keepMissing')}
              maxLength={80}
              testID="import-stay-name"
            />
          ) : null}
        </>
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
  // La carte a déjà sa marge.
  keep: { paddingHorizontal: 0 },
});
