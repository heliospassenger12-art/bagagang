import { StyleSheet, View } from 'react-native';

import { expenseToBase } from '@/domain/balances';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode, Expense, ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { Card, Icon, Text, VisibilityBadge, tonePalette, useTheme } from '@/ui';

import { CategoryBubble } from './CategoryBubble';
import { SETTLEMENT_ICON, paidByLabel, settlementLabel } from './expenseDisplay';

export interface ExpenseRowProps {
  expense: Expense;
  /** Devise du voyage : sert à afficher le montant converti d'une dépense en devise étrangère. */
  baseCurrency: CurrencyCode;
  usersById: Record<ID, User>;
  /** Identité affichée. */
  meId: ID;
  onPress: () => void;
}

/**
 * Une ligne de la liste : dépense (icône de catégorie, « Payé par… ») ou
 * remboursement (présenté plus discrètement, en vert, pour ne pas le confondre
 * avec un achat).
 */
export function ExpenseRow({ expense, baseCurrency, usersById, meId, onPress }: ExpenseRowProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const isSettlement = expense.kind === 'settlement';
  const isPersonal = expense.visibility !== 'group';
  const palette = tonePalette(theme, 'success');

  const amount = formatMoney(expense.amountMinor, expense.currency);
  // Montant converti seulement si la dépense n'est pas dans la devise du voyage.
  const converted =
    expense.currency !== baseCurrency
      ? t('expenses.row.converted', {
          amount: formatMoney(expenseToBase(expense, baseCurrency).totalBaseMinor, baseCurrency),
        })
      : null;

  const title = isSettlement ? settlementLabel(expense, usersById, meId) : expense.title;
  const detail = isSettlement
    ? t('expenses.row.settlementCaption')
    : isPersonal
      ? t('expenses.row.personal')
      : paidByLabel(expense, usersById, meId);

  return (
    <Card
      onPress={onPress}
      padding="sm"
      elevated={!isSettlement}
      accessibilityLabel={t('expenses.row.a11y', { title, amount, detail })}
      style={isSettlement ? { backgroundColor: colors.surfaceAlt } : undefined}
      testID={`expense-row-${expense.id}`}>
      <View style={[styles.row, { gap: spacing.md }]}>
        {isSettlement ? (
          <View style={[styles.bubble, { backgroundColor: palette.soft }]}>
            <Icon name={SETTLEMENT_ICON} size={22} color={palette.fg} />
          </View>
        ) : (
          <CategoryBubble category={expense.category} />
        )}
        <View style={styles.texts}>
          {/* Un remboursement nomme deux personnes : un prénom long ne doit pas cacher la seconde. */}
          <Text variant={isSettlement ? 'callout' : 'headline'} numberOfLines={isSettlement ? 4 : 2}>
            {title}
          </Text>
          <View style={[styles.detail, { gap: spacing.xs + 2 }]}>
            {/* Cadenas = dépense perso, personnes = dépense commune : visible d'un coup d'œil. */}
            <VisibilityBadge visibility={expense.visibility} compact editable={false} />
            <Text variant="footnote" tone="secondary" numberOfLines={1} style={styles.flex}>
              {detail}
            </Text>
          </View>
        </View>
        <View style={styles.amounts}>
          <Text variant="headline" tone={isSettlement ? 'success' : 'default'}>
            {amount}
          </Text>
          {converted ? (
            <Text variant="footnote" tone="secondary">
              {converted}
            </Text>
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  bubble: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, minWidth: 0, gap: 2 },
  detail: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  amounts: { alignItems: 'flex-end', gap: 2 },
});
