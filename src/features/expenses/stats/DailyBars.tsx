import { StyleSheet, View } from 'react-native';

import type { TripCost } from '@/domain/expenseStats';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode } from '@/domain/types';
import { t } from '@/i18n';
import { Text, useTheme } from '@/ui';

import { dayLabel } from '../expenseDisplay';
import { monthMarks } from './dailyAxis';
import { DayBar } from './DayBar';

export interface DailyBarsProps {
  days: TripCost['byDay'];
  currency: CurrencyCode;
}

const CHART_HEIGHT = 96;
/** Au-delà, on ne garde que les derniers jours pour que chaque barre reste lisible. */
const MAX_BARS = 16;

/** Petites barres verticales : combien le groupe a dépensé chaque jour. */
export function DailyBars({ days, currency }: DailyBarsProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const shown = days.slice(-MAX_BARS);
  const max = shown.reduce((highest, row) => Math.max(highest, row.minor), 0);
  const peak = shown.find((row) => row.minor === max && max > 0) ?? null;
  const count = shown.length;
  const gap = count > 10 ? 4 : 8;
  const marks = monthMarks(shown.map((row) => row.day));
  const summary = t('expenses.trip.daysA11y', {
    details: shown
      .filter((row) => row.minor > 0)
      .map((row) => t('expenses.trip.dayItem', { day: dayLabel(row.day), amount: formatMoney(row.minor, currency) }))
      .join(', '),
  });

  return (
    <View accessible accessibilityLabel={summary} style={{ gap: spacing.sm }} testID="trip-days">
      <View>
        <View style={[styles.chart, { height: CHART_HEIGHT, gap }]}>
          {shown.map((row, index) => (
            <DayBar
              key={row.day}
              fraction={max > 0 ? row.minor / max : 0}
              color={row === peak ? colors.accent : colors.primary}
              empty={row.minor === 0}
              delay={index * 40}
            />
          ))}
        </View>
        <View style={[styles.axis, { backgroundColor: colors.border }]} />
        <View style={[styles.labels, { gap, marginTop: spacing.xs }]}>
          {shown.map((row) => (
            <Text key={row.day} variant="caption" tone={row === peak ? 'default' : 'tertiary'} align="center" style={styles.label}>
              {String(Number(row.day.slice(8, 10)))}
            </Text>
          ))}
        </View>
        {/* Le mois, sous le premier jour et à chaque changement de mois (« déc. », « janv. »). */}
        <View style={styles.months} testID="trip-days-months">
          {/* Texte invisible : donne à la ligne la hauteur d'une légende, même avec un grand texte. */}
          <Text variant="caption" style={styles.ghost}>
            {' '}
          </Text>
          {marks.map((mark) => {
            // Près du bord droit, le mois s'aligne à droite pour ne pas sortir du cadre.
            const nearEnd = count > 1 && mark.index / count > 0.75;
            const place = nearEnd
              ? { right: `${((count - 1 - mark.index) / count) * 100}%` as const }
              : { left: `${(mark.index / count) * 100}%` as const };
            return (
              <Text
                key={mark.index}
                variant="caption"
                tone="secondary"
                weight="semibold"
                numberOfLines={1}
                style={[styles.month, place]}>
                {mark.label}
              </Text>
            );
          })}
        </View>
      </View>
      {peak ? (
        <View style={[styles.peak, { gap: spacing.xs + 2 }]}>
          <View style={[styles.dot, { backgroundColor: colors.accent }]} />
          <Text variant="footnote" tone="secondary" style={styles.flex}>
            {t('expenses.trip.daysMax', { day: dayLabel(peak.day), amount: formatMoney(peak.minor, currency) })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end' },
  axis: { height: 1 },
  labels: { flexDirection: 'row' },
  label: { flex: 1 },
  months: { marginTop: 2 },
  ghost: { opacity: 0 },
  month: { position: 'absolute', top: 0 },
  peak: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 3 },
  flex: { flex: 1 },
});
