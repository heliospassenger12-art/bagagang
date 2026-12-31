import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { formatMoney } from '@/domain/money';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { shareMyBudget } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { Button, Card, Icon, InfoButton, Text, useTheme, useToast } from '@/ui';

import { useTripBudget } from './useTripBudget';

/** « Budget du groupe » : fourchette commune par personne et enveloppe totale (budgets MONTRÉS seulement ; « Montrer le mien » d'un toucher). */
export function GroupBudgetCard({ ctx }: { ctx: TripContext }) {
  const { spacing } = useTheme();
  const toast = useToast();
  const { mine, shown, canShow, group, currency } = useTripBudget(ctx);
  const showMine = async () => {
    try {
      await shareMyBudget(ctx.tripId, true, ctx.me.id);
      haptics.light();
      toast.show(t('budget.shown'), { icon: 'people' });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    }
  };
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
        {mine && !shown && canShow ? (
          <Button title={t('budget.group.showMine')} icon="people-outline" variant="tonal" size="sm" onPress={() => void showMine()} style={styles.start} testID="group-budget-show-mine" />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  start: { alignSelf: 'flex-start' },
});
