import { useMemo } from 'react';

import { useRows } from '@/data/db';
import { useCurrentUser } from '@/data/hooks';
import { useSession } from '@/data/session';

import { sortTrips } from './sortTrips';

/** Mes voyages, rangés : en cours et à venir d'un côté (avec les épinglés), terminés de l'autre. */
export function useMyTrips() {
  const me = useCurrentUser();
  const myId = me?.id ?? null;
  const trips = useRows('trips', (trip) => !!myId && trip.memberIds.includes(myId), [myId]);
  const order = useSession((state) => state.tripOrder);
  const pinned = useSession((state) => state.pinnedTripIds);
  const { current, past } = useMemo(() => sortTrips(trips, undefined, order, pinned), [trips, order, pinned]);
  return { me, myId, pinned, current, past, empty: trips.length === 0 };
}
