import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { budgetLevels, effectiveBudget, groupBudget, teamEstimate } from '@/domain/budget';
import { tripDurationDays } from '@/domain/dates';
import { interestsOf } from '@/domain/interests';
import type { PriceLevel } from '@/domain/places';
import { t, type TKey } from '@/i18n';
import { useParty } from '@/services/companions';

/**
 * Budget vu par l'identité affichée : le sien, celui du groupe (budgets PARTAGÉS seulement), la fourchette
 * qui oriente ses suggestions, et les repères de prix qui en découlent.
 */
export function useTripBudget(ctx: TripContext) {
  const { tripId, trip, me } = ctx;
  const rows = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  // Tout le monde sauf les bébés.
  const headcount = useParty(trip, me.id).spenders;
  return useMemo(() => {
    const mine = interestsOf(rows, tripId, me.id)?.budget ?? null;
    const group = groupBudget(rows, trip, me.id);
    const effective = effectiveBudget(mine, group);
    const days = tripDurationDays(trip.startDate, trip.endDate) || 1;
    // Sans retour prévu, on ne peut pas répartir le budget par jour : aucun prix n'est écarté.
    const levels = budgetLevels(trip.oneWay ? null : effective, trip.baseCurrency, days);
    const team = teamEstimate(rows, trip, me.id, headcount);
    return { mine, group, effective, days, levels, headcount, team, currency: trip.baseCurrency };
  }, [rows, trip, tripId, me.id, headcount]);
}

export type TripBudgetView = ReturnType<typeof useTripBudget>;

/** « € », « €€ », « gratuites »… */
export function levelLabel(level: PriceLevel): string {
  return t(`budget.level${level}` as TKey);
}
