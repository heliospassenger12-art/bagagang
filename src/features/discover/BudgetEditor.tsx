import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { budgetGuide, budgetScale, budgetToSlider, budgetWindow, isEmptyBudget, sliderToBudget } from '@/domain/budget';
import { formatMoney } from '@/domain/money';
import type { TripBudget } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { t } from '@/i18n';
import { setMyBudget } from '@/services/discover';
import { haptics } from '@/services/haptics';
import { Button, Card, InfoButton, RangeSlider, Text, useTheme, useToast } from '@/ui';

import { levelLabel, useTripBudget } from './useTripBudget';

/**
 * « Mon budget » : un curseur à deux poignées pour tout le séjour sur place, et les repères qui en découlent.
 * Avec `onDraft` (question « Quel budget ? » de la création), ni titre ni bouton « Enregistrer » : l'écran reçoit le budget réglé
 * (ou `null` si rien n'a changé) et l'enregistre lui-même quand on continue.
 */
export function BudgetEditor({ ctx, onDraft }: { ctx: TripContext; onDraft?: (budget: TripBudget | null) => void }) {
  const { tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const { mine, currency, days } = useTripBudget(ctx);
  // Échelle fixée à l'ouverture. On ne voit d'abord que 0 – 1 000 € (`visibleTop`) ; garder le doigt
  // sur la poignée de droite, tout au bout, fait monter doucement jusqu'à 30 000 €, puis « sans limite ».
  const [scale] = useState(() => budgetScale(currency, mine));
  const empty = isEmptyBudget(mine);
  const [range, setRange] = useState(() => (empty ? { low: 0, high: scale.defaultWindow } : budgetToSlider(mine, scale)));
  const [visibleTop, setVisibleTop] = useState(() => budgetWindow(scale, range));
  // Sans budget enregistré, rien n'est fixé tant qu'on n'a pas touché au curseur.
  const [touched, setTouched] = useState(!empty);
  const topRef = useRef(visibleTop);

  const budget = touched ? sliderToBudget(range.low, range.high, scale) : { minMinor: null, maxMinor: null };
  const { minMinor, maxMinor } = budget;
  // Réglage pas encore enregistré : signalé à l'écran qui enregistre en continuant.
  const dirty = minMinor !== (mine?.minMinor ?? null) || maxMinor !== (mine?.maxMinor ?? null);
  useEffect(() => {
    onDraft?.(dirty ? { minMinor, maxMinor } : null);
  }, [onDraft, dirty, minMinor, maxMinor]);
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

  const change = (low: number, high: number) => {
    setTouched(true);
    setRange({ low, high });
  };
  // Poignée tenue au bout : un cran de plus, et le curseur s'agrandit d'autant.
  const grow = () => {
    const next = Math.min(scale.steps, topRef.current + 1);
    if (next === topRef.current) return;
    topRef.current = next;
    setVisibleTop(next);
    setTouched(true);
    setRange((current) => ({ low: current.low, high: next }));
  };
  // Revenu sous 1 000 € : le curseur reprend sa taille de départ.
  const release = () => {
    if (range.high > scale.defaultWindow || visibleTop === scale.defaultWindow) return;
    topRef.current = scale.defaultWindow;
    setVisibleTop(scale.defaultWindow);
  };
  const reset = () => {
    setTouched(false);
    setRange({ low: 0, high: scale.defaultWindow });
    topRef.current = scale.defaultWindow;
    setVisibleTop(scale.defaultWindow);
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
          steps={visibleTop}
          low={range.low}
          high={range.high}
          onChange={change}
          onEdgeHold={grow}
          onRelease={release}
          describe={describe}
          lowLabel={t('budget.min')}
          highLabel={t('budget.max')}
          testID="budget-slider"
        />
        <View style={styles.between}>
          <Text variant="caption" tone="tertiary">
            {money(0)}
          </Text>
          <Text variant="caption" tone="tertiary" testID="budget-top">
            {visibleTop >= scale.steps ? t('budget.range.noLimit') : money(scale.values[visibleTop])}
          </Text>
        </View>
        {visibleTop < scale.steps && (touched || !onDraft) ? (
          <Text variant="caption" tone="secondary" testID="budget-hold-hint">
            {t('budget.range.holdHint')}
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
});
