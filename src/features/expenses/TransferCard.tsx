import { StyleSheet, View } from 'react-native';

import type { Transfer } from '@/domain/balances';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode, ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { Button, Card, Text, useTheme } from '@/ui';

import { nameOf } from './expenseDisplay';
import { TransferNames } from './TransferNames';

export interface TransferCardProps {
  transfer: Transfer;
  usersById: Record<ID, User>;
  currency: CurrencyCode;
  /** Appelé au toucher de « Marquer comme remboursé » (l'écran demande combien). */
  onMarkPaid: () => void;
  /** Donné quand l'identité affichée est celle qui paie : « Rembourser » (PayPal, Wero) remplace « Marquer comme remboursé ». */
  onPay?: () => void;
  loading?: boolean;
  testID?: string;
}

/** Un virement conseillé : « Malik → Léa · 110,16 € » et le bouton pour l'enregistrer une fois fait. */
export function TransferCard({ transfer, usersById, currency, onMarkPaid, onPay, loading, testID }: TransferCardProps) {
  const { spacing } = useTheme();
  const fromName = nameOf(usersById, transfer.from);
  const toName = nameOf(usersById, transfer.to);
  const amount = formatMoney(transfer.amountMinor, currency);

  return (
    <Card style={{ gap: spacing.md }} testID={testID}>
      <View
        accessible
        accessibilityLabel={t('expenses.balances.transferA11y', { from: fromName, to: toName, amount })}
        style={[styles.row, { gap: spacing.sm }]}>
        <TransferNames transfer={transfer} usersById={usersById} testID={testID ? `${testID}-label` : undefined} />
        <Text variant="headline" testID={testID ? `${testID}-amount` : undefined}>
          {amount}
        </Text>
      </View>
      {onPay ? (
        <Button
          title={t('payments.pay')}
          icon="card-outline"
          onPress={onPay}
          loading={loading}
          fullWidth
          accessibilityLabel={t('payments.payA11y', { name: toName, amount })}
          testID={testID ? `${testID}-pay` : undefined}
        />
      ) : (
        <Button
          title={t('expenses.balances.markPaid')}
          icon="checkmark-circle-outline"
          variant="tonal"
          onPress={onMarkPaid}
          loading={loading}
          fullWidth
          testID={testID ? `${testID}-settle` : undefined}
        />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
