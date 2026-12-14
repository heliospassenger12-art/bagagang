import { ScrollView, StyleSheet } from 'react-native';

import { countForFilter, MEMORY_FILTERS, type MemoryCounts, type MemoryFilter } from '@/domain/memories';
import { t } from '@/i18n';
import { Chip, useTheme } from '@/ui';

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
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      accessibilityLabel={t('memories.filters.label')}
      // Les pastilles défilent d'un bord à l'autre de l'écran, avec la même marge que le contenu.
      contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, gap: spacing.sm }]}
      testID="memories-filters">
      {MEMORY_FILTERS.map((filter) => {
        const label = t(FILTER_META[filter].label);
        const count = countForFilter(counts, filter);
        return (
          <Chip
            key={filter}
            label={count > 0 ? t('memories.filters.withCount', { label, count }) : label}
            icon={FILTER_META[filter].icon}
            selected={value === filter}
            onPress={() => onChange(filter)}
            accessibilityLabel={t('memories.filters.a11y', { label, count })}
            testID={`memories-filter-${filter}`}
          />
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', paddingVertical: 4 },
});
