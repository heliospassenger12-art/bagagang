import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { formatMoney } from '@/domain/money';
import type { Expense } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { deleteExpense } from '@/services/expenses';
import { haptics } from '@/services/haptics';
import {
  Avatar,
  Button,
  Card,
  Icon,
  Screen,
  ScreenHeader,
  Text,
  VisibilityBadge,
  confirm,
  useTheme,
  useToast,
} from '@/ui';

import { dayLabel, leaveToExpenses, nameOf, settlementLabel } from './expenseDisplay';
import { settlementReceiver } from './expenseModel';

export interface SettlementDetailProps {
  ctx: TripContext;
  settlement: Expense;
}

/** Détail d'un remboursement : lecture seule, on peut seulement le supprimer. */
export function SettlementDetail({ ctx, settlement }: SettlementDetailProps) {
  const { tripId, me, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const from = usersById[settlement.paidBy];
  const to = usersById[settlementReceiver(settlement)];
  const leave = () => leaveToExpenses(tripId);

  const remove = async () => {
    const accepted = await confirm({
      title: t('expenses.settlement.deleteTitle'),
      message: t('expenses.settlement.deleteMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!accepted) return;
    try {
      await deleteExpense(settlement.id, me.id);
      haptics.success();
      toast.show(t('expenses.settlement.deleted'));
      leave();
    } catch (error) {
      toast.show(errorMessage(error, { 'not-found': t('expenses.errors.notFound') }), { tone: 'danger' });
    }
  };

  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('expenses.settlement.title')} back={leave} />}
      contentContainerStyle={{ gap: spacing.lg, paddingTop: spacing.sm }}
      testID="settlement-detail">
      <Card style={[styles.card, { gap: spacing.md }]}>
        <View style={[styles.row, { gap: spacing.md }]}>
          {from ? <Avatar name={from.name} color={from.color} avatar={from.avatar} size={48} /> : null}
          <Icon name="arrow-forward" size={22} tone="tertiary" />
          {to ? <Avatar name={to.name} color={to.color} avatar={to.avatar} size={48} /> : null}
        </View>
        <Text variant="title2" align="center">
          {settlementLabel(settlement, usersById, me.id)}
        </Text>
        <Text variant="largeTitle" tone="success" testID="settlement-amount">
          {formatMoney(settlement.amountMinor, settlement.currency)}
        </Text>
        <Text variant="subhead" tone="secondary">
          {dayLabel(settlement.date)}
        </Text>
        <View style={[styles.row, styles.wrap, { gap: spacing.sm }]}>
          <VisibilityBadge visibility={settlement.visibility} long editable={false} />
          <Text variant="footnote" tone="secondary">
            {settlement.ownerId === me.id
              ? t('expenses.settlement.recordedByYou')
              : t('expenses.settlement.recordedBy', { name: nameOf(usersById, settlement.ownerId) })}
          </Text>
        </View>
      </Card>
      <Text variant="footnote" tone="secondary" align="center">
        {t('expenses.settlement.explain')}
      </Text>
      <Button
        title={t('expenses.settlement.delete')}
        icon="trash-outline"
        variant="danger"
        onPress={() => void remove()}
        fullWidth
        testID="settlement-delete"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  wrap: { flexWrap: 'wrap' },
});
