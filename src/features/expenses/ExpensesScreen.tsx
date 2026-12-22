import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { memberStats, myCost, myPosition, tripCost } from '@/domain/expenseStats';
import type { Expense, ISODate } from '@/domain/types';
import { TeamEstimateCard } from '@/features/discover/TeamEstimateCard';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { Button, Card, EmptyState, Fab, FAB_CLEARANCE, Icon, Screen, ScreenHeader, SectionHeader, SegmentedControl, Text, useTheme } from '@/ui';

import { dayLabel } from './expenseDisplay';
import { ExpenseRow } from './ExpenseRow';
import { groupExpensesByDay } from './expenseModel';
import { EveryoneTab } from './stats/EveryoneTab';
import { MyTab } from './stats/MyTab';
import { TripTab } from './stats/TripTab';
import { useTripExpenses } from './useTripExpenses';

type Tab = 'me' | 'everyone' | 'trip';

/** La liste mélange des titres et des dépenses : une seule liste défilante, rapide même si elle est longue. */
type Row =
  | { key: string; type: 'title'; title: string; privateList: boolean }
  | { key: string; type: 'day'; day: ISODate }
  | { key: string; type: 'expense'; expense: Expense };

/**
 * Onglet « Dépenses », en trois vues :
 * - « Moi » : mon solde, mes comptes avec chacun, ce que le voyage me coûte (+ mes dépenses perso, pour moi seul) ;
 * - « Chacun » : ce que chaque participant a payé et sa part ;
 * - « Voyage » : le coût du voyage (catégories, jours, plus grosse dépense) et la liste des dépenses communes.
 * Seules les dépenses COMMUNES entrent dans un chiffre vu par les autres.
 */
export default function ExpensesScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable edges={['top']} />;
  // Changer d'identité remet l'écran à zéro (feuille ouverte, onglet choisi).
  return <ExpensesContent key={ctx.me.id} ctx={ctx} />;
}

function ExpensesContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  const [tab, setTab] = useState<Tab>('me');
  const { visible, group, mine } = useTripExpenses(ctx);
  const currency = trip.baseCurrency;

  const position = useMemo(() => myPosition(group, me.id, trip.memberIds, currency), [group, me.id, trip.memberIds, currency]);
  // `visible` contient mes dépenses perso (jamais celles des autres : filtre `canView`) ; `myCost` ne garde que les miennes.
  const cost = useMemo(() => myCost(visible, me.id, currency), [visible, me.id, currency]);
  const stats = useMemo(() => memberStats(group, trip.memberIds, currency), [group, trip.memberIds, currency]);
  const tripSummary = useMemo(
    () => tripCost(group, { memberIds: trip.memberIds, startDate: trip.startDate, endDate: trip.endDate }, currency),
    [group, trip.memberIds, trip.startDate, trip.endDate, currency],
  );

  const rows = useMemo<Row[]>(() => {
    if (tab === 'everyone') return [];
    const source = tab === 'me' ? mine : group;
    const title: Row = {
      key: `title-${tab}`,
      type: 'title',
      title: tab === 'me' ? t('expenses.me.privateListTitle') : t('expenses.trip.listTitle'),
      privateList: tab === 'me',
    };
    return [
      title,
      ...groupExpensesByDay(source).flatMap((section) => [
        { key: `day-${section.day}`, type: 'day' as const, day: section.day },
        ...section.items.map((expense) => ({ key: expense.id, type: 'expense' as const, expense })),
      ]),
    ];
  }, [tab, group, mine]);

  const addExpense = () => router.push(`/trip/${tripId}/expense/new`);
  const addPrivate = () => router.push(`/trip/${tripId}/expense/new?private=1`);
  const openExpense = (expense: Expense) => router.push(`/trip/${tripId}/expense/${expense.id}`);
  const isEmpty = visible.length === 0;

  const header = (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.sm }}>
      <SegmentedControl
        options={[
          { value: 'me', label: t('expenses.tabs.me'), icon: 'person-outline' },
          { value: 'everyone', label: t('expenses.tabs.everyone'), icon: 'people-outline' },
          { value: 'trip', label: t('expenses.tabs.trip'), icon: 'pie-chart-outline' },
        ]}
        value={tab}
        onChange={setTab}
        accessibilityLabel={t('expenses.tabs.label')}
        testID="expenses-tabs"
      />
      {tab === 'trip' ? <TeamEstimateCard ctx={ctx} /> : null}
      {isEmpty ? (
        <EmptyState
          icon="wallet-outline"
          title={t('expenses.empty.groupTitle')}
          message={t('expenses.empty.groupMessage')}
          actionLabel={t('expenses.add')}
          onAction={addExpense}
          testID="expenses-empty"
        />
      ) : tab === 'me' ? (
        <MyTab
          position={position}
          cost={cost}
          usersById={usersById}
          meId={me.id}
          currency={currency}
          onSettle={() => router.push(`/trip/${tripId}/balances`)}
        />
      ) : tab === 'everyone' ? (
        <EveryoneTab
          stats={stats}
          groupExpenses={group}
          usersById={usersById}
          meId={me.id}
          currency={currency}
          onOpenExpense={openExpense}
        />
      ) : (
        <TripTab cost={tripSummary} usersById={usersById} currency={currency} onOpenExpense={openExpense} />
      )}
    </View>
  );

  return (
    <Screen
      edges={['top']}
      padded={false}
      header={<ScreenHeader title={t('expenses.title')} right={<CurrentUserChip />} />}
      // Page vide : son bouton au centre suffit.
      floating={isEmpty ? null : (
        <Fab
          icon="add"
          label={t('expenses.add')}
          accessibilityLabel={t('expenses.add')}
          onPress={addExpense}
          safeArea={false}
          testID="expenses-add"
        />
      )}
      testID="expenses-screen">
      <FlatList
        data={isEmpty ? [] : rows}
        keyExtractor={(row) => row.key}
        ListHeaderComponent={header}
        showsVerticalScrollIndicator={false}
        // Marge du bas : la dernière ligne ne doit pas rester cachée sous le bouton « Ajouter ».
        contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: FAB_CLEARANCE }]}
        renderItem={({ item }) => {
          if (item.type === 'title') {
            return (
              <View>
                <SectionHeader title={item.title} />
                {item.privateList ? (
                  <Card elevated={false} style={{ gap: spacing.md }} testID="me-private">
                    <View style={[styles.row, { gap: spacing.sm }]}>
                      <Icon name="lock-closed" size={16} tone="tertiary" />
                      <Text variant="footnote" tone="secondary" style={styles.flex}>
                        {mine.length === 0 ? t('expenses.empty.budgetMessage') : t('expenses.budget.hint')}
                      </Text>
                    </View>
                    <Button
                      title={t('expenses.me.addPrivate')}
                      icon="add"
                      variant="tonal"
                      size="sm"
                      onPress={addPrivate}
                      testID="expenses-add-private"
                    />
                  </Card>
                ) : null}
              </View>
            );
          }
          if (item.type === 'day') {
            return (
              <Text
                variant="footnote"
                weight="semibold"
                tone="secondary"
                accessibilityRole="header"
                style={{ marginTop: spacing.md, marginBottom: spacing.sm }}>
                {dayLabel(item.day)}
              </Text>
            );
          }
          return (
            <View style={{ marginBottom: spacing.sm }}>
              <ExpenseRow
                expense={item.expense}
                baseCurrency={currency}
                usersById={usersById}
                meId={me.id}
                onPress={() => openExpense(item.expense)}
              />
            </View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
});
