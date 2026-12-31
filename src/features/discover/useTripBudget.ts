import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { budgetLevels, budgetShared, effectiveBudget, groupBudget, myBudgetOf, teamEstimate } from '@/domain/budget';
import { tripDurationDays } from '@/domain/dates';
import { interestsOf } from '@/domain/interests';
import type { PriceLevel } from '@/domain/places';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { t, type TKey } from '@/i18n';
import { useGangSize, useParty } from '@/services/companions';

/**
 * Budget vu par l'identité affichée : le sien (privé, dans sa fiche ; `shown` : elle le montre au gang), celui du groupe (budgets
 * MONTRÉS seulement), la fourchette qui oriente ses suggestions, et les repères de prix qui en découlent.
 */
export function useTripBudget(ctx: TripContext) {
  const { tripId, trip, me } = ctx;
  const rows = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  // Tout le monde sauf les bébés.
  const headcount = useParty(trip, me.id).spenders;
  const together = useGangSize(trip, me.id) > 1;
  const profile = useMyProfile(me.id);
  return useMemo(() => {
    const row = interestsOf(rows, tripId, me.id);
    const mine = myBudgetOf(row, profile, tripId);
    const group = groupBudget(rows, trip, me.id);
    const effective = effectiveBudget(mine, group);
    const days = tripDurationDays(trip.startDate, trip.endDate) || 1;
    // Sans retour prévu, on ne peut pas répartir le budget par jour : aucun prix n'est écarté.
    const levels = budgetLevels(trip.oneWay ? null : effective, trip.baseCurrency, days);
    const team = teamEstimate(rows, trip, me.id, headcount, mine);
    /** Le montrer : à plusieurs, et seulement avec des envies partagées (le gang lit les deux au même endroit). */
    const canShow = together && row !== undefined && row.visibility !== 'private';
    return { mine, shown: budgetShared(row), canShow, group, effective, days, levels, headcount, team, currency: trip.baseCurrency };
  }, [rows, profile, trip, tripId, me.id, headcount, together]);
}

export type TripBudgetView = ReturnType<typeof useTripBudget>;

/** « € », « €€ », « gratuites »… */
export function levelLabel(level: PriceLevel): string {
  return t(`budget.level${level}` as TKey);
}
