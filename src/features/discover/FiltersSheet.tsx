import { StyleSheet, View } from 'react-native';

import { normalizeSearch } from '@/domain/places';
import { t } from '@/i18n';
import { setDiscoverRadius } from '@/services/discover';
import { CategoryTiles, Chip, Sheet, Text, useTheme } from '@/ui';

import { RadiusPicker } from './RadiusPicker';
import type { Explorer } from './useExplorer';
import { levelLabel } from './useTripBudget';

export interface FiltersSheetProps {
  visible: boolean;
  onClose: () => void;
  explorer: Explorer;
  onAround: (key: string) => void;
  /** Enseignes de la liste (« Basic-Fit ») : pour retrouver sa salle de sport à l'étranger. */
  brands: readonly { brand: string; count: number }[];
  brand: string | null;
  onBrand: (brand: string | null) => void;
  allPrices: boolean;
  onAllPrices: (all: boolean) => void;
}

/** Ce qui se règle rarement : autour de quoi, jusqu'où, quelle enseigne, quel prix. */
export function FiltersSheet({ visible, onClose, explorer, onAround, brands, brand, onBrand, allPrices, onAllPrices }: FiltersSheetProps) {
  const { spacing } = useTheme();
  const { anchors, anchor, budgetLevels, hidden } = explorer;
  return (
    <Sheet visible={visible} onClose={onClose} title={t('discover.screen.filters')} scroll testID="discover-filters-sheet">
      <View style={{ gap: spacing.lg }}>
        {anchor ? (
          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="semibold" tone="secondary">
              {t('discover.screen.around')}
            </Text>
            <CategoryTiles
              options={anchors.map((item) => ({
                value: item.key,
                label: item.label,
                icon: item.key === 'city' ? 'navigate-outline' : item.key.startsWith('event:') ? 'calendar-outline' : 'heart-outline',
                tone: item.key === 'city' ? 'primary' : item.key.startsWith('event:') ? 'success' : 'accent',
                testID: `discover-anchor-${item.key}`,
              }))}
              value={anchor.key}
              onChange={onAround}
              accessibilityLabel={t('discover.screen.around')}
              testID="discover-anchors"
            />
            <RadiusPicker value={explorer.data.radiusKm} onChange={(km) => void setDiscoverRadius(km)} testID="discover-radius" />
          </View>
        ) : null}
        {brands.length > 1 ? (
          <View style={{ gap: spacing.sm }}>
            <Text variant="subhead" weight="semibold" tone="secondary">
              {t('discover.screen.brandsFilter')}
            </Text>
            <CategoryTiles
              options={[
                { value: '', label: t('discover.screen.allBrands'), testID: 'discover-brand-all' },
                ...brands.slice(0, 12).map((item) => ({
                  value: item.brand,
                  label: item.brand,
                  count: item.count,
                  accessibilityLabel: t('discover.screen.brandA11y', { brand: item.brand, count: item.count }),
                  testID: `discover-brand-${normalizeSearch(item.brand).replace(/ /g, '-')}`,
                })),
              ]}
              value={brand ?? ''}
              onChange={(next) => onBrand(next || null)}
              accessibilityLabel={t('discover.screen.brandsFilter')}
              testID="discover-brands"
            />
          </View>
        ) : null}
        {budgetLevels ? (
          <View style={[styles.row, { gap: spacing.sm }]} testID="discover-budget">
            <Text variant="footnote" tone="secondary" style={styles.flex}>
              {t('budget.discover.line', { meal: levelLabel(budgetLevels.mealLevel), activities: levelLabel(budgetLevels.activityLevel) })}
              {hidden > 0 ? ` · ${t('budget.discover.hidden', { count: hidden })}` : ''}
            </Text>
            {hidden > 0 || allPrices ? (
              <Chip label={allPrices ? t('budget.discover.showLess') : t('budget.discover.showAll')} selected={allPrices} onPress={() => onAllPrices(!allPrices)} testID="discover-budget-toggle" />
            ) : null}
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' }, flex: { flex: 1 } });
