import { useMemo } from 'react';

import { catalogCityFor, catalogPlacesOf } from '@/data/catalog';
import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { groupAgreement, interestsOf, profilesForViewer } from '@/domain/interests';
import { sortByStart, startPointOf, type GeoPoint } from '@/domain/itinerary';
import { canView } from '@/domain/permissions';
import { centerOf, normalizeRadiusKm } from '@/domain/places';
import type { PlanEvent } from '@/domain/types';

export interface PlacedStep {
  event: PlanEvent;
  point: GeoPoint;
}

/**
 * Tout ce dont les écrans « Découvrir » ont besoin, calculé pour l'identité affichée :
 * ville du catalogue, goûts (les siens + ceux partagés avec elle), accord du groupe (partagé
 * seulement), étapes du programme qu'elle voit et qui sont placées sur la carte, rayon réglé.
 */
export function useDiscoverData(ctx: TripContext) {
  const { tripId, trip, me } = ctx;
  const radiusKm = normalizeRadiusKm(useSession((state) => state.discoverRadiusKm));
  const rows = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);

  return useMemo(() => {
    const city = catalogCityFor(trip.destination);
    const places = catalogPlacesOf(city?.key);
    const profiles = profilesForViewer(rows, trip, me.id);
    const agreement = groupAgreement(rows, trip, me.id);
    const myRow = interestsOf(rows, tripId, me.id);
    // Seules les étapes que la personne VOIT servent de point de départ (règle de l'itinéraire).
    const steps: PlacedStep[] = sortByStart(events.filter((event) => canView(event, me.id, trip)))
      .map((event) => ({ event, point: startPointOf(event) }))
      .filter((step): step is PlacedStep => step.point !== null && step.event.type !== 'flight');
    const center = city?.center ?? centerOf(steps.map((step) => step.point));
    return { city, places, profiles, agreement, myRow, steps, center, radiusKm, rows };
  }, [rows, events, trip, tripId, me.id, radiusKm]);
}

export type DiscoverData = ReturnType<typeof useDiscoverData>;
