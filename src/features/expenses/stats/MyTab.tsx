import { StyleSheet, View } from 'react-native';

import type { MyPosition } from '@/domain/expenseStats';
import { formatMoney } from '@/domain/money';
import type { CurrencyCode, ID, User } from '@/domain/types';
import { t } from '@/i18n';
import { Avatar, Button, Card, Divider, Icon, SectionHeader, Text, tonePalette, useTheme, type IconName, type Tone } from '@/ui';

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

/** Onglet « Moi » : mon solde, mes comptes avec chacun, comment être quitte, ce que le voyage me coûte. */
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
      {/* Solde en grand */}
      <Card style={{ gap: spacing.md }} testID="me-balance-card">
        <View accessible accessibilityLabel={`${t('expenses.me.balanceTitle')} : ${phrase}. ${hint}`} style={{ gap: spacing.xs }}>
          <Text variant="footnote" tone="secondary">
            {t('expenses.me.balanceTitle')}
          </Text>
          <View style={[styles.row, { gap: spacing.sm }]}>
            <View style={[styles.heroIcon, { backgroundColor: palette.soft }]}>
              <Icon name={HERO[kind].icon} size={24} color={palette.fg} />
            </View>
            <Text variant="largeTitle" style={{ color: kind === 'even' ? colors.text : palette.fg }} testID="me-net">
              {formatMoney(position.netMinor, currency, { signed: true })}
            </Text>
          </View>
          <Text variant="callout" weight="semibold" testID="expenses-my-balance">
            {phrase}
          </Text>
          <Text variant="footnote" tone="secondary">
            {hint}
          </Text>
        </View>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <StatTile label={t('expenses.me.paid')} value={money(position.paidMinor)} testID="me-paid" />
          <StatTile label={t('expenses.me.share')} value={money(position.shareMinor)} testID="me-share" />
        </View>
        {hasSettlements ? (
          <View style={[styles.row, { gap: spacing.sm }]}>
            <Icon name="swap-horizontal" size={16} tone="tertiary" />
            <Text variant="footnote" tone="secondary" style={styles.flex}>
              {`${t('expenses.me.settlements')} : ${t('expenses.me.settlementsValue', {
                paid: money(position.settlementsPaidMinor),
                received: money(position.settlementsReceivedMinor),
              })}`}
            </Text>
          </View>
        ) : null}
      </Card>

      {/* Entre vous et chacun */}
      <View>
        <SectionHeader title={t('expenses.me.withEachTitle')} />
        <Card style={{ gap: spacing.md }} testID="me-with-each">
          {rows.length === 0 ? (
            <Text variant="callout" tone="secondary">
              {t('expenses.me.noOthers')}
            </Text>
          ) : (
            <>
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
              <View style={[styles.legendRow, { gap: spacing.md }]}>
                <ChartLegend
                  items={[
                    { label: t('expenses.me.legendOwes'), color: balanceColor(theme, -1) },
                    { label: t('expenses.me.legendOwed'), color: balanceColor(theme, 1) },
                  ]}
                />
              </View>
              <Text variant="footnote" tone="tertiary">
                {t('expenses.me.withEachHint')}
              </Text>
            </>
          )}
        </Card>
      </View>

      {/* Pour être quitte */}
      <View>
        <SectionHeader title={t('expenses.me.transfersTitle')} />
        <Card style={{ gap: spacing.md }} testID="me-transfers">
          {position.transfers.length === 0 ? (
            <View style={[styles.row, { gap: spacing.md }]}>
              <Icon name="checkmark-done-circle" size={28} tone="success" />
              <View style={styles.flex}>
                <Text variant="headline">{t('expenses.me.settledTitle')}</Text>
                <Text variant="footnote" tone="secondary">
                  {t('expenses.me.settledMessage')}
                </Text>
              </View>
            </View>
          ) : (
            position.transfers.map((transfer, index) => {
              const toMe = transfer.to === meId;
              const otherId = toMe ? transfer.from : transfer.to;
              const other = usersById[otherId];
              const name = nameOf(usersById, otherId);
              const label = toMe ? t('expenses.me.transferToYou', { name }) : t('expenses.me.transferFromYou', { name });
              const value = money(transfer.amountMinor);
              return (
                <View key={`${transfer.from}>${transfer.to}`}>
                  {index > 0 ? <Divider style={{ marginBottom: spacing.md }} /> : null}
                  <View
                    accessible
                    accessibilityLabel={`${label}, ${value}`}
                    style={[styles.row, { gap: spacing.md }]}
                    testID={`me-transfer-${index}`}>
                    <Avatar name={other?.name ?? name} color={other?.color ?? colors.textTertiary} size={36} />
                    <Text variant="callout" numberOfLines={2} style={styles.flex}>
                      {label}
                    </Text>
                    <View
                      style={[
                        styles.pill,
                        { backgroundColor: tonePalette(theme, toMe ? 'success' : 'accent').soft, borderRadius: radius.pill },
                      ]}>
                      <Icon name={toMe ? 'arrow-down' : 'arrow-up'} size={14} color={tonePalette(theme, toMe ? 'success' : 'accent').fg} />
                      <Text variant="subhead" weight="semibold" style={{ color: tonePalette(theme, toMe ? 'success' : 'accent').fg }}>
                        {value}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })
          )}
          {position.transfers.length > 0 ? (
            <Text variant="footnote" tone="tertiary">
              {t('expenses.me.transfersHint')}
            </Text>
          ) : null}
          <Button
            title={t('expenses.me.settle')}
            icon="swap-horizontal"
            variant="tonal"
            onPress={onSettle}
            fullWidth
            testID="expenses-settle"
          />
        </Card>
      </View>

      {/* Ce que le voyage me coûte (mes dépenses perso n'apparaissent qu'ici, pour moi seul) */}
      <View>
        <SectionHeader title={t('expenses.me.costTitle')} />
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
              <Text variant="callout" tone="secondary" style={styles.flex}>
                {t('expenses.me.costTotal')}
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
              {costLine(colors.private, t('expenses.me.costPrivate'), money(cost.privateMinor), 'budget-private')}
            </View>
          </View>
          <View style={[styles.row, { gap: spacing.xs + 2 }]}>
            <Icon name="lock-closed" size={14} tone="tertiary" />
            <Text variant="footnote" tone="tertiary" style={styles.flex}>
              {t('expenses.me.privateHint')}
            </Text>
          </View>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1, minWidth: 0 },
  heroIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  legendRow: { flexDirection: 'row', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5 },
  stack: { flexDirection: 'row', overflow: 'hidden', height: 14 },
  dot: { width: 10, height: 10, borderRadius: 3 },
});
