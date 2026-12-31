import { StyleSheet, View } from 'react-native';

import type { ExpenseCategory } from '@/domain/types';
import { Icon, solid, useTheme } from '@/ui';

import { CATEGORY_ICONS } from './expenseDisplay';
import { categoryColor } from './stats/chartColors';

/** Icône d'une catégorie, dans SA couleur (la même que dans « Par catégorie »), en carré plein comme partout dans l'app. */
export function CategoryBubble({ category, size = 44 }: { category: ExpenseCategory; size?: number }) {
  const theme = useTheme();
  const color = categoryColor(theme, category);
  return (
    <View style={[styles.bubble, { width: size, height: size, borderRadius: size / 3, backgroundColor: color }]}>
      <Icon name={solid(CATEGORY_ICONS[category])} size={Math.round(size / 2)} color={theme.colors.onPrimary} />
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
