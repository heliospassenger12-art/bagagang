import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { mainStay, prepCounts, prepKey, prepMissing, prepProgress, type PrepStep } from '@/domain/prepThread';
import { useParty } from '@/services/companions';
import { useEventTastes } from '@/services/eventTastes';

const NO_STEPS: PrepStep[] = [];

/** Où en est le fil « Préparer le voyage » pour la personne affichée. `memory` : absente tant que le fil n'a jamais été ouvert. */
export function usePrepProgress({ trip, tripId, me }: TripContext) {
  const memory = useSession((state) => state.prepByKey?.[prepKey(tripId, me.id)]);
  const skipped = memory?.skipped ?? NO_STEPS;
  const saidByCar = memory?.byCar === true;
  const interests = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const tickets = useRows('tickets', (row) => row.tripId === tripId, [tripId]);
  const checklists = useRows('checklists', (row) => row.tripId === tripId, [tripId]);
  const checklistItems = useRows('checklistItems', (row) => row.tripId === tripId, [tripId]);
  const eventTastes = useEventTastes(tripId, me.id).length;
  const people = useParty(trip, me.id).total;
  const { counts, missing, stayId } = useMemo(() => {
    const input = { trip, userId: me.id, interests, events, tickets, checklists, checklistItems, eventTastes, people, byCar: saidByCar };
    return { counts: prepCounts(input), missing: prepMissing(input), stayId: mainStay(input) };
  }, [trip, me.id, interests, events, tickets, checklists, checklistItems, eventTastes, people, saidByCar]);
  const progress = useMemo(() => prepProgress(counts, skipped, missing), [counts, skipped, missing]);
  return { counts, missing, progress, memory, stayId };
}
