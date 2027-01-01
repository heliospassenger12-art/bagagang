import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { memberStats, myCost, myPosition, tripCost } from '@/domain/expenseStats';
import type { Expense, ExpenseCategory, ISODate } from '@/domain/types';
import { TeamEstimateCard } from '@/features/discover/TeamEstimateCard';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { Fab, FAB_CLEARANCE, Screen, ScreenHeader, SectionHeader, SubTabs, Text, useFabAside, useTheme } from '@/ui';

import { dayLabel } from './expenseDisplay';
import { ExpenseRow } from './ExpenseRow';
import { ExpensesEmpty } from './ExpensesEmpty';
import { groupExpensesByDay } from './expenseModel';
import { MissingPeople } from './MissingPeople';
import { EveryoneTab } from './stats/EveryoneTab';
import { MyTab } from './stats/MyTab';
import { TripTab } from './stats/TripTab';
import { useExpenseContext, type ExpenseContext } from './useExpenseContext';
import { useTripExpenses } from './useTripExpenses';

type Tab = 'me' | 'everyone' | 'trip';

/** La liste mélange des titres et des dépenses : une seule liste défilante, rapide même si elle est longue. */
type Row =
  | { key: string; type: 'title'; title: string; addPrivate: boolean }
  | { key: string; type: 'day'; day: ISODate }
  | { key: string; type: 'expense'; expense: Expense };

/**
 * Onglet « Dépenses », en trois vues :
 * - « Moi » : mon solde et à qui le régler, puis toutes les dépenses que je vois (les miennes, perso, avec un cadenas) ;
 * - « Chacun » : ce que chaque participant a payé et sa part ;
 * - « Voyage » : le coût du voyage (catégories, jours, plus grosse dépense) et la liste des dépenses communes.
 * Seules les dépenses COMMUNES entrent dans un chiffre vu par les autres.
 */
export default function ExpensesScreen() {
  const ctx = useExpenseContext();
  if (!ctx) return <TripUnavailable edges={['top']} />;
  // Changer d'identité remet l'écran à zéro (feuille ouverte, onglet choisi).
  return <ExpensesContent key={ctx.me.id} ctx={ctx} />;
}

function ExpensesContent({ ctx }: { ctx: ExpenseContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  // « Les comptes sont à solder » (après le voyage) ouvre tout de suite « Chacun » ; l'onglet garde ensuite le choix de la personne.
  const asked = useLocalSearchParams<{ tab?: string }>().tab === 'everyone';
  const [tab, setTab] = useState<Tab>(asked ? 'everyone' : 'me');
  const [answered, setAnswered] = useState(asked);
  if (asked !== answered) {
    setAnswered(asked);
    if (asked) setTab('everyone');
  }
  useEffect(() => {
    if (asked) router.setParams({ tab: undefined });
  }, [asked]);
  const { visible, group } = useTripExpenses(ctx);
  const fab = useFabAside();
  const currency = trip.baseCurrency;

  const position = useMemo(() => myPosition(group, me.id, trip.memberIds, currency), [group, me.id, trip.memberIds, currency]);
  // `visible` contient mes dépenses perso (jamais celles des autres : filtre `canView`) ; `myCost` ne garde que les miennes.
  const cost = useMemo(() => myCost(visible, me.id, currency), [visible, me.id, currency]);
  const stats = useMemo(() => memberStats(group, trip.memberIds, currency), [group, trip.memberIds, currency]);
  const tripSummary = useMemo(
    () => tripCost(group, { memberIds: trip.memberIds, startDate: trip.startDate, endDate: trip.endDate, oneWay: trip.oneWay }, currency),
    [group, trip.memberIds, trip.startDate, trip.endDate, trip.oneWay, currency],
  );

  const rows = useMemo<Row[]>(() => {
    if (tab === 'everyone') return [];
    // « Moi » : tout ce que je vois, dépenses communes et les miennes (cadenas) ; « Voyage » : les communes.
    const source = tab === 'me' ? visible : group;
    const title: Row = {
      key: `title-${tab}`,
      type: 'title',
      title: tab === 'me' ? t('expenses.me.listTitle') : t('expenses.trip.listTitle'),
      addPrivate: tab === 'me',
    };
    return [
      title,
      ...groupExpensesByDay(source).flatMap((section) => [
        { key: `day-${section.day}`, type: 'day' as const, day: section.day },
        ...section.items.map((expense) => ({ key: expense.id, type: 'expense' as const, expense })),
      ]),
    ];
  }, [tab, group, visible]);

  const addExpense = (category?: ExpenseCategory) =>
    router.push(`/trip/${tripId}/expense/new${category ? `?category=${category}` : ''}`);
  const addPrivate = () => router.push(`/trip/${tripId}/expense/new?private=1`);
  const openExpense = (expense: Expense) => router.push(`/trip/${tripId}/expense/${expense.id}`);
  const isEmpty = visible.length === 0;

  const header = (
    <View style={{ gap: spacing.lg, paddingBottom: spacing.sm }}>
      <SubTabs
        options={[
          { value: 'me', label: t('expenses.tabs.me'), icon: 'person-outline', tone: 'primary' },
          { value: 'everyone', label: t('expenses.tabs.everyone'), icon: 'people-outline', tone: 'accent' },
          { value: 'trip', label: t('expenses.tabs.trip'), icon: 'pie-chart-outline', tone: 'warning' },
        ]}
        value={tab}
        onChange={(next) => {
          setTab(next);
          fab.show();
        }}
        accessibilityLabel={t('expenses.tabs.label')}
        testID="expenses-tabs"
      />
      {/* Des dépenses, mais pas tout le monde : les parts seraient fausses. */}
      {isEmpty || tab === 'trip' ? null : <MissingPeople ctx={ctx} />}
      {isEmpty ? (
        <ExpensesEmpty onAdd={addExpense} />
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
          ctx={ctx}
          stats={stats}
          groupExpenses={group}
          currency={currency}
          onOpenExpense={openExpense}
        />
      ) : (
        <TripTab cost={tripSummary} usersById={usersById} currency={currency} onOpenExpense={openExpense} />
      )}
      {tab === 'trip' ? <TeamEstimateCard ctx={ctx} /> : null}
    </View>
  );

  return (
    <Screen
      edges={['top']}
      padded={false}
      header={<ScreenHeader look="money" sticker="cones" title={t('expenses.title')} right={<CurrentUserChip />} />}
      // Page vide : son bouton au centre suffit.
      floating={isEmpty ? null : (
        <Fab
          icon="add"
          label={t('expenses.addShort')}
          accessibilityLabel={t('expenses.add')}
          onPress={() => addExpense()}
          aside={fab.aside}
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
        onScroll={fab.onScroll}
        scrollEventThrottle={32}
        // Marge du bas : la dernière ligne ne doit pas rester cachée sous le bouton « Ajouter ».
        contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, paddingTop: spacing.xs, paddingBottom: FAB_CLEARANCE }]}
        renderItem={({ item }) => {
          if (item.type === 'title') {
            return (
              <SectionHeader
                title={item.title}
                actionLabel={item.addPrivate ? t('expenses.me.addPrivate') : undefined}
                onAction={item.addPrivate ? addPrivate : undefined}
              />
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
});
