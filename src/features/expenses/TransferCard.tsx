import { StyleSheet, View } from 'react-native';

import type { Transfer } from '@/domain/balances';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode, ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { Avatar, Button, Card, Text, useTheme } from '@/ui';

import { nameOf } from './expenseDisplay';

export interface TransferCardProps {
  transfer: Transfer;
  usersById: Record<ID, User>;
  currency: CurrencyCode;
  /** Appelé au toucher de « Marquer comme remboursé » (la confirmation est gérée par l'écran). */
  onMarkPaid: () => void;
  /** Donné quand l'identité affichée est celle qui paie : « Rembourser » (PayPal, Wero) remplace « Marquer comme remboursé ». */
  onPay?: () => void;
  loading?: boolean;
  testID?: string;
}

/** Un virement conseillé : « Malik → Léa · 110,16 € » et le bouton pour l'enregistrer une fois fait. */
export function TransferCard({ transfer, usersById, currency, onMarkPaid, onPay, loading, testID }: TransferCardProps) {
  const { colors, spacing } = useTheme();
  const from = usersById[transfer.from];
  const to = usersById[transfer.to];
  const fromName = nameOf(usersById, transfer.from);
  const toName = nameOf(usersById, transfer.to);
  const amount = formatMoney(transfer.amountMinor, currency);

  return (
    <Card style={{ gap: spacing.md }} testID={testID}>
      <View
        accessible
        accessibilityLabel={t('expenses.balances.transferA11y', { from: fromName, to: toName, amount })}
        style={[styles.row, { gap: spacing.sm }]}>
        {/* Les deux avatars se chevauchent pour laisser la place aux prénoms sur un petit écran. */}
        <View style={styles.row}>
          {from ? <Avatar name={from.name} color={from.color} avatar={from.avatar} size={32} /> : null}
          {to ? (
            <Avatar name={to.name} color={to.color} avatar={to.avatar} size={32} ring ringColor={colors.surface} style={styles.overlap} />
          ) : null}
        </View>
        <Text variant="headline" numberOfLines={1} style={styles.flex} testID={testID ? `${testID}-label` : undefined}>
          {t('expenses.balances.transfer', { from: fromName, to: toName })}
        </Text>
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
  flex: { flex: 1, minWidth: 0 },
  overlap: { marginLeft: -10 },
});
