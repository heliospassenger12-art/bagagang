import { useMemo } from 'react';

import { session, useCurrentUserId, useSession } from '@/data/session';
import { todayISO } from '@/domain/dates';
import { focusStopName } from '@/domain/roadTrip';
import type { ID, Trip } from '@/domain/types';
import { moveSlotTarget, useSlotTarget } from '@/features/discover/slotTarget';

/**
 * La ville à donner à ce qui en veut UNE (activités, transports, météo) : pour un road trip, celle du jour que l'on remplit (« Pour mercredi
 * matin »), sinon l'étape choisie à la main sur ce téléphone, sinon celle du jour, sinon la première ; pour un voyage simple, sa destination.
 */
export function useFocusDestination(trip: Pick<Trip, 'id' | 'destination' | 'startDate' | 'endDate' | 'timezone'>): string {
  const picked = useSession((state) => state.routeStopByTrip?.[trip.id]);
  const target = useSlotTarget(trip.id, useCurrentUserId());
  const chosen = target?.stop ?? picked;
  return useMemo(
    () => focusStopName(trip.destination, trip.startDate, todayISO(new Date(), trip.timezone), chosen, trip.endDate),
    [trip.destination, trip.startDate, trip.endDate, trip.timezone, chosen],
  );
}

/** Regarder une autre étape : le choix reste sur ce téléphone. */
export function pickStop(tripId: ID, stop: string): void {
  session.setRouteStop(tripId, stop);
  moveSlotTarget(tripId, stop);
}
