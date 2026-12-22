import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { BookingDraft, BookingKind } from '@/domain/bookingImport';
import { deviceTimeZone, formatDateRange, formatDateTime, formatDayShort, parseISODate, toISODate } from '@/domain/dates';
import type { CurrencyCode } from '@/domain/types';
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
  other: 'document-outline',
};
const KINDS = Object.keys(KIND_ICONS) as BookingKind[];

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
  const { booking } = item;
  const edit = (changes: Partial<BookingDraft>) => onChange({ ...item, booking: { ...booking, ...changes } });
  const title = itemTitle(item);
  const help = needsHelp(item);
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
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} tone="secondary" />
      </PressableScale>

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
                edit({ startDate, ...(booking.endDate && booking.endDate < startDate ? { endDate: null, endTime: null } : {}) });
              }}
              style={styles.flex}
              short
              testID="import-start"
            />
            <DateField
              label={t('trip.import.end')}
              value={booking.endDate ? parseISODate(booking.endDate) : null}
              onChange={(date) => edit({ endDate: toISODate(date) })}
              minimumDate={booking.startDate ? parseISODate(booking.startDate) : undefined}
              style={styles.flex}
              short
              testID="import-end"
            />
          </View>
          <TextField label={t('trip.import.address')} value={booking.address} onChangeText={(address) => edit({ address })} testID="import-address" />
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
