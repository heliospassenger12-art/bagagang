import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { prepCounts, prepKey, prepProgress, type PrepStep } from '@/domain/prepThread';

const NO_STEPS: PrepStep[] = [];

/** Où en est le fil « Préparer le voyage » pour la personne affichée. `memory` : absente tant que le fil n'a jamais été ouvert. */
export function usePrepProgress({ trip, tripId, me }: TripContext) {
  const memory = useSession((state) => state.prepByKey?.[prepKey(tripId, me.id)]);
  const skipped = memory?.skipped ?? NO_STEPS;
  const interests = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const tickets = useRows('tickets', (row) => row.tripId === tripId, [tripId]);
  const checklists = useRows('checklists', (row) => row.tripId === tripId, [tripId]);
  const counts = useMemo(
    () => prepCounts({ trip, userId: me.id, interests, events, tickets, checklists }),
    [trip, me.id, interests, events, tickets, checklists],
  );
  const progress = useMemo(() => prepProgress(counts, skipped), [counts, skipped]);
  return { counts, progress, memory };
}
