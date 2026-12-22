import { useMemo } from 'react';

import { catalogCityFor, catalogPlacesOf } from '@/data/catalog';
import { SEASONAL_EVENTS } from '@/data/catalog/seasonalEvents';
import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { todayISO } from '@/domain/dates';
import { groupAgreement, interestsOf, profilesForViewer } from '@/domain/interests';
import { sortByStart, startPointOf, type GeoPoint } from '@/domain/itinerary';
import { canView } from '@/domain/permissions';
import { withProfileThemes } from '@/domain/profile';
import { centerOf, normalizeRadiusKm } from '@/domain/places';
import { stayAt } from '@/domain/roadTrip';
import { splitByStay } from '@/domain/seasonalEvents';
import type { PlanEvent } from '@/domain/types';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { useFocusDestination } from '@/features/roadtrip/useFocusDestination';

export interface PlacedStep {
  event: PlanEvent;
  point: GeoPoint;
}

/**
 * Tout ce dont les écrans « Découvrir » ont besoin, calculé pour l'identité affichée :
 * ville du catalogue, goûts (les siens + ceux partagés avec elle), accord du groupe (partagé
 * seulement), étapes du programme qu'elle voit et qui sont placées sur la carte, rayon réglé, et les
 * rendez-vous ÉPHÉMÈRES de la ville (ceux qui croisent le séjour à part du reste de l'année).
 */
export function useDiscoverData(ctx: TripContext) {
  const { tripId, trip, me } = ctx;
  const radiusKm = normalizeRadiusKm(useSession((state) => state.discoverRadiusKm));
  const storedRows = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  const profile = useMyProfile(me.id);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  // Road trip : l'étape regardée (choisie, sinon celle du jour, sinon la première).
  const focus = useFocusDestination(trip);

  return useMemo(() => {
    // Sans goûts réglés pour ce voyage, ceux de la fiche personnelle comptent (en privé).
    const rows = withProfileThemes(storedRows, tripId, me.id, profile, profile?.updatedAt ?? trip.createdAt);
    const city = catalogCityFor(focus);
    const places = catalogPlacesOf(city?.key);
    const profiles = profilesForViewer(rows, trip, me.id);
    const agreement = groupAgreement(rows, trip, me.id);
    const myRow = interestsOf(rows, tripId, me.id);
    // Seules les étapes que la personne VOIT servent de point de départ (règle de l'itinéraire).
    const steps: PlacedStep[] = sortByStart(events.filter((event) => canView(event, me.id, trip)))
      .map((event) => ({ event, point: startPointOf(event) }))
      .filter((step): step is PlacedStep => step.point !== null && step.event.type !== 'flight');
    const center = city?.center ?? centerOf(steps.map((step) => step.point));
    // Road trip : les jours de l'étape regardée quand ils sont connus, sinon tout le voyage.
    const stay = stayAt(trip.destination, trip.startDate, trip.endDate, focus);
    const seasonal = splitByStay(SEASONAL_EVENTS, city?.key, stay, todayISO(new Date(), trip.timezone));
    // Nom du lieu pour les recherches web « sur le moment » : la ville connue, sinon l'étape telle qu'écrite.
    const placeName = city?.name ?? focus;
    return { city, places, profiles, agreement, myRow, steps, center, radiusKm, rows, seasonal, stay, placeName };
  }, [storedRows, profile, events, trip, tripId, me.id, radiusKm, focus]);
}

export type DiscoverData = ReturnType<typeof useDiscoverData>;
