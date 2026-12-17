import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { formatMoney } from '@/domain/money';
import { t, tn } from '@/i18n';
import { Button, Card, Icon, InfoButton, Text, useTheme } from '@/ui';

import { useTripBudget } from './useTripBudget';

/**
 * « Budget estimé du voyage » pour TOUT le groupe : participants + personnes prévues, chacun compté
 * avec son budget s'il est connu, sinon la moyenne des budgets connus (`teamEstimate`). Estimation
 * marquée « ≈ », sur place et hors trajet ; elle ne s'affiche que chez la personne qui la regarde.
 */
export function TeamEstimateCard({ ctx, budgetLink = true }: { ctx: TripContext; budgetLink?: boolean }) {
  const { spacing } = useTheme();
  const { team, headcount, currency } = useTripBudget(ctx);
  const money = (minor: number) => formatMoney(minor, currency, { compact: true });
  const range = (min: number, max: number | null) =>
    max === null ? t('budget.team.atLeast', { min: money(min) }) : min === max ? money(max) : `${money(min)} – ${money(max)}`;

  return (
    <Card testID="team-estimate">
      <View style={{ gap: spacing.sm }}>
        <View style={[styles.row, { gap: spacing.sm }]}>
          <Icon name="calculator-outline" tone="primary" />
          <Text variant="headline" style={styles.flex} accessibilityRole="header">
            {t('budget.team.title')}
          </Text>
          <InfoButton title={t('budget.team.title')} lines={[t('budget.team.info')]} testID="team-estimate-info" />
        </View>
        {team ? (
          <View accessible style={{ gap: spacing.xs }}>
            <Text variant="title" testID="team-estimate-total">
              {t('budget.team.total', { range: range(team.totalMinMinor, team.totalMaxMinor) })}
            </Text>
            <Text variant="footnote" tone="secondary">
              {tn('budget.team.forPeople', team.people)}
            </Text>
            <Text variant="footnote" tone="secondary" testID="team-estimate-per-person">
              {t('budget.team.perPerson', { range: range(team.perPersonMinMinor, team.perPersonMaxMinor) })}
            </Text>
            <Text variant="caption" tone="tertiary">
              {tn('budget.team.basis', team.known)}
            </Text>
          </View>
        ) : (
          <Text variant="footnote" tone="secondary" testID="team-estimate-none">
            {t('budget.team.none')}
          </Text>
        )}
        <View style={[styles.wrap, { gap: spacing.sm }]}>
          {team || !budgetLink ? null : (
            <Button
              title={t('budget.team.setBudget')}
              variant="tonal"
              size="sm"
              icon="wallet-outline"
              onPress={() => router.push(`/trip/${ctx.tripId}/discover/interests`)}
              testID="team-estimate-budget"
            />
          )}
          {ctx.trip.createdBy === ctx.me.id ? (
            <Button
              title={t('budget.team.addPeople')}
              variant="tonal"
              size="sm"
              icon="person-add-outline"
              onPress={() => router.push(`/trip/${ctx.tripId}/invite`)}
              accessibilityLabel={`${t('budget.team.addPeople')} (${tn('trip.planned.total', headcount)})`}
              testID="team-estimate-people"
            />
          ) : null}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  flex: { flex: 1 },
});
