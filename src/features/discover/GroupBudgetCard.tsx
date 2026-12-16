import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { formatMoney } from '@/domain/money';
import { t } from '@/i18n';
import { Card, Icon, InfoButton, Text, useTheme } from '@/ui';

import { useTripBudget } from './useTripBudget';

/** « Budget du groupe » : fourchette commune par personne et enveloppe totale (budgets PARTAGÉS seulement). */
export function GroupBudgetCard({ ctx }: { ctx: TripContext }) {
  const { spacing } = useTheme();
  const { group, currency } = useTripBudget(ctx);
  const money = (minor: number) => formatMoney(minor, currency, { compact: true });
  const { commonMinMinor: min, commonMaxMinor: max, totalMinMinor, totalMaxMinor } = group;

  const common =
    min !== null && max !== null
      ? t('budget.group.common', { min: money(min), max: money(max) })
      : max !== null
        ? t('budget.group.commonMax', { max: money(max) })
        : min !== null
          ? t('budget.group.commonMin', { min: money(min) })
          : null;
  const total =
    totalMinMinor !== null && totalMaxMinor !== null
      ? `${money(totalMinMinor)} – ${money(totalMaxMinor)}`
      : totalMaxMinor !== null
        ? money(totalMaxMinor)
        : totalMinMinor !== null
          ? money(totalMinMinor)
          : null;

  return (
    <Card testID="group-budget">
      <View style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Icon name="wallet-outline" tone="primary" />
          <Text variant="headline" style={styles.flex} accessibilityRole="header">
            {t('budget.group.title')}
          </Text>
          <InfoButton title={t('budget.group.title')} lines={[t('budget.group.info')]} testID="group-budget-info" />
        </View>
        {group.contributors.length === 0 ? (
          <Text variant="footnote" tone="secondary" testID="group-budget-none">
            {t('budget.group.none')}
          </Text>
        ) : (
          <>
            {group.conflict ? (
              <Text variant="body" tone="warning" testID="group-budget-conflict">
                {t('budget.group.conflict')}
              </Text>
            ) : common ? (
              <Text variant="body" weight="semibold" testID="group-budget-common">
                {common}
              </Text>
            ) : null}
            {total ? (
              <Text variant="footnote" tone="secondary" testID="group-budget-total">
                {t('budget.group.total', { range: total })}
              </Text>
            ) : null}
            <Text variant="caption" tone="tertiary">
              {t('budget.group.people', { count: group.contributors.length })}
            </Text>
          </>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
