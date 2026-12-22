import { StyleSheet, View } from 'react-native';

import type { ExpenseCategory } from '@/domain/types';
import { t } from '@/i18n';
import { Button, Card, PressableScale, Text, useTheme } from '@/ui';

import { CategoryBubble } from './CategoryBubble';

const STARTERS: ExpenseCategory[] = ['lodging', 'transport', 'food', 'groceries'];

/** Aucune dépense encore : on touche ce qu'on vient de payer, le formulaire s'ouvre dans la bonne catégorie. */
export function ExpensesEmpty({ onAdd }: { onAdd: (category?: ExpenseCategory) => void }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.lg, paddingTop: spacing.lg }} testID="expenses-empty">
      <View style={{ gap: spacing.xs, paddingHorizontal: spacing.md }}>
        <Text variant="title" align="center" accessibilityRole="header">
          {t('expenses.empty.groupTitle')}
        </Text>
        <Text variant="callout" tone="secondary" align="center">
          {t('expenses.empty.groupMessage')}
        </Text>
      </View>
      <View style={[styles.grid, { gap: spacing.md }]}>
        {STARTERS.map((category) => {
          const label = t(`expenses.categories.${category}`);
          return (
            <PressableScale
              key={category}
              onPress={() => onAdd(category)}
              haptic="selection"
              accessibilityRole="button"
              accessibilityLabel={t('expenses.empty.starterA11y', { category: label })}
              style={styles.cell}
              testID={`expenses-start-${category}`}>
              <Card style={[styles.tile, { gap: spacing.sm }]}>
                <CategoryBubble category={category} size={54} />
                <Text variant="callout" weight="semibold">
                  {label}
                </Text>
              </Card>
            </PressableScale>
          );
        })}
      </View>
      <Button title={t('expenses.add')} icon="add" size="lg" onPress={() => onAdd()} fullWidth testID="expenses-empty-add" />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { flexGrow: 1, flexBasis: '45%' },
  tile: { alignItems: 'center' },
});
