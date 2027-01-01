import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { computeBalances, mineFirst, simplifyDebts, type Transfer } from '@/domain/balances';
import { formatMoney } from '@/domain/money';
import type { Expense } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { undoable } from '@/features/common/undoToast';
import { TripUnavailable } from '@/features/trip';
import { t, tn } from '@/i18n';
import { recordSettlement } from '@/services/expenses';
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
  tonePalette,
  useTheme,
  useToast,
} from '@/ui';

import { BalanceRow } from './BalanceRow';
import { dayLabel, leaveToExpenses, nameOf, SETTLEMENT_ICON, settlementLabel } from './expenseDisplay';
import { balanceBarPercent, groupExpensesByDay } from './expenseModel';
import { removeExpense } from './removeExpense';
import { SettleSheet } from './SettleSheet';
import { TransferCard } from './TransferCard';
import { PaySheet } from '@/features/payments';
import { useExpenseContext, type ExpenseContext } from './useExpenseContext';
import { useTripExpenses } from './useTripExpenses';

const keyOf = (transfer: Transfer) => `${transfer.from}>${transfer.to}`;

/** « Équilibrer les comptes » : soldes de chacun, virements conseillés (les miens d'abord), remboursements déjà faits. */
export default function BalancesScreen() {
  const ctx = useExpenseContext();
  if (!ctx) return <TripUnavailable />;
  return <BalancesContent ctx={ctx} />;
}

function BalancesContent({ ctx }: { ctx: ExpenseContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const theme = useTheme();
  const { spacing } = theme;
  const toast = useToast();
  const { group } = useTripExpenses(ctx);
  // Virement en cours d'enregistrement (évite un double toucher).
  const [busyKey, setBusyKey] = useState<string | null>(null);
  // Remboursement ouvert dans une feuille : PayPal / Wero pour ceux que JE dois, sinon « C'est remboursé ? ».
  // La feuille garde le dernier remboursement pendant qu'elle se referme (animation).
  const [current, setCurrent] = useState<Transfer | null>(null);
  const [openSheet, setOpenSheet] = useState(false);
  const open = (transfer: Transfer) => {
    setCurrent(transfer);
    setOpenSheet(true);
  };

  const balances = useMemo(
    () => computeBalances(group, trip.memberIds, trip.baseCurrency),
    [group, trip.memberIds, trip.baseCurrency],
  );
  // Le plus petit nombre de virements qui remet tout le monde à zéro : les miens d'abord, ceux des autres ensuite.
  const transfers = useMemo<Transfer[]>(() => {
    try {
      return mineFirst(simplifyDebts(balances), me.id);
    } catch {
      return []; // soldes incohérents : on n'invente pas de virement
    }
  }, [balances, me.id]);
  const mineCount = transfers.filter((transfer) => transfer.from === me.id || transfer.to === me.id).length;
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

  // Le bouton de la feuille est explicite : pas de seconde confirmation. Le montant peut être partiel.
  const record = async (transfer: Transfer) => {
    setBusyKey(keyOf(transfer));
    try {
      await recordSettlement(tripId, transfer, me.id);
      haptics.success();
      setOpenSheet(false);
      toast.show(t('expenses.balances.recorded'), { tone: 'success' });
    } catch (error) {
      haptics.error();
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusyKey(null);
    }
  };

  // Rembourser avec PayPal ou Wero : seulement ce que JE dois, à quelqu'un qui a l'app.
  const canPay = (transfer: Transfer) => transfer.from === me.id && trip.memberIds.includes(transfer.to) && !!usersById[transfer.to];

  const removeSettlement = async (settlement: Expense) => {
    try {
      const { removed, undo } = await removeExpense(settlement, ctx);
      if (removed) toast.show(t('expenses.settlement.deleted'), undoable(undo));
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
          {transfers.map((transfer, index) => (
            <View key={keyOf(transfer)} style={{ gap: spacing.md }}>
              {mineCount > 0 && index === mineCount ? (
                <Text variant="subhead" weight="semibold" tone="secondary" accessibilityRole="header" testID="transfers-others">
                  {t('expenses.balances.othersTitle')}
                </Text>
              ) : null}
              <TransferCard
                transfer={transfer}
                usersById={usersById}
                currency={trip.baseCurrency}
                onMarkPaid={() => open(transfer)}
                onPay={canPay(transfer) ? () => open(transfer) : undefined}
                loading={busyKey === keyOf(transfer)}
                testID={`transfer-${index}`}
              />
            </View>
          ))}
        </View>
      )}

      <SectionHeader title={t('expenses.balances.historyTitle')} />
    </View>
  );

  return (
    <Screen
      padded={false}
      header={<ScreenHeader look="money" sticker="crew" title={t('expenses.balances.title')} back={leave} />}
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
                  <Text variant="callout" numberOfLines={4}>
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
      {/* `key` : une feuille repart de zéro (montant compris) pour chaque remboursement et chaque identité. */}
      {current && canPay(current) ? (
        <PaySheet
          key={`${me.id}-${keyOf(current)}-${current.amountMinor}`}
          visible={openSheet}
          onClose={() => setOpenSheet(false)}
          tripId={tripId}
          currency={trip.baseCurrency}
          transfer={current}
          me={me}
          recipient={usersById[current.to]}
          onPaid={(amountMinor) => void record({ ...current, amountMinor })}
          paying={busyKey === keyOf(current)}
        />
      ) : current ? (
        <SettleSheet
          key={`${me.id}-${keyOf(current)}-${current.amountMinor}`}
          visible={openSheet}
          onClose={() => setOpenSheet(false)}
          transfer={current}
          usersById={usersById}
          currency={trip.baseCurrency}
          onSave={(amountMinor) => void record({ ...current, amountMinor })}
          saving={busyKey === keyOf(current)}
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
