import { View } from 'react-native';

import { countForFilter, MEMORY_FILTERS, type MemoryCounts, type MemoryFilter } from '@/domain/memories';
import { t } from '@/i18n';
import { CategoryTiles, useTheme } from '@/ui';

import { FILTER_META } from './memoriesText';

export interface MemoryFilterBarProps {
  value: MemoryFilter;
  onChange: (filter: MemoryFilter) => void;
  /** Compteurs de ce que l'identité affichée a le droit de voir (jamais plus). */
  counts: MemoryCounts;
}

/** Filtres du haut de l'écran : Tout, Cartes postales, Vidéos, Albums, Favoris, avec leur nombre. */
export function MemoryFilterBar({ value, onChange, counts }: MemoryFilterBarProps) {
  const { spacing } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.lg }}>
      <CategoryTiles
        options={MEMORY_FILTERS.map((filter) => {
          const { icon, tone, label: key } = FILTER_META[filter];
          const label = t(key);
          const count = countForFilter(counts, filter);
          return { value: filter, label, icon, tone, count, accessibilityLabel: t('memories.filters.a11y', { label, count }), testID: `memories-filter-${filter}` };
        })}
        value={value}
        onChange={onChange}
        accessibilityLabel={t('memories.filters.label')}
        testID="memories-filters"
      />
    </View>
  );
}
