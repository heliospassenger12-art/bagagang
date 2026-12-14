import { StyleSheet, View } from 'react-native';

import { Text, useTheme } from '@/ui';

export interface ChartLegendProps {
  items: { label: string; color: string }[];
}

/** Légende d'un graphique : pastille de couleur + libellé (le sens ne repose jamais sur la couleur seule). */
export function ChartLegend({ items }: ChartLegendProps) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { gap: spacing.lg }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {items.map((item) => (
        <View key={item.label} style={[styles.item, { gap: spacing.xs + 2 }]}>
          <View style={[styles.dot, { backgroundColor: item.color }]} />
          <Text variant="caption" tone="secondary">
            {item.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  item: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 3 },
});
