import { useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { personExpenses } from '@/domain/expenseStats';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode, Expense, ID } from '@/domain/types';
import { t } from '@/i18n';
import { Button, Divider, Icon, PressableScale, Sheet, Text, tonePalette, useTheme } from '@/ui';

import { CATEGORY_ICONS, dayLabel } from '../expenseDisplay';

export interface PersonExpensesSheetProps {
  visible: boolean;
  onClose: () => void;
  userId: ID | null;
  title: string;
  /** Ce que la personne a payé, sa part, et ses remboursements. */
  summary: string;
  /** Dépenses COMMUNES uniquement : une dépense perso n'est jamais listée ici. */
  groupExpenses: readonly Expense[];
  currency: CurrencyCode;
  /** Appelé une fois la feuille fermée. */
  onOpenExpense: (expense: Expense) => void;
  /** Prénom, si c'est un ami sans l'app : on peut dire qu'il a rejoint le voyage. */
  guestName: string | null;
  /** Appelé une fois la feuille fermée. */
  onJoined: () => void;
}

/** Feuille « Dépenses de Léa » : ce qu'elle a payé et sa part, dépense par dépense. */
export function PersonExpensesSheet({
  visible,
  onClose,
  userId,
  title,
  summary,
  groupExpenses,
  currency,
  onOpenExpense,
  guestName,
  onJoined,
}: PersonExpensesSheetProps) {
  const theme = useTheme();
  const { spacing } = theme;
  // Ce qui s'ouvre ensuite, une fois la feuille fermée (iOS refuse d'ouvrir quoi que ce soit pendant la fermeture).
  const pending = useRef<(() => void) | null>(null);
  const closeThen = (next: () => void) => {
    pending.current = next;
    onClose();
  };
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
        const next = pending.current;
        pending.current = null;
        next?.();
      }}
      footer={
        guestName ? (
          <Button
            title={t('expenses.everyone.joined', { name: guestName })}
            icon="person-add-outline"
            variant="tonal"
            onPress={() => closeThen(onJoined)}
            fullWidth
            testID="person-joined"
          />
        ) : undefined
      }
      testID="person-expenses-sheet">
      {summary ? (
        <Text variant="subhead" tone="secondary" style={{ marginBottom: spacing.md }} testID="person-expenses-summary">
          {summary}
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
                onPress={() => closeThen(() => onOpenExpense(line.expense))}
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
