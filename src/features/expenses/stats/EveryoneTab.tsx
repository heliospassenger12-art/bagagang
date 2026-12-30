import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { MemberStats } from '@/domain/expenseStats';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode, Expense, ID } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { giveGuestExpenses } from '@/services/expenses';
import { haptics } from '@/services/haptics';
import { ActionSheet, Avatar, Card, Icon, SectionHeader, Text, confirm, tonePalette, useTheme, useToast } from '@/ui';

import { nameOf } from '../expenseDisplay';
import { balanceKind } from '../expenseModel';
import type { ExpenseContext } from '../useExpenseContext';
import { AnimatedBar } from './AnimatedBar';
import { ChartLegend } from './ChartLegend';
import { PersonExpensesSheet } from './PersonExpensesSheet';

export interface EveryoneTabProps {
  ctx: ExpenseContext;
  stats: MemberStats[];
  /** Dépenses COMMUNES seulement : c'est tout ce que la feuille d'une personne peut montrer. */
  groupExpenses: readonly Expense[];
  currency: CurrencyCode;
  onOpenExpense: (expense: Expense) => void;
}

/** Onglet « Chacun » : ce que chaque personne a payé, sa part, ses remboursements et son solde. */
export function EveryoneTab({ ctx, stats, groupExpenses, currency, onOpenExpense }: EveryoneTabProps) {
  const { tripId, me, members, usersById, guestIds } = ctx;
  const meId = me.id;
  const theme = useTheme();
  const toast = useToast();
  const { colors, spacing, radius } = theme;
  const [openId, setOpenId] = useState<ID | null>(null);
  const [lastId, setLastId] = useState<ID | null>(null);
  // Un ami sans l'app qui a rejoint le voyage : on choisit qui il est parmi les participants.
  const [joining, setJoining] = useState(false);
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

  const giveTo = async (guestId: ID, memberId: ID) => {
    const names = { name: nameOf(usersById, guestId), member: nameOf(usersById, memberId) };
    const accepted = await confirm({
      title: t('expenses.everyone.joinedConfirm', names),
      message: t('expenses.everyone.joinedMessage', names),
      confirmLabel: t('expenses.everyone.joinedLabel'),
    });
    if (!accepted) return;
    try {
      giveGuestExpenses(tripId, guestId, memberId, meId);
      haptics.success();
      toast.show(t('expenses.everyone.joinedDone', names), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };

  /** Remboursements déjà faits : sans eux, « payé − part » ne tombe pas sur le solde. */
  const settled = (row: MemberStats): string =>
    [
      row.settlementsPaidMinor > 0 ? t('expenses.everyone.repaid', { amount: money(row.settlementsPaidMinor) }) : null,
      row.settlementsReceivedMinor > 0 ? t('expenses.everyone.received', { amount: money(row.settlementsReceivedMinor) }) : null,
    ]
      .filter(Boolean)
      .join(' · ');

  const lastStats = stats.find((row) => row.userId === lastId);
  const paidAndShare = (row: MemberStats) =>
    t('expenses.everyone.sheetSummary', { paid: money(row.paidMinor), share: money(row.shareMinor) });

  return (
    <View style={{ gap: spacing.md }} testID="expenses-everyone">
      <SectionHeader title={t('expenses.everyone.title')} style={{ marginTop: 0, marginBottom: 0 }} />
      {/* Résumé du graphique pour VoiceOver (les cartes restent touchables une par une). */}
      <View accessible accessibilityLabel={chartSummary} style={[styles.legendRow, { gap: spacing.md }]}>
        <ChartLegend
          items={[
            { label: t('expenses.everyone.legendPaid'), color: colors.primary },
            { label: t('expenses.everyone.legendShare'), color: colors.textTertiary },
          ]}
        />
      </View>
      {stats.map((row, index) => {
        const name = displayName(row.userId);
        const user = usersById[row.userId];
        const kind = balanceKind(row.netMinor);
        const palette = tonePalette(theme, kind === 'owed' ? 'success' : kind === 'owes' ? 'accent' : 'neutral');
        const amount = money(Math.abs(row.netMinor));
        const repaid = settled(row);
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
              balance: repaid ? `${repaid}. ${balance}` : balance,
            })}
            style={{ gap: spacing.md }}
            testID={`everyone-${nameOf(usersById, row.userId)}`}>
            <View style={[styles.row, { gap: spacing.md }]}>
              <Avatar name={user?.name ?? name} color={user?.color ?? colors.textTertiary} avatar={user?.avatar} size={40} />
              <View style={[styles.flex, { gap: spacing.xs }]}>
                <Text variant="headline" numberOfLines={1}>
                  {name}
                </Text>
                {guestIds.has(row.userId) ? (
                  <Text variant="caption" tone="secondary">
                    {t('expenses.everyone.noApp')}
                  </Text>
                ) : null}
                <View style={[styles.pill, { backgroundColor: palette.soft, borderRadius: radius.pill }]}>
                  <Text variant="footnote" weight="semibold" style={{ color: palette.fg }} numberOfLines={1}>
                    {balance}
                  </Text>
                </View>
              </View>
              <Icon name="chevron-forward" size={18} tone="tertiary" />
            </View>
            <View style={{ gap: spacing.sm }}>
              {bar(t('expenses.everyone.legendPaid'), row.paidMinor, colors.primary, index * 70)}
              {bar(t('expenses.everyone.legendShare'), row.shareMinor, colors.textTertiary, index * 70 + 60)}
            </View>
            {repaid ? (
              <Text variant="footnote" tone="secondary" testID={`everyone-${nameOf(usersById, row.userId)}-repaid`}>
                {repaid}
              </Text>
            ) : null}
          </Card>
        );
      })}
      <PersonExpensesSheet
        visible={openId !== null}
        onClose={() => setOpenId(null)}
        userId={lastId}
        title={lastId ? t('expenses.everyone.sheetTitle', { name: displayName(lastId) }) : ''}
        summary={lastStats ? [paidAndShare(lastStats), settled(lastStats)].filter(Boolean).join('\n') : ''}
        groupExpenses={groupExpenses}
        currency={currency}
        onOpenExpense={onOpenExpense}
        guestName={lastId && guestIds.has(lastId) ? nameOf(usersById, lastId) : null}
        onJoined={() => setJoining(true)}
      />
      <ActionSheet
        visible={joining}
        onClose={() => setJoining(false)}
        title={lastId ? t('expenses.everyone.joinedTitle', { name: nameOf(usersById, lastId) }) : ''}
        actions={members.map((member) => ({
          key: member.id,
          label: displayName(member.id),
          icon: 'person-outline' as const,
          onPress: () => {
            if (lastId) void giveTo(lastId, member.id);
          },
        }))}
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
