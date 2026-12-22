import { useMemo } from 'react';

import { useSession } from '@/data/session';
import { todayISO } from '@/domain/dates';
import { focusStopName } from '@/domain/roadTrip';
import type { Trip } from '@/domain/types';

/**
 * La ville à donner à ce qui en veut UNE (activités, transports, météo) : pour un road trip, l'étape choisie
 * à la main sur ce téléphone, sinon celle du jour, sinon la première ; pour un voyage simple, sa destination.
 */
export function useFocusDestination(trip: Pick<Trip, 'id' | 'destination' | 'startDate' | 'timezone'>): string {
  const chosen = useSession((state) => state.routeStopByTrip?.[trip.id]);
  return useMemo(
    () => focusStopName(trip.destination, trip.startDate, todayISO(new Date(), trip.timezone), chosen),
    [trip.destination, trip.startDate, trip.timezone, chosen],
  );
}
