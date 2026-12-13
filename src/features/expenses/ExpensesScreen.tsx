import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useTripContext, type TripContext } from '@/data/hooks';
import { personalBudget, summarize } from '@/domain/balances';
import type { Expense, ISODate } from '@/domain/types';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { EmptyState, Fab, Screen, ScreenHeader, SegmentedControl, Text, useTheme } from '@/ui';

import { BudgetCard } from './BudgetCard';
import { dayLabel } from './expenseDisplay';
import { ExpenseRow } from './ExpenseRow';
import { groupExpensesByDay } from './expenseModel';
import { ExpensesSummaryCard } from './ExpensesSummaryCard';
import { useTripExpenses } from './useTripExpenses';

type Tab = 'group' | 'budget';

/** La liste mélange des titres de jour et des dépenses : une seule liste défilante, rapide même si elle est longue. */
type Row = { key: string; type: 'day'; day: ISODate } | { key: string; type: 'expense'; expense: Expense };

/** Onglet « Dépenses » : comptes du groupe et budget personnel. */
export default function ExpensesScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable edges={['top']} />;
  return <ExpensesContent ctx={ctx} />;
}

function ExpensesContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  const [tab, setTab] = useState<Tab>('group');
  const { visible, group, mine } = useTripExpenses(ctx);

  const summary = useMemo(
    () => summarize(group, trip.memberIds, trip.baseCurrency),
    [group, trip.memberIds, trip.baseCurrency],
  );
  const budget = useMemo(
    () => personalBudget(visible, me.id, trip.baseCurrency),
    [visible, me.id, trip.baseCurrency],
  );
  const rows = useMemo<Row[]>(
    () =>
      groupExpensesByDay(tab === 'group' ? group : mine).flatMap((section) => [
        { key: `day-${section.day}`, type: 'day' as const, day: section.day },
        ...section.items.map((expense) => ({ key: expense.id, type: 'expense' as const, expense })),
      ]),
    [tab, group, mine],
  );

  // Depuis « Mon budget », le formulaire s'ouvre directement en dépense perso.
  const addExpense = () => router.push(`/trip/${tripId}/expense/new${tab === 'budget' ? '?private=1' : ''}`);

  const header = (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.sm }}>
      <ExpensesSummaryCard
        totalMinor={summary.totalGroupMinor}
        netMinor={summary.perUser[me.id]?.netMinor ?? 0}
        currency={trip.baseCurrency}
        onSettle={() => router.push(`/trip/${tripId}/balances`)}
      />
      <SegmentedControl
        options={[
          { value: 'group', label: t('expenses.tabs.group'), icon: 'people-outline' },
          { value: 'budget', label: t('expenses.tabs.budget'), icon: 'lock-closed-outline' },
        ]}
        value={tab}
        onChange={setTab}
        accessibilityLabel={t('expenses.tabs.label')}
        testID="expenses-tabs"
      />
      {tab === 'budget' ? <BudgetCard budget={budget} currency={trip.baseCurrency} /> : null}
    </View>
  );

  const empty =
    tab === 'group' ? (
      <EmptyState
        icon="wallet-outline"
        title={t('expenses.empty.groupTitle')}
        message={t('expenses.empty.groupMessage')}
        actionLabel={t('expenses.add')}
        onAction={addExpense}
        testID="expenses-empty"
      />
    ) : (
      <EmptyState
        icon="lock-closed-outline"
        title={t('expenses.empty.budgetTitle')}
        message={t('expenses.empty.budgetMessage')}
        actionLabel={t('expenses.add')}
        onAction={addExpense}
        testID="budget-empty"
      />
    );

  return (
    <Screen
      edges={['top']}
      padded={false}
      header={<ScreenHeader title={t('expenses.title')} right={<CurrentUserChip />} />}
      floating={
        <Fab
          icon="add"
          label={t('expenses.add')}
          accessibilityLabel={t('expenses.add')}
          onPress={addExpense}
          safeArea={false}
          testID="expenses-add"
        />
      }
      testID="expenses-screen">
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        showsVerticalScrollIndicator={false}
        // Marge du bas : la dernière ligne ne doit pas rester cachée sous le bouton « Ajouter ».
        contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, paddingTop: spacing.xs }]}
        renderItem={({ item }) =>
          item.type === 'day' ? (
            <Text
              variant="footnote"
              weight="semibold"
              tone="secondary"
              accessibilityRole="header"
              style={{ marginTop: spacing.md, marginBottom: spacing.sm }}>
              {dayLabel(item.day)}
            </Text>
          ) : (
            <View style={{ marginBottom: spacing.sm }}>
              <ExpenseRow
                expense={item.expense}
                baseCurrency={trip.baseCurrency}
                usersById={usersById}
                meId={me.id}
                onPress={() => router.push(`/trip/${tripId}/expense/${item.expense.id}`)}
              />
            </View>
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 104, flexGrow: 1 },
});
