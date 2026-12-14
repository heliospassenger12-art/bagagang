import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G } from 'react-native-svg';

import type { TripCost } from '@/domain/expenseStats';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode } from '@/domain/types';
import { t } from '@/i18n';
import { Icon, Text, motion, useTheme } from '@/ui';

import { CATEGORY_ICONS } from '../expenseDisplay';
import { categoryColor } from './chartColors';

export interface CategoryDonutProps {
  categories: TripCost['byCategory'];
  totalMinor: number;
  currency: CurrencyCode;
}

const SIZE = 148;
const STROKE = 22;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/** Petit espace entre deux parts de l'anneau (en points le long du cercle). */
const GAP = 2;

/** Anneau de répartition par catégorie, avec sa légende (icône, nom, montant, pourcentage). */
export function CategoryDonut({ categories, totalMinor, currency }: CategoryDonutProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const reduced = useReducedMotion();
  const appear = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    appear.set(reduced ? 1 : withTiming(1, { duration: 600, easing: motion.easeOut }));
  }, [appear, reduced]);
  const ringStyle = useAnimatedStyle(() => ({
    opacity: appear.get(),
    transform: [{ rotate: `${(appear.get() - 1) * 90}deg` }, { scale: 0.9 + appear.get() * 0.1 }],
  }));

  const total = categories.reduce((sum, row) => sum + row.minor, 0);
  const lengths = categories.map((row) => (total > 0 ? (row.minor / total) * CIRCUMFERENCE : 0));
  const arcs = categories.map((row, index) => {
    const length = lengths[index];
    const start = lengths.slice(0, index).reduce((sum, value) => sum + value, 0);
    const visible = categories.length > 1 ? Math.max(0.5, length - GAP) : length;
    return { category: row.category, dash: `${visible} ${CIRCUMFERENCE - visible}`, offset: -start };
  });
  const summary = t('expenses.trip.categoriesA11y', {
    details: categories
      .map((row) =>
        t('expenses.trip.categoryA11y', {
          category: t(`expenses.categories.${row.category}`),
          amount: formatMoney(row.minor, currency),
          percent: row.percent,
        }),
      )
      .join(', '),
  });

  return (
    <View accessible accessibilityLabel={summary} style={{ gap: spacing.lg }} testID="trip-donut">
      <View style={styles.center}>
        <Animated.View style={ringStyle}>
          <Svg width={SIZE} height={SIZE}>
            <G rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`}>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={colors.surfaceAlt} strokeWidth={STROKE} fill="none" />
              {arcs.map((arc) => (
                <Circle
                  key={arc.category}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  stroke={categoryColor(theme, arc.category)}
                  strokeWidth={STROKE}
                  strokeDasharray={arc.dash}
                  strokeDashoffset={arc.offset}
                  fill="none"
                />
              ))}
            </G>
          </Svg>
        </Animated.View>
        <View style={styles.hole} pointerEvents="none">
          <Text variant="headline" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {formatMoney(totalMinor, currency, { compact: true })}
          </Text>
          <Text variant="caption" tone="secondary">
            {categories.length === 1
              ? t('expenses.trip.donutCenterOne')
              : t('expenses.trip.donutCenter', { count: categories.length })}
          </Text>
        </View>
      </View>
      <View style={{ gap: spacing.sm }}>
        {categories.map((row) => (
          <View key={row.category} style={[styles.row, { gap: spacing.sm }]} testID={`trip-category-${row.category}`}>
            <View style={[styles.swatch, { backgroundColor: categoryColor(theme, row.category) }]} />
            <Icon name={CATEGORY_ICONS[row.category]} size={16} tone="secondary" />
            <Text variant="subhead" style={styles.flex} numberOfLines={1}>
              {t(`expenses.categories.${row.category}`)}
            </Text>
            <Text variant="subhead" weight="semibold">
              {formatMoney(row.minor, currency)}
            </Text>
            <Text variant="footnote" tone="secondary" style={styles.percent}>
              {`${row.percent} %`}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  hole: {
    position: 'absolute',
    width: SIZE - STROKE * 2 - 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 28 },
  flex: { flex: 1, minWidth: 0 },
  swatch: { width: 12, height: 12, borderRadius: 3 },
  percent: { width: 44, textAlign: 'right' },
});
