import { StyleSheet, View } from 'react-native';

import { formatMoney } from '@/domain/money';
import type { CurrencyCode } from '@/domain/types';
import { t } from '@/i18n';
import { Card, Divider, Icon, Text, useTheme } from '@/ui';

export interface BudgetCardProps {
  /** Résultat de `personalBudget` (src/domain/balances). */
  budget: { privateMinor: number; shareOfGroupMinor: number; totalMinor: number };
  currency: CurrencyCode;
}

/** « Mon budget » : mes dépenses perso + ma part des dépenses communes = ce que le voyage me coûte. */
export function BudgetCard({ budget, currency }: BudgetCardProps) {
  const { spacing } = useTheme();
  const line = (label: string, minor: number, testID: string) => (
    <View style={[styles.line, { gap: spacing.md }]}>
      <Text variant="callout" tone="secondary" style={styles.flex}>
        {label}
      </Text>
      <Text variant="callout" weight="semibold" testID={testID}>
        {formatMoney(minor, currency)}
      </Text>
    </View>
  );

  return (
    <Card testID="budget-card" style={{ gap: spacing.sm }}>
      {line(t('expenses.budget.private'), budget.privateMinor, 'budget-private')}
      {line(t('expenses.budget.share'), budget.shareOfGroupMinor, 'budget-share')}
      <Divider />
      <View style={[styles.line, { gap: spacing.md }]}>
        <Text variant="headline" style={styles.flex}>
          {t('expenses.budget.total')}
        </Text>
        <Text variant="title2" testID="budget-total">
          {formatMoney(budget.totalMinor, currency)}
        </Text>
      </View>
      <View style={[styles.line, { gap: spacing.xs + 2 }]}>
        <Icon name="lock-closed" size={14} tone="tertiary" />
        <Text variant="footnote" tone="tertiary" style={styles.flex}>
          {t('expenses.budget.hint')}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
