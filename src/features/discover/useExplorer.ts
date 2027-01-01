import { useMemo } from 'react';

import type { TripContext } from '@/data/hooks';
import { FAR_PARKS } from '@/data/catalog';
import { applyBudget } from '@/domain/budget';
import { rankedByAccess } from '@/domain/access';
import { companionFilters, isCompanionFilter, isCompanionOnly, matchesCompanion, needsAccess as someoneNeedsAccess, withoutDog } from '@/domain/companions';
import { formatTime } from '@/domain/dates';
import { startTimeKnown } from '@/domain/eventTime';
import { familiesOf, isColdThere, isFamily, placesInFamily, snowyFor, type ExploreKey } from '@/domain/families';
import { farParksNear } from '@/domain/farParks';
import { INTEREST_THEMES, wishCountOf } from '@/domain/interests';
import { osmCacheKey, RADIUS_CHOICES_KM, rankPlaces, type Place, type RankedPlace } from '@/domain/places';
import { SIGHT_KM } from '@/domain/sights';
import { fittingThemes, kindFits, tripStyle } from '@/domain/themeGroups';
import { areaPlaces } from '@/domain/tripCatalog';
import { oftenShutThen } from '@/domain/visitHours';
import { useStayCatalog } from '@/features/stay/useStayCatalog';
import { t } from '@/i18n';
import { useCompanions, useGangSize } from '@/services/companions';
import { useOsmCache } from '@/services/discoverOsm';

import { findPlace, type AwayFrom } from './discoverDisplay';
import { useMyPosition } from './phoneMemory';
import { useDiscoverData } from './useDiscoverData';
import { useGangPlace } from './useGangPlace';
import { fitsStay, stayReachKm, withStayPlaces } from './useShelves';
import { useTripBudget } from './useTripBudget';

/** Un point autour duquel regarder : le centre de la ville, ma position (`me`), une étape du programme, une envie. */
export interface Anchor {
  key: string;
  label: string;
  latitude: number;
  longitude: number;
  /** Lieu à ne pas se proposer à lui-même. */
  placeId?: string;
}

export interface ExplorerChoice {
  /** Clé du point de départ ; absent : la ville. */
  around?: string;
  /** Montrer aussi ce qui dépasse le budget. */
  allPrices?: boolean;
  /** Rayon choisi pour cette liste ; `null` : la ville et ses environs, ou le rayon des Réglages autour d'un lieu. */
  radius?: number | null;
}

/** « Chercher autour » (OpenStreetMap) ne va pas plus loin. */
const OSM_MAX_KM = 10;

/** Une poussette, des petites jambes : jusque-là, c'est « à côté ». */
const NEAR_KID_M = 5_000;

/** Tout ce qu'Explorer sait montrer : lieux connus, catalogue du séjour et recherches gardées, rangés selon les goûts. */
export function useExplorer(ctx: TripContext, { around, allPrices = false, radius = null }: ExplorerChoice = {}) {
  const data = useDiscoverData(ctx);
  const { places, profiles, myRow, steps, center, radiusKm, placeName, wide, resort, centerKnown, seasonal, stay, reachKm: aroundKm } = data;
  const style = tripStyle(ctx.trip);
  const counts = useCompanions(ctx.tripId, ctx.me.id);
  const noDog = withoutDog(counts);
  const needsAccess = someoneNeedsAccess(counts);
  const myPosition = useMyPosition(ctx.me.id);
  const gangPlace = useGangPlace(ctx, around);

  const anchors = useMemo(() => {
    const list: Anchor[] = [];
    // Lieu connu : son nom (« Lyon, centre », « Corse ») ; sinon le milieu des étapes.
    const name = wide ? placeName : t('discover.screen.aroundCity', { city: placeName });
    if (center) list.push({ key: 'city', label: centerKnown ? name : t('discover.screen.aroundPosition'), ...center });
    // Demandée au toucher, gardée en mémoire seulement : les distances se calculent sur le téléphone.
    if (myPosition) list.push({ key: 'me', label: t('discover.screen.aroundMe'), ...myPosition });
    for (const step of steps) {
      const time = startTimeKnown(step.event) ? `${formatTime(step.event.startsAt, step.event.startTimezone)} · ` : '';
      list.push({ key: `event:${step.event.id}`, label: `${time}${step.event.title}`, ...step.point });
    }
    for (const wish of myRow?.wishes ?? []) list.push({ key: wish.placeId, label: wish.name, latitude: wish.latitude, longitude: wish.longitude, placeId: wish.placeId });
    // Lieu choisi depuis une fiche (« Activités proches de celle-ci »).
    if (around && !list.some((anchor) => anchor.key === around)) {
      const place = findPlace(around) ?? gangPlace;
      if (place) list.splice(1, 0, { key: place.id, label: place.name, latitude: place.latitude, longitude: place.longitude, placeId: place.id });
    }
    return list;
  }, [center, centerKnown, placeName, wide, steps, myRow, around, gangPlace, myPosition]);
  // Ma position ne sert que si on la choisit : jamais de point de départ d'office.
  const anchor: Anchor | null = anchors.find((item) => item.key === around) ?? anchors.find((item) => item.key !== 'me') ?? null;
  const nearMe = anchor?.key === 'me';

  // Lieux OpenStreetMap déjà trouvés autour de ce point (gardés sur le téléphone, voir `OsmCard`) ; jamais autour de moi.
  const searchKm = Math.min(radius ?? radiusKm, OSM_MAX_KM);
  const osmKey = anchor && !nearMe ? osmCacheKey(anchor, searchKm) : '';
  const osmEntry = useOsmCache((state) => (osmKey ? state.entries[osmKey] : undefined));
  const stayCatalog = useStayCatalog(ctx);
  const candidates = useMemo<Place[]>(
    () => withStayPlaces(places, [...areaPlaces(stayCatalog.area), ...(osmEntry?.places ?? [])]).filter((place) => fitsStay(place, resort)),
    [places, stayCatalog.area, osmEntry, resort],
  );

  // Depuis la ville, on regarde d'abord aux environs : un lac ou une grotte n'est pas au centre. Un rayon choisi est tenu tel quel.
  // En station de ski, au contraire, on reste au pied des pistes : le cercle s'élargit seulement s'il est presque vide.
  const cityKm = useMemo(() => (resort ? stayReachKm({ resort, center, reachKm: aroundKm }, candidates) : Math.max(radiusKm, stayReachKm({ resort, center, reachKm: aroundKm }, candidates))), [resort, center, aroundKm, candidates, radiusKm]);
  const usualKm = anchor?.key === 'city' ? cityKm : radiusKm;
  const reachKm = radius ?? usualKm;
  const budget = useTripBudget(ctx);
  const everything = useMemo(
    () =>
      applyBudget(
        rankPlaces(candidates.filter((place) => kindFits(place.kind, style)), { profiles, anchor, radiusKm: reachKm, themes: [], excludeIds: anchor?.placeId ? [anchor.placeId] : [] }).filter(
          // Autour d'une étape : le lieu de l'étape lui-même (à quelques mètres) n'est pas une suggestion.
          (entry) => !anchor?.key.startsWith('event:') || (entry.distanceMeters ?? 0) > 60,
        ),
        budget.levels,
        allPrices,
      ),
    [candidates, style, profiles, anchor, reachKm, budget.levels, allPrices],
  );
  // Autour de moi et en station de ski, le plus près d'abord. Aires de jeux et parcs à chiens : seulement sous « Avec un enfant » ou « Avec un animal » (ils noieraient les autres idées).
  // Quelqu'un à mobilité réduite (coché dans « Qui vient ? ») : les lieux accessibles devant, ceux qui se disent inaccessibles en dernier.
  const found = useMemo(() => {
    const list = nearMe || resort ? [...everything.list].sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0)) : everything.list;
    return needsAccess ? rankedByAccess(list) : list;
  }, [everything.list, nearMe, resort, needsAccess]);
  const ranked = useMemo(() => found.filter(({ place }) => !isCompanionOnly(place.kind)), [found]);

  const groupThemes = useMemo(
    () => fittingThemes(INTEREST_THEMES.filter((theme) => profiles.some((profile) => profile.themes.includes(theme))), style),
    [profiles, style],
  );
  const peopleWithThemes = profiles.filter((profile) => profile.themes.length > 0).length;
  const gangSize = useGangSize(ctx.trip, ctx.me.id);
  const snowy = snowyFor(style, resort !== null, ctx.trip.startDate, ranked);
  const families = useMemo(() => familiesOf(ranked, style, snowy), [ranked, style, snowy]);
  const hasEvents = seasonal.during.length + seasonal.later.length > 0 || (!!stay && !!placeName) || !!stayCatalog.focus;

  // Les grandes images, dans l'ordre : ce qui n'a rien à montrer ici ne s'affiche pas.
  const tiles = useMemo<ExploreKey[]>(() => {
    const withUs = companionFilters(counts).filter((key) => found.some(({ place }) => matchesCompanion(place, key, { withoutDog: noDog })));
    return [...families, ...(hasEvents ? (['events'] as const) : []), ...(peopleWithThemes >= 2 && groupThemes.length > 0 ? (['gang'] as const) : []), ...withUs];
  }, [families, hasEvents, peopleWithThemes, groupThemes, counts, found, noDog]);

  const cold = isColdThere(data.center, ctx.trip.startDate);
  /** Les lieux d'une grande image, déjà rangés. */
  const placesOf = (key: ExploreKey): RankedPlace[] => {
    if (isFamily(key)) return placesInFamily(key, ranked, cold);
    if (isCompanionFilter(key)) {
      const fitting = found.filter(({ place }) => matchesCompanion(place, key, { withoutDog: noDog }));
      if (key !== 'baby' && key !== 'child') return fitting;
      // Avec un petit, le parc d'à côté passe avant le grand parc à vingt kilomètres ; ce qui ferme souvent à cette saison vient après.
      const later = ({ place, distanceMeters }: RankedPlace) => ((distanceMeters ?? 0) > NEAR_KID_M ? 1 : 0) + (oftenShutThen(place, ctx.trip.startDate) ? 2 : 0);
      return [...fitting].sort((a, b) => later(a) - later(b));
    }
    if (key === 'gang') return ranked.filter(({ place }) => place.themes.some((theme) => groupThemes.includes(theme)));
    return key === 'all' ? ranked : [];
  };

  return {
    /** `ranked`, plus les aires de jeux et les parcs à chiens : la recherche les trouve quand on les demande. */
    everywhere: found,
    /** D'où partent les distances, dit sous chaque lieu ; un autre point est écrit en tête de l'écran. */
    from: (nearMe ? 'me' : anchor?.key === 'city' ? data.from : undefined) as AwayFrom | undefined,
    /** Les rayons proposés : ceux d'un lieu et, depuis la ville, toute la ville et ses environs. */
    radiusChoices: anchor?.key !== 'city' ? RADIUS_CHOICES_KM : resort ? [...RADIUS_CHOICES_KM, SIGHT_KM] : [...RADIUS_CHOICES_KM, cityKm],
    usualKm, searchKm,
    data, style, anchors, anchor, reachKm, candidates, ranked, tiles, families, placesOf, stayCatalog, peopleWithThemes, noDog, needsAccess,
    hidden: everything.hidden,
    budgetLevels: budget.levels.max,
    farParks: useMemo(() => (resort ? [] : farParksNear(FAR_PARKS, anchor, candidates)), [anchor, candidates, resort]),
    /** Envies à moi : le nombre écrit sur le cœur. */
    wishCount: wishCountOf(myRow),
    gangSize,
  };
}

export type Explorer = ReturnType<typeof useExplorer>;
