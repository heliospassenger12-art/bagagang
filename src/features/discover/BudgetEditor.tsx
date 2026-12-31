import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { budgetGuide, budgetScale, budgetToSlider, isEmptyBudget, sliderToBudget } from '@/domain/budget';
import { formatAbout, formatMoney } from '@/domain/money';
import type { TripBudget } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { setMyBudget, shareMyBudget } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { Button, Card, InfoButton, RangeSlider, SwitchRow, Text, useTheme, useToast } from '@/ui';

import { levelLabel, useTripBudget } from './useTripBudget';

/**
 * « Mon budget » : un curseur à deux poignées pour tout le séjour sur place, et les repères qui en découlent. Personne d'autre ne le voit,
 * sauf si la personne touche « Montrer au gang » (jamais proposé pendant la création, où l'on ne partage encore rien).
 * Avec `onDraft` (question « Quel budget ? » de la création), ni titre ni bouton « Enregistrer » : l'écran reçoit le budget réglé
 * (ou `null` si rien n'a changé) et l'enregistre lui-même quand on continue.
 */
export function BudgetEditor({ ctx, onDraft }: { ctx: TripContext; onDraft?: (budget: TripBudget | null) => void }) {
  const { tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const { mine, shown, canShow, currency, days } = useTripBudget(ctx);
  // Échelle fixée à l'ouverture, visible en entier : de 0 à « sans limite ». Rien de réglé : les poignées sont aux deux bouts.
  const [scale] = useState(() => budgetScale(currency, mine));
  const empty = isEmptyBudget(mine);
  const [range, setRange] = useState(() => (budgetToSlider(mine, scale)));
  // Sans budget enregistré, rien n'est fixé tant qu'on n'a pas touché au curseur.
  const [touched, setTouched] = useState(!empty);

  const budget = touched ? sliderToBudget(range.low, range.high, scale) : { minMinor: null, maxMinor: null };
  const { minMinor, maxMinor } = budget;
  // Réglage pas encore enregistré : signalé à l'écran qui enregistre en continuant.
  const dirty = minMinor !== (mine?.minMinor ?? null) || maxMinor !== (mine?.maxMinor ?? null);
  useEffect(() => {
    onDraft?.(dirty ? { minMinor, maxMinor } : null);
  }, [onDraft, dirty, minMinor, maxMinor]);
  const guide = !ctx.trip.oneWay && maxMinor !== null && maxMinor > 0 ? budgetGuide(maxMinor, currency, days) : null;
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

  const change = (low: number, high: number) => {
    setTouched(true);
    setRange({ low, high });
  };
  const reset = () => {
    setTouched(false);
    setRange({ low: 0, high: scale.steps });
  };

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (failure) {
      toast.show(errorMessage(failure, { invalid: t('budget.invalid') }), { tone: 'danger' });
    }
  };
  const save = () =>
    run(async () => {
      await setMyBudget(tripId, budget, me.id);
      haptics.success();
      toast.show(minMinor === null && maxMinor === null ? t('budget.cleared') : t('budget.saved'), { tone: 'success' });
    });
  // Ce qui se montre est ce qui se lit au-dessus : un réglage pas encore enregistré l'est au passage.
  const show = (next: boolean) =>
    run(async () => {
      if (next && dirty) await setMyBudget(tripId, budget, me.id);
      await shareMyBudget(tripId, next, me.id);
      toast.show(t(next ? 'budget.shown' : 'budget.hidden'), { icon: next ? 'people' : 'lock-closed' });
    });
  const showable = !onDraft && canShow && (shown || minMinor !== null || maxMinor !== null);

  const value = (
    <Text variant={onDraft ? 'title2' : 'title'} weight="bold" accessibilityLiveRegion="polite" style={styles.value} testID="budget-range">
      {rangeText}
    </Text>
  );

  return (
    <Card testID="budget-editor">
      <View style={{ gap: spacing.sm }}>
        <View style={styles.between}>
          {onDraft ? (
            value
          ) : (
            <Text variant="title2" accessibilityRole="header">
              {t('budget.title')}
            </Text>
          )}
          <InfoButton title={t('budget.guideTitle')} label={t('budget.guideTitle')} lines={[t('budget.guideInfo')]} testID="budget-info" />
        </View>
        <Text variant="footnote" tone="secondary">
          {t('budget.hint')}
        </Text>
        {onDraft ? null : value}
        <RangeSlider
          steps={scale.steps}
          low={range.low}
          high={range.high}
          onChange={change}
          describe={describe}
          marks={[{ step: 0, label: money(0) }, ...scale.marks.map((step) => ({ step, label: money(scale.values[step]) })), { step: scale.steps, label: t('budget.range.top') }]}
          lowLabel={t('budget.min')}
          highLabel={t('budget.max')}
          testID="budget-slider"
        />
        {guide ? (
          <Text variant="footnote" tone="secondary" testID="budget-guide">
            {t('budget.guide', {
              perDay: formatAbout(guide.perDayMinor, currency),
              lodging: formatAbout(guide.lodgingPerNightMinor, currency),
              meal: levelLabel(guide.mealLevel),
              activities: levelLabel(guide.activityLevel),
            })}
          </Text>
        ) : null}
        {showable ? (
          <SwitchRow label={t('budget.show')} value={shown} onValueChange={(next) => void show(next)} icon={shown ? 'people-outline' : 'lock-closed-outline'} style={styles.flush} testID="budget-share" />
        ) : (
          <Text variant="caption" tone="tertiary" testID="budget-who">
            {t(shown ? 'budget.gangSees' : 'budget.onlyMe')}
          </Text>
        )}
        {onDraft ? null : <Button title={t('budget.save')} onPress={() => void save()} testID="budget-save" />}
        {touched ? (
          <Button title={t(onDraft ? 'budget.range.none' : 'budget.clear')} variant="ghost" size="sm" onPress={reset} testID="budget-clear" />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  value: { flexShrink: 1 },
  // La carte a déjà sa marge.
  flush: { paddingHorizontal: 0 },
});
