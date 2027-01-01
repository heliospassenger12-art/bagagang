import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState } from 'react-native';

import { catalogCityFor } from '@/data/catalog';
import { useRows } from '@/data/db';
import { isThatCity } from '@/data/destinations';
import type { TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { skiResortFor } from '@/data/ski';
import { stopTransportCity, TRANSPORT_CITIES } from '@/data/transport';
import { todayISO, tripStatus } from '@/domain/dates';
import { inSnowMonths } from '@/domain/families';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import { canView } from '@/domain/permissions';
import { tripTransportCities, wantsTransportIdeas } from '@/domain/transport';
import { stopNames } from '@/domain/roadTrip';
import {
  catalogCounts,
  catalogDate,
  catalogKey,
  catalogPoint,
  catalogProgress,
  dailySpotFor,
  lodgingCenter,
  type CatalogArea,
  type CatalogDaily,
  type CatalogTarget,
  type DailySpot,
} from '@/domain/tripCatalog';
import { useRoutePoints, useTransportCenters } from '@/features/roadtrip/routePoints';
import { useFocusDestination } from '@/features/roadtrip/useFocusDestination';
import { useIsOffline } from '@/services/network';
import { downloadMissingTransitLines } from '@/services/transitLines';
import { downloadTripCatalog, useCatalogRun, useTripCatalogStore, type CatalogRunStatus } from '@/services/tripCatalog';

/** Une étape du voyage et ce que le catalogue en sait. */
export interface StayStop {
  name: string;
  /** Centre de l'étape ; `null` : introuvable ; `'searching'` : recherche du nom en cours. */
  center: GeoPoint | null | 'searching';
  /** Ce qu'on télécharge pour elle (`null` tant qu'on ne sait pas où elle est). */
  target: CatalogTarget | null;
  /** Où l'on dort (le point exact RESTE sur le téléphone) : sert aux distances de « Sur place ». */
  spot: DailySpot | null;
}

export interface StayCatalog {
  stops: StayStop[];
  /** Étape regardée (road trip : choisie, sinon celle du jour, sinon la première). */
  focus: StayStop | null;
  /** Étapes à télécharger, l'étape regardée d'abord. */
  targets: CatalogTarget[];
  /** Ce qui est sur le téléphone pour l'étape regardée. */
  area: CatalogArea | undefined;
  daily: CatalogDaily | undefined;
  progress: { total: number; done: number };
  /** Tout est arrivé (au moins une première fois). */
  ready: boolean;
  count: number;
  /** Date (ISO) du plus ancien morceau : « Mis à jour le… ». */
  date: string | null;
  status: CatalogRunStatus;
  /** Le téléphone n'a pas de réseau : rien ne part, tout reprendra au retour du réseau. */
  offline: boolean;
  /** Le nom d'une étape est encore cherché. */
  searching: boolean;
  /** Téléchargement automatique coupé dans les Réglages. */
  autoOff: boolean;
  /** Voyage terminé : on ne télécharge plus rien tout seul. */
  past: boolean;
  /** Demandé par la personne : tout de suite, même après un échec. `force` : tout redemander. */
  start: (force?: boolean) => void;
}

/**
 * Le catalogue du séjour pour l'identité affichée : étapes du voyage, avancement du téléchargement,
 * et — sauf `auto: false` — le téléchargement lui-même, lancé tout seul (voyage à venir ou en cours,
 * réseau là, réglage non coupé) et repris à chaque retour dans l'app.
 *
 * Seuls les événements que la personne VOIT servent à trouver son logement.
 */
export function useStayCatalog(ctx: TripContext, options: { auto?: boolean } = {}): StayCatalog {
  const { trip, tripId, me } = ctx;
  const names = useMemo(() => stopNames(trip.destination), [trip.destination]);
  const points = useRoutePoints(names);
  const events = useRows('planEvents', (row) => row.tripId === tripId, [tripId]);
  const focusName = useFocusDestination(trip);
  const autoOff = useSession((state) => state.catalogAutoOff === true);
  const catalog = useTripCatalogStore((state) => state.catalog);
  const status = useCatalogRun((state) => state.status);
  const offline = useIsOffline();

  const stops = useMemo<StayStop[]>(() => {
    const visible = events.filter((event) => canView(event, me.id, trip));
    return names.map((name, index) => {
      let center: StayStop['center'] = points[index] ?? 'searching';
      // Destination écrite librement, introuvable : le logement placé (arrondi) sert de centre.
      if (center === null && names.length === 1) center = lodgingCenter(visible);
      if (center === null || center === 'searching') return { name, center, target: null, spot: null };
      const city = catalogCityFor(name);
      // Une ville au même nom ailleurs n'emprunte pas la place centrale de celle du catalogue.
      const heart = city?.heart && haversineMeters(center, city.center) < 5000 ? city.heart : null;
      const spot = dailySpotFor(center, visible, heart);
      // L'hiver aussi : à Annecy en janvier, on cherche une piste de luge ou des raquettes.
      const snow = trip.type === 'ski' || skiResortFor(name) !== null || inSnowMonths(trip.startDate, center.latitude);
      return { name, center, spot, target: { center: catalogPoint(center), daily: spot.search, snow } };
    });
  }, [names, points, events, me.id, trip]);

  const focus = stops.find((stop) => stop.name === focusName) ?? stops[0] ?? null;
  const targets = useMemo(
    () => [focus, ...stops.filter((stop) => stop !== focus)].flatMap((stop) => (stop?.target ? [stop.target] : [])),
    [stops, focus],
  );
  // Les points changent d'objet à chaque rendu : on compare leur écriture.
  const targetsKey = targets.map((target) => `${catalogKey(target.center)}|${catalogKey(target.daily)}|${target.snow ? 1 : 0}`).join(';');
  const latest = useRef(targets);
  // Avant l'effet qui s'en sert : les effets s'exécutent dans l'ordre où ils sont écrits.
  useEffect(() => {
    latest.current = targets;
  });

  const progress = useMemo(() => catalogProgress(catalog, targets), [catalog, targets]);
  const counts = useMemo(() => catalogCounts(catalog, targets), [catalog, targets]);
  const date = useMemo(() => catalogDate(catalog, targets), [catalog, targets]);
  const ready = progress.total > 0 && progress.done >= progress.total;
  const past = tripStatus(trip, todayISO(new Date(), trip.timezone)) === 'past';
  const auto = options.auto !== false && !autoOff && !past;

  const wasOffline = useRef(offline);
  useEffect(() => {
    // Le réseau revient : on repart tout de suite, sans attendre le délai qui suit un échec.
    const back = wasOffline.current && !offline;
    wasOffline.current = offline;
    if (!auto || offline || targetsKey === '') return undefined;
    void downloadTripCatalog(latest.current, { manual: back });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void downloadTripCatalog(latest.current);
    });
    // Tant qu'il en manque, on réessaie de temps en temps (le service fait patienter après un échec).
    const timer = ready ? null : setInterval(() => void downloadTripCatalog(latest.current), 60_000);
    return () => {
      subscription.remove();
      if (timer) clearInterval(timer);
    };
  }, [auto, offline, targetsKey, ready]);

  // Les plans des réseaux (métro, tram, bus, bateau…) font partie du catalogue : ils partent une fois
  // les lieux arrivés, pour ne pas charger deux fois le serveur. Seul le centre de la VILLE est envoyé.
  const transitCities = useMemo(
    () => (wantsTransportIdeas(trip) ? tripTransportCities(trip.destination, events.filter((event) => canView(event, me.id, trip)), TRANSPORT_CITIES, stopTransportCity, isThatCity) : []),
    [trip, events, me.id],
  );
  const transitCenters = useTransportCenters(transitCities).filter((center) => center !== null);
  const transitKeys = transitCenters.map((center) => catalogKey(center)).join(';');
  const latestTransit = useRef(transitCenters);
  useEffect(() => {
    latestTransit.current = transitCenters;
  });
  useEffect(() => {
    if (!auto || offline || !ready || transitKeys === '') return;
    void downloadMissingTransitLines(latestTransit.current);
  }, [auto, offline, ready, transitKeys]);

  const start = useCallback((force?: boolean) => {
    void downloadTripCatalog(latest.current, { manual: true, force: force === true });
  }, []);

  return {
    stops,
    focus,
    targets,
    area: focus?.target ? catalog.areas[catalogKey(focus.target.center)] : undefined,
    daily: focus?.target ? catalog.daily[catalogKey(focus.target.daily)] : undefined,
    progress,
    ready,
    count: counts.places + counts.venues + counts.daily,
    date,
    status,
    offline,
    searching: targets.length === 0 && stops.some((stop) => stop.center === 'searching'),
    autoOff,
    past,
    start,
  };
}
