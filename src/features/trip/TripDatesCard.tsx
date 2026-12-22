import { StyleSheet, View } from 'react-native';

import { diffDays, parseISODate } from '@/domain/dates';
import type { ISODate } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Card, DateField, Text, useTheme } from '@/ui';

export interface TripDatesCardProps {
  startDate: ISODate | null;
  endDate: ISODate | null;
  startError?: string;
  endError?: string;
  onStart: (date: Date) => void;
  onEnd: (date: Date) => void;
}

/** Départ, retour, et le nombre de nuits entre les deux, dans une seule carte. */
export function TripDatesCard({ startDate, endDate, startError, endError, onStart, onEnd }: TripDatesCardProps) {
  const { colors, spacing } = useTheme();
  const nights = startDate && endDate ? diffDays(startDate, endDate) : 0;
  return (
    <Card>
      <View style={[styles.row, { gap: spacing.md }]}>
        <DateField
          label={t('trip.form.leave')}
          value={startDate ? parseISODate(startDate) : null}
          onChange={onStart}
          placeholder={t('trip.form.datePlaceholder')}
          error={startError}
          style={styles.flex}
          short
          bare
          testID="trip-start"
        />
        <View style={styles.middle}>
          {nights > 0 ? (
            <View style={[styles.nights, { backgroundColor: colors.primarySoft }]}>
              <Text variant="caption" weight="semibold" tone="primary" numberOfLines={1}>
                {tn('roadtrip.nightsCount', nights)}
              </Text>
            </View>
          ) : (
            <View style={[styles.line, { backgroundColor: colors.border }]} />
          )}
        </View>
        <DateField
          label={t('trip.form.comeBack')}
          value={endDate ? parseISODate(endDate) : null}
          onChange={onEnd}
          minimumDate={startDate ? parseISODate(startDate) : undefined}
          placeholder={t('trip.form.datePlaceholder')}
          error={endError}
          style={styles.flex}
          short
          bare
          testID="trip-end"
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  middle: { alignItems: 'center', justifyContent: 'center' },
  nights: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 14 },
  line: { width: 1, height: 40 },
});
