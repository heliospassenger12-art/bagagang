import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { computeBalances, simplifyDebts, type Transfer } from '@/domain/balances';
import { formatMoney } from '@/domain/money';
import type { Expense } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { deleteExpense, recordSettlement } from '@/services/expenses';
import { haptics } from '@/services/haptics';
import {
  Card,
  Divider,
  EmptyState,
  Icon,
  IconButton,
  Screen,
  ScreenHeader,
  SectionHeader,
  Text,
  confirm,
  tonePalette,
  useTheme,
  useToast,
} from '@/ui';

import { BalanceRow } from './BalanceRow';
import { dayLabel, leaveToExpenses, nameOf, SETTLEMENT_ICON, settlementLabel } from './expenseDisplay';
import { balanceBarPercent, groupExpensesByDay } from './expenseModel';
import { TransferCard } from './TransferCard';
import { PaySheet } from '@/features/payments';
import { useTripExpenses } from './useTripExpenses';

/** « Équilibrer les comptes » : soldes de chacun, virements conseillés, remboursements déjà faits. */
export default function BalancesScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <BalancesContent ctx={ctx} />;
}

function BalancesContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const theme = useTheme();
  const { spacing } = theme;
  const toast = useToast();
  const { group } = useTripExpenses(ctx);
  // Virement en cours d'enregistrement (évite un double toucher).
  const [busyKey, setBusyKey] = useState<string | null>(null);
  // Remboursement ouvert dans la feuille PayPal / Wero (seulement ceux que JE dois).
  // La feuille garde le dernier remboursement pendant qu'elle se referme (animation).
  const [paying, setPaying] = useState<Transfer | null>(null);
  const [payOpen, setPayOpen] = useState(false);

  const balances = useMemo(
    () => computeBalances(group, trip.memberIds, trip.baseCurrency),
    [group, trip.memberIds, trip.baseCurrency],
  );
  // Le plus petit nombre de virements qui remet tout le monde à zéro.
  const transfers = useMemo<Transfer[]>(() => {
    try {
      return simplifyDebts(balances);
    } catch {
      return []; // soldes incohérents : on n'invente pas de virement
    }
  }, [balances]);
  const settlements = useMemo(
    () => groupExpensesByDay(group.filter((expense) => expense.kind === 'settlement')).flatMap((day) => day.items),
    [group],
  );
  // Les participants du voyage, plus toute personne partie en laissant un solde non réglé.
  const rowIds = useMemo(
    () => [
      ...trip.memberIds,
      ...Object.keys(balances).filter((id) => !trip.memberIds.includes(id) && balances[id] !== 0),
    ],
    [trip.memberIds, balances],
  );
  const values = rowIds.map((id) => balances[id] ?? 0);
  const successPalette = tonePalette(theme, 'success');

  const leave = () => leaveToExpenses(tripId);

  // « C'est payé » dans la feuille : le geste est explicite, pas de seconde confirmation.
  const recordPaid = async (transfer: Transfer) => {
    const key = `${transfer.from}>${transfer.to}`;
    setBusyKey(key);
    try {
      await recordSettlement(tripId, transfer, me.id);
      haptics.success();
      setPayOpen(false);
      toast.show(t('expenses.balances.recorded'), { tone: 'success' });
    } catch (error) {
      haptics.error();
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusyKey(null);
    }
  };

  const markPaid = async (transfer: Transfer, key: string) => {
    const accepted = await confirm({
      title: t('expenses.balances.confirmTitle'),
      message: t('expenses.balances.confirmMessage', {
        from: nameOf(usersById, transfer.from),
        to: nameOf(usersById, transfer.to),
        amount: formatMoney(transfer.amountMinor, trip.baseCurrency),
      }),
      confirmLabel: t('expenses.balances.confirmLabel'),
    });
    if (!accepted) return;
    setBusyKey(key);
    try {
      await recordSettlement(tripId, transfer, me.id);
      haptics.success();
      toast.show(t('expenses.balances.recorded'), { tone: 'success' });
    } catch (error) {
      haptics.error();
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusyKey(null);
    }
  };

  const removeSettlement = async (settlement: Expense) => {
    const accepted = await confirm({
      title: t('expenses.settlement.deleteTitle'),
      message: t('expenses.settlement.deleteMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!accepted) return;
    try {
      await deleteExpense(settlement.id, me.id);
      toast.show(t('expenses.settlement.deleted'));
    } catch (error) {
      toast.show(errorMessage(error, { 'not-found': t('expenses.errors.notFound') }), { tone: 'danger' });
    }
  };

  const header = (
    <View>
      <SectionHeader title={t('expenses.balances.section')} style={{ marginTop: spacing.sm }} />
      <Card testID="balances-card">
        {rowIds.map((id, index) => (
          <View key={id}>
            {index > 0 ? <Divider /> : null}
            <BalanceRow
              user={usersById[id]}
              name={nameOf(usersById, id)}
              netMinor={balances[id] ?? 0}
              percent={balanceBarPercent(balances[id] ?? 0, values)}
              currency={trip.baseCurrency}
              testID={`balance-${nameOf(usersById, id)}`}
            />
          </View>
        ))}
        <Text variant="footnote" tone="tertiary" style={{ marginTop: spacing.sm }}>
          {t('expenses.balances.sectionHint')}
        </Text>
      </Card>

      <SectionHeader title={t('expenses.balances.transfersTitle')} />
      {transfers.length === 0 ? (
        <Card>
          <EmptyState
            icon="checkmark-done-circle-outline"
            title={t('expenses.balances.settledTitle')}
            message={t('expenses.balances.settledMessage')}
            testID="balances-settled"
          />
        </Card>
      ) : (
        <View style={{ gap: spacing.md }}>
          <Text variant="subhead" tone="secondary" testID="transfers-hint">
            {tn('expenses.balances.transfersHint', transfers.length)}
          </Text>
          {transfers.map((transfer, index) => {
            const key = `${transfer.from}>${transfer.to}`;
            return (
              <TransferCard
                key={key}
                transfer={transfer}
                usersById={usersById}
                currency={trip.baseCurrency}
                onMarkPaid={() => void markPaid(transfer, key)}
                onPay={
                  transfer.from === me.id
                    ? () => {
                        setPaying(transfer);
                        setPayOpen(true);
                      }
                    : undefined
                }
                loading={busyKey === key}
                testID={`transfer-${index}`}
              />
            );
          })}
        </View>
      )}

      <SectionHeader title={t('expenses.balances.historyTitle')} />
    </View>
  );

  return (
    <Screen
      padded={false}
      header={<ScreenHeader title={t('expenses.balances.title')} back={leave} />}
      testID="balances-screen">
      <FlatList
        data={settlements}
        keyExtractor={(settlement) => settlement.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text variant="callout" tone="secondary" testID="settlements-empty">
            {t('expenses.balances.historyEmpty')}
          </Text>
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}
        renderItem={({ item, index }) => {
          const label = settlementLabel(item, usersById, me.id);
          return (
            <Card padding="sm" elevated={false} style={{ marginBottom: spacing.sm }} testID={`settlement-${index}`}>
              <View style={[styles.row, { gap: spacing.md }]}>
                <View style={[styles.bubble, { backgroundColor: successPalette.soft }]}>
                  <Icon name={SETTLEMENT_ICON} size={18} color={successPalette.fg} />
                </View>
                <View style={styles.texts}>
                  <Text variant="callout" numberOfLines={2}>
                    {label}
                  </Text>
                  <Text variant="footnote" tone="secondary">
                    {dayLabel(item.date)}
                  </Text>
                </View>
                <Text variant="callout" weight="semibold" tone="success">
                  {formatMoney(item.amountMinor, item.currency)}
                </Text>
                <IconButton
                  icon="trash-outline"
                  tone="danger"
                  onPress={() => void removeSettlement(item)}
                  accessibilityLabel={t('expenses.balances.deleteSettlement', { label })}
                  testID={`settlement-${index}-delete`}
                />
              </View>
            </Card>
          );
        }}
      />
      {paying && usersById[paying.to] ? (
        <PaySheet
          // `key` : la feuille repart de zéro pour chaque personne à rembourser et à chaque changement d'identité.
          key={`${me.id}-${paying.to}`}
          visible={payOpen}
          onClose={() => setPayOpen(false)}
          tripId={tripId}
          currency={trip.baseCurrency}
          transfer={paying}
          me={me}
          recipient={usersById[paying.to]}
          onPaid={() => void recordPaid(paying)}
          paying={busyKey === `${paying.from}>${paying.to}`}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  bubble: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, minWidth: 0, gap: 2 },
});
