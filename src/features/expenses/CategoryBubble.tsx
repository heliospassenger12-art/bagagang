import { StyleSheet, View } from 'react-native';

import type { ExpenseCategory } from '@/domain/types';
import { Icon, useTheme } from '@/ui';

import { CATEGORY_ICONS } from './expenseDisplay';
import { categoryColor } from './stats/chartColors';

/** Icône d'une catégorie, dans SA couleur (la même que dans « Par catégorie »), sur un fond très léger de cette couleur. */
export function CategoryBubble({ category, size = 44 }: { category: ExpenseCategory; size?: number }) {
  const theme = useTheme();
  const color = categoryColor(theme, category);
  return (
    <View style={[styles.bubble, { width: size, height: size, borderRadius: size / 3 }]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: 0.14 }]} />
      <Icon name={CATEGORY_ICONS[category]} size={Math.round(size / 2)} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
