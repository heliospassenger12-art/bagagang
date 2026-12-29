import { StyleSheet, View } from 'react-native';

import type { MyPosition } from '@/domain/expenseStats';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode, ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { Avatar, Button, Card, CountUp, Icon, MoreOptions, Text, tonePalette, useTheme, type IconName, type Tone } from '@/ui';

import { nameOf } from '../expenseDisplay';
import { balanceKind } from '../expenseModel';
import { AnimatedBar } from './AnimatedBar';
import { balanceColor } from './chartColors';
import { ChartLegend } from './ChartLegend';
import { DivergingBarRow } from './DivergingBarRow';
import { StatTile } from './StatTile';

export interface MyTabProps {
  position: MyPosition;
  cost: { shareMinor: number; privateMinor: number; privateCount: number; totalMinor: number };
  usersById: Record<ID, User>;
  meId: ID;
  currency: CurrencyCode;
  onSettle: () => void;
}

const HERO: Record<'owed' | 'owes' | 'even', { tone: Tone; icon: IconName }> = {
  owed: { tone: 'success', icon: 'arrow-down-circle' },
  owes: { tone: 'accent', icon: 'arrow-up-circle' },
  even: { tone: 'neutral', icon: 'checkmark-circle' },
};

/** Onglet « Moi » : mon solde et les virements à faire en une carte, trois chiffres, puis le calcul détaillé rangé dessous. */
export function MyTab({ position, cost, usersById, meId, currency, onSettle }: MyTabProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  const money = (minor: number) => formatMoney(minor, currency);
  const kind = balanceKind(position.netMinor);
  const palette = tonePalette(theme, HERO[kind].tone);
  const amount = money(Math.abs(position.netMinor));
  const phrase =
    kind === 'owed'
      ? t('expenses.summary.owed', { amount })
      : kind === 'owes'
        ? t('expenses.summary.owes', { amount })
        : t('expenses.summary.even');
  const hint = kind === 'owed' ? t('expenses.me.owedHint') : kind === 'owes' ? t('expenses.me.owesHint') : t('expenses.me.evenHint');
  const hasSettlements = position.settlementsPaidMinor > 0 || position.settlementsReceivedMinor > 0;

  const rows = position.withEach.map((row) => {
    const name = nameOf(usersById, row.userId);
    const value = money(Math.abs(row.netMinor));
    const label =
      row.netMinor > 0
        ? t('expenses.me.rowOwed', { name, amount: value })
        : row.netMinor < 0
          ? t('expenses.me.rowOwes', { name, amount: value })
          : t('expenses.me.rowEven', { name });
    return { ...row, name, label };
  });
  const maxMinor = rows.reduce((max, row) => Math.max(max, Math.abs(row.netMinor)), 0);
  const chartSummary = t('expenses.me.chartA11y', { details: rows.map((row) => row.label).join(', ') });

  const costTotal = Math.max(1, cost.totalMinor);
  const costLine = (color: string, label: string, value: string, testID: string) => (
    <View style={[styles.row, { gap: spacing.sm }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text variant="subhead" tone="secondary" style={styles.flex}>
        {label}
      </Text>
      <Text variant="subhead" weight="semibold" testID={testID}>
        {value}
      </Text>
    </View>
  );

  return (
    <View style={{ gap: spacing.lg }} testID="expenses-me">
      {/* Où j'en suis, et avec qui : la réponse à « qui doit quoi ? » tient dans cette carte. */}
      <View style={[styles.hero, { backgroundColor: palette.soft, borderRadius: radius.xl, padding: spacing.xl, gap: spacing.lg }]} testID="me-balance-card">
        <View accessible accessibilityLabel={`${phrase}. ${hint}`} style={[styles.row, { gap: spacing.md }]}>
          <View style={[styles.flex, { gap: 2 }]}>
            <Text variant="callout" weight="semibold" testID="expenses-my-balance">
              {kind === 'owed' ? t('expenses.me.heroOwed') : kind === 'owes' ? t('expenses.me.heroOwes') : t('expenses.me.settledTitle')}
            </Text>
            <Text variant="largeTitle" style={{ color: kind === 'even' ? colors.text : palette.fg }} numberOfLines={1} adjustsFontSizeToFit testID="me-net">
              <CountUp value={Math.abs(position.netMinor)}>{(shown) => money(shown)}</CountUp>
            </Text>
          </View>
          <View style={[styles.heroIcon, { backgroundColor: colors.surface }]}>
            <Icon name={HERO[kind].icon} size={30} color={palette.fg} />
          </View>
        </View>

        {position.transfers.length > 0 ? (
          <View style={{ gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.md }} testID="me-transfers">
            {position.transfers.map((transfer, index) => {
              const toMe = transfer.to === meId;
              const otherId = toMe ? transfer.from : transfer.to;
              const other = usersById[otherId];
              const name = nameOf(usersById, otherId);
              const label = toMe ? t('expenses.me.transferToYou', { name }) : t('expenses.me.transferFromYou', { name });
              const value = money(transfer.amountMinor);
              return (
                <View
                  key={`${transfer.from}>${transfer.to}`}
                  accessible
                  accessibilityLabel={`${label}, ${value}`}
                  style={[styles.row, { gap: spacing.md }]}
                  testID={`me-transfer-${index}`}>
                  <Avatar name={other?.name ?? name} color={other?.color ?? colors.textTertiary} avatar={other?.avatar} size={36} />
                  <Text variant="callout" numberOfLines={2} style={styles.flex}>
                    {label}
                  </Text>
                  <Text variant="headline">{value}</Text>
                </View>
              );
            })}
          </View>
        ) : null}

        <Button
          title={kind === 'owes' ? t('expenses.me.payBack') : t('expenses.me.settle')}
          icon="swap-horizontal"
          variant={kind === 'owes' ? 'accent' : 'secondary'}
          onPress={onSettle}
          fullWidth
          testID="expenses-settle"
        />
      </View>

      <View style={[styles.row, { gap: spacing.md }]}>
        <StatTile label={t('expenses.me.paid')} value={money(position.paidMinor)} testID="me-paid" />
        <StatTile label={t('expenses.me.share')} value={money(position.shareMinor)} testID="me-share" />
        {cost.privateMinor > 0 ? (
          <StatTile label={t('expenses.me.privateShort')} value={money(cost.privateMinor)} testID="budget-private" />
        ) : null}
      </View>

      {/* Le calcul en détail, rangé : la carte du haut suffit presque toujours. */}
      <MoreOptions title={t('expenses.me.detailTitle')} icon="stats-chart-outline" testID="me-detail">
        <View style={{ gap: spacing.xl }}>
          {rows.length > 0 ? (
            <Card style={{ gap: spacing.lg }} testID="me-with-each">
              <Text variant="headline">{t('expenses.me.withEachTitle')}</Text>
              <View accessible accessibilityLabel={chartSummary} style={{ gap: spacing.lg }}>
                {rows.map((row, index) => (
                  <DivergingBarRow
                    key={row.userId}
                    user={usersById[row.userId]}
                    name={row.name}
                    netMinor={row.netMinor}
                    maxMinor={maxMinor}
                    currency={currency}
                    accessibilityLabel={row.label}
                    delay={index * 70}
                    testID={`me-with-${row.name}`}
                  />
                ))}
              </View>
              <View style={styles.legendRow}>
                <ChartLegend
                  items={[
                    { label: t('expenses.me.legendOwes'), color: balanceColor(theme, -1) },
                    { label: t('expenses.me.legendOwed'), color: balanceColor(theme, 1) },
                  ]}
                />
              </View>
              {hasSettlements ? (
                <Text variant="footnote" tone="secondary">
                  {`${t('expenses.me.settlements')} : ${t('expenses.me.settlementsValue', {
                    paid: money(position.settlementsPaidMinor),
                    received: money(position.settlementsReceivedMinor),
                  })}`}
                </Text>
              ) : null}
            </Card>
          ) : null}

          {/* Mes dépenses perso n'apparaissent qu'ici, pour moi seul. */}
          <Card style={{ gap: spacing.md }} testID="me-cost">
            <View
              accessible
              accessibilityLabel={t('expenses.me.costA11y', {
                total: money(cost.totalMinor),
                share: money(cost.shareMinor),
                private: money(cost.privateMinor),
              })}
              style={{ gap: spacing.md }}>
              <View style={[styles.row, { gap: spacing.md }]}>
                <Text variant="headline" style={styles.flex}>
                  {t('expenses.me.costTitle')}
                </Text>
                <Text variant="title2" testID="budget-total">
                  {money(cost.totalMinor)}
                </Text>
              </View>
              <View style={[styles.stack, { gap: 2, borderRadius: 6, backgroundColor: colors.surfaceAlt }]}>
                {cost.shareMinor > 0 ? (
                  <View style={{ flex: cost.shareMinor / costTotal }}>
                    <AnimatedBar fraction={1} color={colors.primary} height={14} />
                  </View>
                ) : null}
                {cost.privateMinor > 0 ? (
                  <View style={{ flex: cost.privateMinor / costTotal }}>
                    <AnimatedBar fraction={1} color={colors.private} height={14} delay={120} />
                  </View>
                ) : null}
              </View>
              <View style={{ gap: spacing.sm }}>
                {costLine(colors.primary, t('expenses.me.costShare'), money(cost.shareMinor), 'budget-share')}
                {costLine(colors.private, t('expenses.me.costPrivate'), money(cost.privateMinor), 'budget-private-detail')}
              </View>
            </View>
          </Card>
        </View>
      </MoreOptions>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  hero: { overflow: 'hidden' },
  heroIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  legendRow: { flexDirection: 'row', justifyContent: 'center' },
  stack: { flexDirection: 'row', overflow: 'hidden', height: 14 },
  dot: { width: 10, height: 10, borderRadius: 3 },
});
