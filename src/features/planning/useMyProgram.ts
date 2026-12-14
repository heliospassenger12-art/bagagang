import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { canView } from '@/domain/permissions';
import { isAttending } from '@/domain/subgroups';
import type { PlanEvent } from '@/domain/types';

import { useSubgroups } from './subgroupDisplay';

/**
 * Événements du programme de l'identité affichée : ceux qu'elle voit ET où elle va. Sert à
 * proposer un créneau libre par défaut (`firstFreeSlot`, src/domain/freeSlot.ts).
 */
export function useMyProgram(ctx: Pick<TripContext, 'tripId' | 'trip' | 'me'>): PlanEvent[] {
  const { tripId, trip, me } = ctx;
  const rows = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const subgroups = useSubgroups(tripId);
  return useMemo(
    () => rows.filter((event) => canView(event, me.id, trip) && isAttending(event, me.id, trip, subgroups)),
    [rows, me.id, trip, subgroups],
  );
}
