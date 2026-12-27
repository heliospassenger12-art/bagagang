import { StyleSheet, View } from 'react-native';

import type { TripCost } from '@/domain/expenseStats';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode, Expense, ID, User } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Card, CountUp, Icon, SectionHeader, Text, useTheme } from '@/ui';

import { CategoryBubble } from '../CategoryBubble';
import { dayLabel, nameOf } from '../expenseDisplay';
import { CategoryDonut } from './CategoryDonut';
import { DailyBars } from './DailyBars';
import { StatTile } from './StatTile';

export interface TripTabProps {
  cost: TripCost;
  usersById: Record<ID, User>;
  currency: CurrencyCode;
  onOpenExpense: (expense: Expense) => void;
}

/** Onglet « Voyage » : coût total, par personne, par jour, par catégorie, et la plus grosse dépense. */
export function TripTab({ cost, usersById, currency, onOpenExpense }: TripTabProps) {
  const { spacing } = useTheme();
  const money = (minor: number) => formatMoney(minor, currency);
  const biggest = cost.biggest;

  return (
    <View style={{ gap: spacing.lg }} testID="expenses-trip">
      <Card style={{ gap: spacing.md }} testID="trip-total-card">
        <View accessible style={{ gap: spacing.xs }}>
          <Text variant="footnote" tone="secondary">
            {t('expenses.trip.totalTitle')}
          </Text>
          <Text variant="largeTitle" testID="expenses-total">
            <CountUp value={cost.totalMinor}>{(shown) => money(shown)}</CountUp>
          </Text>
          <Text variant="footnote" tone="tertiary">
            {t('expenses.trip.totalHint')}
          </Text>
        </View>
        <View style={[styles.tiles, { gap: spacing.sm }]}>
          <StatTile label={t('expenses.trip.perPerson')} value={money(cost.perPersonMinor)} testID="trip-per-person" />
          {cost.tripDays > 0 ? (
            <StatTile
              label={t('expenses.trip.perDay')}
              value={money(cost.perDayMinor)}
              caption={tn('expenses.trip.perDayHint', cost.tripDays)}
              testID="trip-per-day"
            />
          ) : null}
          <StatTile label={t('expenses.trip.count')} value={String(cost.expenseCount)} testID="trip-count" />
        </View>
      </Card>

      {cost.byCategory.length > 0 ? (
        <View>
          <SectionHeader title={t('expenses.trip.categoriesTitle')} />
          <Card>
            <CategoryDonut categories={cost.byCategory} totalMinor={cost.totalMinor} currency={currency} />
          </Card>
        </View>
      ) : null}

      {cost.byDay.length > 0 ? (
        <View>
          <SectionHeader title={t('expenses.trip.daysTitle')} />
          <Card>
            <DailyBars days={cost.byDay} currency={currency} />
          </Card>
        </View>
      ) : null}

      {biggest ? (
        <View>
          <SectionHeader title={t('expenses.trip.biggestTitle')} />
          <Card
            onPress={() => onOpenExpense(biggest.expense)}
            accessibilityLabel={t('expenses.trip.biggestA11y', {
              title: biggest.expense.title,
              amount: money(biggest.minor),
              name: nameOf(usersById, biggest.expense.paidBy),
            })}
            testID="trip-biggest">
            <View style={[styles.row, { gap: spacing.md }]}>
              <CategoryBubble category={biggest.expense.category} size={48} />
              <View style={styles.flex}>
                <Text variant="headline" numberOfLines={2}>
                  {biggest.expense.title}
                </Text>
                <Text variant="footnote" tone="secondary" numberOfLines={2}>
                  {`${dayLabel(biggest.expense.date)} · ${t('expenses.row.paidBy', { name: nameOf(usersById, biggest.expense.paidBy) })}`}
                </Text>
              </View>
              <Text variant="headline">{money(biggest.minor)}</Text>
              <Icon name="chevron-forward" size={18} tone="tertiary" />
            </View>
          </Card>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  tiles: { flexDirection: 'row', alignItems: 'stretch' },
  flex: { flex: 1, minWidth: 0, gap: 2 },
});
