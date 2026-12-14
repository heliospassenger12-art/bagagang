import { useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { personExpenses, type MemberStats } from '@/domain/expenseStats';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode, Expense, ID } from '@/domain/types';
import { t } from '@/i18n';
import { Divider, Icon, PressableScale, Sheet, Text, tonePalette, useTheme } from '@/ui';

import { CATEGORY_ICONS, dayLabel } from '../expenseDisplay';

export interface PersonExpensesSheetProps {
  visible: boolean;
  onClose: () => void;
  userId: ID | null;
  title: string;
  stats: MemberStats | null;
  /** Dépenses COMMUNES uniquement : une dépense perso n'est jamais listée ici. */
  groupExpenses: readonly Expense[];
  currency: CurrencyCode;
  /** Appelé une fois la feuille fermée (iOS refuse d'ouvrir un écran pendant la fermeture). */
  onOpenExpense: (expense: Expense) => void;
}

/** Feuille « Dépenses de Léa » : ce qu'elle a payé et sa part, dépense par dépense. */
export function PersonExpensesSheet({
  visible,
  onClose,
  userId,
  title,
  stats,
  groupExpenses,
  currency,
  onOpenExpense,
}: PersonExpensesSheetProps) {
  const theme = useTheme();
  const { spacing } = theme;
  const pending = useRef<Expense | null>(null);
  const lines = useMemo(
    () => (userId ? personExpenses(groupExpenses, userId, currency) : []),
    [groupExpenses, userId, currency],
  );
  const palette = tonePalette(theme, 'primary');
  const money = (minor: number) => formatMoney(minor, currency);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={title}
      scroll
      onClosed={() => {
        const expense = pending.current;
        pending.current = null;
        if (expense) onOpenExpense(expense);
      }}
      testID="person-expenses-sheet">
      {stats ? (
        <Text variant="subhead" tone="secondary" style={{ marginBottom: spacing.md }} testID="person-expenses-summary">
          {t('expenses.everyone.sheetSummary', { paid: money(stats.paidMinor), share: money(stats.shareMinor) })}
        </Text>
      ) : null}
      {lines.length === 0 ? (
        <Text variant="callout" tone="secondary" style={{ paddingVertical: spacing.lg }}>
          {t('expenses.everyone.sheetEmpty')}
        </Text>
      ) : (
        lines.map((line, index) => {
          const detail = [
            line.paidMinor > 0 ? t('expenses.everyone.linePaid', { amount: money(line.paidMinor) }) : null,
            line.shareMinor > 0 ? t('expenses.everyone.lineShare', { amount: money(line.shareMinor) }) : null,
          ]
            .filter(Boolean)
            .join(' · ');
          return (
            <View key={line.expense.id}>
              {index > 0 ? <Divider /> : null}
              <PressableScale
                onPress={() => {
                  pending.current = line.expense;
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityLabel={t('expenses.everyone.lineA11y', {
                  title: line.expense.title,
                  date: dayLabel(line.expense.date),
                  detail,
                })}
                style={[styles.row, { gap: spacing.md, paddingVertical: spacing.md }]}
                testID={`person-expense-${index}`}>
                <View style={[styles.bubble, { backgroundColor: palette.soft }]}>
                  <Icon name={CATEGORY_ICONS[line.expense.category]} size={18} color={palette.fg} />
                </View>
                <View style={styles.flex}>
                  <Text variant="callout" numberOfLines={1}>
                    {line.expense.title}
                  </Text>
                  <Text variant="footnote" tone="secondary" numberOfLines={1}>
                    {dayLabel(line.expense.date)}
                  </Text>
                </View>
                <View style={styles.amounts}>
                  {line.paidMinor > 0 ? (
                    <Text variant="footnote" weight="semibold" tone="primary">
                      {t('expenses.everyone.linePaid', { amount: money(line.paidMinor) })}
                    </Text>
                  ) : null}
                  {line.shareMinor > 0 ? (
                    <Text variant="footnote" tone="secondary">
                      {t('expenses.everyone.lineShare', { amount: money(line.shareMinor) })}
                    </Text>
                  ) : null}
                </View>
              </PressableScale>
            </View>
          );
        })
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  bubble: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  amounts: { alignItems: 'flex-end', gap: 2 },
});
