import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { budgetGuide, budgetScale, budgetToSlider, sliderToBudget } from '@/domain/budget';
import { formatMoney } from '@/domain/money';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { setMyBudget } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { Button, Card, InfoButton, RangeSlider, Text, useTheme, useToast } from '@/ui';

import { levelLabel, useTripBudget } from './useTripBudget';

/** « Mon budget » : un curseur à deux poignées pour tout le séjour sur place, et les repères qui en découlent. */
export function BudgetEditor({ ctx }: { ctx: TripContext }) {
  const { tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const { mine, currency, days } = useTripBudget(ctx);
  // Échelle fixée à l'ouverture : elle ne bouge pas sous le doigt.
  const [scale] = useState(() => budgetScale(currency, days, mine));
  const [range, setRange] = useState(() => budgetToSlider(mine, scale));

  const budget = sliderToBudget(range.low, range.high, scale);
  const { minMinor, maxMinor } = budget;
  const guide = maxMinor !== null && maxMinor > 0 ? budgetGuide(maxMinor, currency, days) : null;
  const money = (minor: number) => formatMoney(minor, currency, { compact: true });
  const rangeText =
    minMinor !== null && maxMinor !== null
      ? t('budget.range.both', { min: money(minMinor), max: money(maxMinor) })
      : maxMinor !== null
        ? t('budget.range.max', { max: money(maxMinor) })
        : minMinor !== null
          ? t('budget.range.min', { min: money(minMinor) })
          : t('budget.range.none');

  const describe = (step: number) => {
    if (step <= 0) return t('budget.range.noMin');
    if (step >= scale.steps) return t('budget.range.noLimit');
    return money(scale.values[step]);
  };

  const save = async () => {
    try {
      await setMyBudget(tripId, budget, me.id);
      haptics.success();
      toast.show(minMinor === null && maxMinor === null ? t('budget.cleared') : t('budget.saved'), { tone: 'success' });
    } catch (failure) {
      toast.show(errorMessage(failure, { invalid: t('budget.invalid') }), { tone: 'danger' });
    }
  };

  return (
    <Card testID="budget-editor">
      <View style={{ gap: spacing.sm }}>
        <View style={styles.between}>
          <Text variant="title2" accessibilityRole="header">
            {t('budget.title')}
          </Text>
          <InfoButton title={t('budget.guideTitle')} label={t('budget.guideTitle')} lines={[t('budget.guideInfo')]} testID="budget-info" />
        </View>
        <Text variant="footnote" tone="secondary">
          {t('budget.hint')}
        </Text>
        <Text variant="title" weight="bold" testID="budget-range">
          {rangeText}
        </Text>
        <RangeSlider
          steps={scale.steps}
          low={range.low}
          high={range.high}
          onChange={(low, high) => setRange({ low, high })}
          describe={describe}
          lowLabel={t('budget.min')}
          highLabel={t('budget.max')}
          testID="budget-slider"
        />
        <View style={styles.between}>
          <Text variant="caption" tone="tertiary">
            {money(0)}
          </Text>
          <Text variant="caption" tone="tertiary">
            {t('budget.range.noLimit')}
          </Text>
        </View>
        {guide ? (
          <Text variant="footnote" tone="secondary" testID="budget-guide">
            {t('budget.guide', {
              perDay: money(guide.perDayMinor),
              lodging: money(guide.lodgingPerNightMinor),
              meal: levelLabel(guide.mealLevel),
              activities: levelLabel(guide.activityLevel),
            })}
          </Text>
        ) : null}
        <Text variant="caption" tone="tertiary">
          {t('budget.shareNote')}
        </Text>
        <Button title={t('budget.save')} onPress={() => void save()} testID="budget-save" />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
