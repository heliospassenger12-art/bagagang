import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { budgetGuide } from '@/domain/budget';
import { formatMoney, getCurrency, parseAmountInput, toMinor } from '@/domain/money';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { setMyBudget } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { Button, Card, InfoButton, Text, TextField, useTheme, useToast } from '@/ui';

import { levelLabel, useTripBudget } from './useTripBudget';

/** Texte d'un montant enregistré, pour pré-remplir un champ (« 450 » ou « 450,50 »). */
function amountText(minor: number | null, currency: string): string {
  if (minor === null) return '';
  const { decimals } = getCurrency(currency);
  const value = minor / 10 ** decimals;
  return Number.isInteger(value) ? String(value) : value.toFixed(decimals).replace('.', ',');
}

/** « Mon budget » : minimum et maximum pour tout le séjour sur place, et les repères qui en découlent. */
export function BudgetEditor({ ctx }: { ctx: TripContext }) {
  const { tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const { mine, currency, days } = useTripBudget(ctx);
  const [minText, setMinText] = useState(() => amountText(mine?.minMinor ?? null, currency));
  const [maxText, setMaxText] = useState(() => amountText(mine?.maxMinor ?? null, currency));
  const [error, setError] = useState<string | undefined>();
  const symbol = getCurrency(currency).symbol;

  const minMinor = parseAmountInput(minText, currency);
  const maxMinor = parseAmountInput(maxText, currency);
  const guide = maxMinor !== null && maxMinor > 0 ? budgetGuide(maxMinor, currency, days) : null;
  const money = (minor: number) => formatMoney(minor, currency, { compact: true });

  const save = async () => {
    if ((minText.trim() && minMinor === null) || (maxText.trim() && maxMinor === null)) {
      setError(t('budget.unreadable'));
      return;
    }
    if (minMinor !== null && maxMinor !== null && minMinor > maxMinor) {
      setError(t('budget.invalid'));
      return;
    }
    setError(undefined);
    try {
      await setMyBudget(tripId, { minMinor, maxMinor }, me.id);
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
        <View style={[styles.row, { gap: spacing.sm }]}>
          <TextField
            label={t('budget.min')}
            value={minText}
            onChangeText={setMinText}
            placeholder={t('budget.placeholder', { amount: money(toMinor(300, currency)) })}
            keyboardType="decimal-pad"
            right={<Text tone="secondary">{symbol}</Text>}
            containerStyle={styles.flex}
            testID="budget-min"
          />
          <TextField
            label={t('budget.max')}
            value={maxText}
            onChangeText={setMaxText}
            placeholder={t('budget.placeholder', { amount: money(toMinor(600, currency)) })}
            keyboardType="decimal-pad"
            right={<Text tone="secondary">{symbol}</Text>}
            containerStyle={styles.flex}
            testID="budget-max"
          />
        </View>
        {error ? (
          <Text variant="footnote" tone="danger" testID="budget-error">
            {error}
          </Text>
        ) : null}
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
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
});
