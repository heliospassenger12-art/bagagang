import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { MemberStats } from '@/domain/expenseStats';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode, Expense, ID, User } from '@/domain/types';
import { t, tn } from '@/i18n';
import { Avatar, Card, Icon, SectionHeader, Text, tonePalette, useTheme } from '@/ui';

import { nameOf } from '../expenseDisplay';
import { balanceKind } from '../expenseModel';
import { AnimatedBar } from './AnimatedBar';
import { ChartLegend } from './ChartLegend';
import { PersonExpensesSheet } from './PersonExpensesSheet';

export interface EveryoneTabProps {
  stats: MemberStats[];
  /** Dépenses COMMUNES seulement : c'est tout ce que la feuille d'une personne peut montrer. */
  groupExpenses: readonly Expense[];
  usersById: Record<ID, User>;
  meId: ID;
  currency: CurrencyCode;
  onOpenExpense: (expense: Expense) => void;
}

/** Onglet « Chacun » : ce que chaque participant a payé, sa part et son solde. */
export function EveryoneTab({ stats, groupExpenses, usersById, meId, currency, onOpenExpense }: EveryoneTabProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const [openId, setOpenId] = useState<ID | null>(null);
  const [lastId, setLastId] = useState<ID | null>(null);
  const money = (minor: number) => formatMoney(minor, currency);
  const max = stats.reduce((highest, row) => Math.max(highest, row.paidMinor, row.shareMinor), 0);
  const displayName = (id: ID) =>
    id === meId ? t('expenses.everyone.you', { name: nameOf(usersById, id) }) : nameOf(usersById, id);
  const chartSummary = t('expenses.everyone.chartA11y', {
    details: stats
      .map((row) =>
        t('expenses.everyone.chartItem', {
          name: displayName(row.userId),
          paid: money(row.paidMinor),
          share: money(row.shareMinor),
        }),
      )
      .join(', '),
  });

  const open = (id: ID) => {
    setLastId(id);
    setOpenId(id);
  };

  return (
    <View style={{ gap: spacing.md }} testID="expenses-everyone">
      <SectionHeader title={t('expenses.everyone.title')} />
      <View style={[styles.legendRow, { gap: spacing.md }]}>
        <ChartLegend
          items={[
            { label: t('expenses.everyone.legendPaid'), color: colors.primary },
            { label: t('expenses.everyone.legendShare'), color: colors.textTertiary },
          ]}
        />
      </View>
      {/* Résumé du graphique pour VoiceOver (les cartes restent touchables une par une). */}
      <Text variant="footnote" tone="tertiary" accessibilityLabel={chartSummary}>
        {t('expenses.everyone.hint')}
      </Text>
      {stats.map((row, index) => {
        const name = displayName(row.userId);
        const user = usersById[row.userId];
        const kind = balanceKind(row.netMinor);
        const palette = tonePalette(theme, kind === 'owed' ? 'success' : kind === 'owes' ? 'accent' : 'neutral');
        const amount = money(Math.abs(row.netMinor));
        const balance =
          kind === 'owed'
            ? t('expenses.everyone.owed', { amount })
            : kind === 'owes'
              ? t('expenses.everyone.owes', { amount })
              : t('expenses.everyone.even');
        const bar = (label: string, value: number, color: string, delay: number) => (
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Text variant="caption" tone="secondary" style={styles.barLabel} numberOfLines={1}>
              {label}
            </Text>
            <View style={styles.flex}>
              <AnimatedBar fraction={max > 0 ? value / max : 0} color={color} height={10} delay={delay} />
            </View>
            <Text variant="footnote" weight="semibold" style={styles.barValue} numberOfLines={1}>
              {money(value)}
            </Text>
          </View>
        );
        return (
          <Card
            key={row.userId}
            onPress={() => open(row.userId)}
            accessibilityLabel={t('expenses.everyone.rowA11y', {
              name,
              paid: money(row.paidMinor),
              share: money(row.shareMinor),
              balance,
            })}
            style={{ gap: spacing.md }}
            testID={`everyone-${nameOf(usersById, row.userId)}`}>
            <View style={[styles.row, { gap: spacing.md }]}>
              <Avatar name={user?.name ?? name} color={user?.color ?? colors.textTertiary} size={40} />
              <View style={[styles.flex, { gap: spacing.xs }]}>
                <Text variant="headline" numberOfLines={1}>
                  {name}
                </Text>
                {/* Pastille puis nombre de dépenses, chacun sur sa ligne : toutes les cartes ont la même forme. */}
                <View style={[styles.pill, { backgroundColor: palette.soft, borderRadius: radius.pill }]}>
                  <Text variant="footnote" weight="semibold" style={{ color: palette.fg }} numberOfLines={1}>
                    {balance}
                  </Text>
                </View>
                <Text variant="footnote" tone="secondary" numberOfLines={1}>
                  {tn('expenses.everyone.paidCount', row.paidCount)}
                </Text>
              </View>
              <Icon name="chevron-forward" size={18} tone="tertiary" />
            </View>
            <View style={{ gap: spacing.sm }}>
              {bar(t('expenses.everyone.legendPaid'), row.paidMinor, colors.primary, index * 70)}
              {bar(t('expenses.everyone.legendShare'), row.shareMinor, colors.textTertiary, index * 70 + 60)}
            </View>
          </Card>
        );
      })}
      <PersonExpensesSheet
        visible={openId !== null}
        onClose={() => setOpenId(null)}
        userId={lastId}
        title={lastId ? t('expenses.everyone.sheetTitle', { name: displayName(lastId) }) : ''}
        stats={stats.find((row) => row.userId === lastId) ?? null}
        groupExpenses={groupExpenses}
        currency={currency}
        onOpenExpense={onOpenExpense}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  legendRow: { flexDirection: 'row' },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3 },
  barLabel: { width: 56 },
  barValue: { minWidth: 76, textAlign: 'right' },
});
