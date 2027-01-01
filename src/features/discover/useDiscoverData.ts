import { useMemo } from 'react';

import { catalogCityFor, catalogPlacesOf } from '@/data/catalog';
import { atPlace, knownDestination, placeLabel, townOfZone } from '@/data/destinations';
import { SEASONAL_EVENTS } from '@/data/catalog/seasonalEvents';
import { skiResortFor, skiResorts } from '@/data/ski';
import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { todayISO } from '@/domain/dates';
import { isZone } from '@/domain/destinations';
import { groupAgreement, interestsOf, profilesForViewer } from '@/domain/interests';
import { sortByStart, startPointOf, type GeoPoint } from '@/domain/itinerary';
import { canView } from '@/domain/permissions';
import { withProfileThemes } from '@/domain/profile';
import { centerOf, normalizeRadiusKm } from '@/domain/places';
import { resortAt, withoutResorts, withResorts } from '@/domain/resortStay';
import { stayAt } from '@/domain/roadTrip';
import { eventsNear, splitByStay } from '@/domain/seasonalEvents';
import { SIGHT_KM } from '@/domain/sights';
import { isSkiSeason } from '@/domain/skiResorts';
import { swipeKey } from '@/domain/swipe';
import type { PlanEvent } from '@/domain/types';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { useFocusDestination } from '@/features/roadtrip/useFocusDestination';

import type { AwayFrom } from './discoverDisplay';
import { useAround } from './useAround';
import { withStayPlaces } from './useShelves';

export interface PlacedStep {
  event: PlanEvent;
  point: GeoPoint;
}

/**
 * Tout ce dont les écrans « Découvrir » ont besoin, calculé pour l'identité affichée :
 * ville du catalogue ou station de ski, goûts (les siens + ceux partagés avec elle), accord du groupe (partagé
 * seulement), étapes du programme qu'elle voit et qui sont placées sur la carte, rayon réglé, et les
 * rendez-vous ÉPHÉMÈRES de la ville (ceux qui croisent le séjour à part du reste de l'année).
 */
export function useDiscoverData(ctx: TripContext) {
  const { tripId, trip, me } = ctx;
  const radiusKm = normalizeRadiusKm(useSession((state) => state.discoverRadiusKm));
  const storedRows = useRows('tripInterests', (row) => row.tripId === tripId, [tripId]);
  const profile = useMyProfile(me.id);
  // « Ça vous tente ? » : ce que j'ai refusé, connu de ce téléphone seul.
  const passed = useSession((state) => state.skippedPlacesByKey?.[swipeKey(tripId, me.id)]);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  // Road trip : l'étape regardée (choisie, sinon celle du jour, sinon la première).
  const focus = useFocusDestination(trip);

  const around = useAround(focus);

  const base = useMemo(() => {
    // Sans goûts réglés pour ce voyage, ceux de la fiche personnelle comptent (en privé).
    const rows = withProfileThemes(storedRows, tripId, me.id, profile, profile?.updatedAt ?? trip.createdAt);
    const city = catalogCityFor(focus);
    // Hors catalogue (Laponie, Islande…) : les lieux les plus connus de la région, jamais un écran vide.
    // Une ville du catalogue qui a peu de lieux est complétée par ceux des environs.
    const near = city ? withStayPlaces(catalogPlacesOf(city.key), around?.places ?? []) : (around?.places ?? []);
    const reachKm = city ? null : (around?.reachKm ?? null);
    const agreement = groupAgreement(rows, trip, me.id);
    const myRow = interestsOf(rows, tripId, me.id);
    // Seules les étapes que la personne VOIT servent de point de départ (règle de l'itinéraire).
    const steps: PlacedStep[] = sortByStart(events.filter((event) => canView(event, me.id, trip)))
      .map((event) => ({ event, point: startPointOf(event) }))
      .filter((step): step is PlacedStep => step.point !== null && step.event.type !== 'flight');
    // Sans ville du catalogue : un lieu que l'app sait placer (station, idée de « Où partir ? »), sinon le milieu des étapes.
    const known = city ? null : knownStopPoint(focus);
    const center = city?.heart ?? city?.center ?? known ?? around?.center ?? centerOf(steps.map((step) => step.point));
    // Un voyage « Ski » dans le village d'en bas compte aussi : c'est la station au-dessus qui intéresse.
    const resort = city ? null : (skiResortFor(focus) ?? (trip.type === 'ski' && center ? resortAt(center, skiResorts()) : null));
    // On reste dans SA station : aucune autre n'est proposée, et la sienne a déjà sa carte.
    // Ailleurs, à la saison du ski, les stations des environs s'ajoutent à « Neige ».
    const skiing = !resort && center !== null && isSkiSeason(trip.startDate, center.latitude);
    const places = resort ? withoutResorts(near, skiResorts()) : skiing ? withResorts(near, center, skiResorts(), SIGHT_KM) : near;
    // Road trip : les jours de l'étape regardée quand ils sont connus, sinon tout le voyage.
    const stay = stayAt(trip.destination, trip.startDate, trip.endDate, focus);
    const seasonal = splitByStay(eventsNear(SEASONAL_EVENTS, city?.key, center), stay, todayISO(new Date(), trip.timezone));
    // Le nom à dire et à chercher sur le web (« Faro », même si ses lieux sont rangés sous l'Algarve), et sa phrase (« en Corse »).
    const placeName = placeLabel(focus, city?.name);
    const at = placeName ? atPlace(placeName === city?.name ? placeName : focus) : '';
    // Une région, une île ou un pays n'a pas de « centre » : les distances partent d'une de ses villes, et on la nomme (« 38 km de Brest »).
    const said = knownDestination(focus);
    const wide = !!said && isZone(said);
    const town = townOfZone(said);
    const centerKnown = !!city || known !== null || !!around;
    const from: AwayFrom | undefined = town ? { town } : !wide && centerKnown ? 'center' : undefined;
    return { city, places, agreement, myRow, steps, center, radiusKm, rows, seasonal, stay, placeName, at, wide, from, resort, centerKnown, reachKm };
  }, [storedRows, profile, events, trip, tripId, me.id, radiusKm, focus, around]);

  // À part : passer une carte ne doit pas refaire la liste des lieux.
  return useMemo(() => ({ ...base, profiles: profilesForViewer(base.rows, trip, me.id, passed) }), [base, trip, me.id, passed]);
}

export type DiscoverData = ReturnType<typeof useDiscoverData>;
