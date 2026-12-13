import { StyleSheet, View } from 'react-native';

import { formatMoney } from '@/domain/money';
import type { CurrencyCode } from '@/domain/types';
import { t } from '@/i18n';
import { Button, Card, Icon, Text, tonePalette, useTheme, type IconName, type Tone } from '@/ui';

import { balanceKind } from './expenseModel';

export interface ExpensesSummaryCardProps {
  /** Total des dépenses communes, dans la devise du voyage. */
  totalMinor: number;
  /** Solde de l'identité affichée : positif = on lui doit, négatif = elle doit. */
  netMinor: number;
  currency: CurrencyCode;
  onSettle: () => void;
}

const BALANCE_STYLE: Record<'owed' | 'owes' | 'even', { tone: Tone; icon: IconName }> = {
  owed: { tone: 'success', icon: 'arrow-down-circle' },
  owes: { tone: 'accent', icon: 'arrow-up-circle' },
  even: { tone: 'neutral', icon: 'checkmark-circle' },
};

/** Carte du haut de l'onglet : total du groupe, mon solde en clair, accès à l'équilibrage. */
export function ExpensesSummaryCard({ totalMinor, netMinor, currency, onSettle }: ExpensesSummaryCardProps) {
  const theme = useTheme();
  const { spacing, radius } = theme;
  const kind = balanceKind(netMinor);
  const palette = tonePalette(theme, BALANCE_STYLE[kind].tone);
  // Le signe est porté par la phrase (« On vous doit » / « Vous devez ») : on affiche la valeur absolue.
  const amount = formatMoney(Math.abs(netMinor), currency);
  const balanceText =
    kind === 'owed'
      ? t('expenses.summary.owed', { amount })
      : kind === 'owes'
        ? t('expenses.summary.owes', { amount })
        : t('expenses.summary.even');

  return (
    <Card testID="expenses-summary" style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.xs }}>
        <Text variant="footnote" tone="secondary">
          {t('expenses.summary.total')}
        </Text>
        <Text variant="largeTitle" testID="expenses-total">
          {formatMoney(totalMinor, currency)}
        </Text>
      </View>
      <View
        style={[
          styles.balance,
          { backgroundColor: palette.soft, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
        ]}>
        <Icon name={BALANCE_STYLE[kind].icon} size={20} color={palette.fg} />
        <Text variant="callout" weight="semibold" style={[styles.flex, { color: palette.fg }]} testID="expenses-my-balance">
          {balanceText}
        </Text>
      </View>
      <Button
        title={t('expenses.summary.settle')}
        icon="swap-horizontal"
        variant="tonal"
        onPress={onSettle}
        fullWidth
        testID="expenses-settle"
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  balance: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
