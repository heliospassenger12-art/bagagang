import { useMemo } from 'react';

import type { TripContext } from '@/data/hooks';
import { FAR_PARKS } from '@/data/catalog';
import { applyBudget } from '@/domain/budget';
import { companionFilters, isCompanionFilter, isCompanionOnly, matchesCompanion, withoutDog } from '@/domain/companions';
import { formatTime } from '@/domain/dates';
import { familiesOf, inFamily, isFamily, snowyFor, type ExploreKey } from '@/domain/families';
import { farParksNear } from '@/domain/farParks';
import { INTEREST_THEMES } from '@/domain/interests';
import { osmCacheKey, rankPlaces, type Place, type RankedPlace } from '@/domain/places';
import { SIGHT_KM } from '@/domain/sights';
import { fittingThemes, kindFits, tripStyle } from '@/domain/themeGroups';
import { areaPlaces } from '@/domain/tripCatalog';
import { useStayCatalog } from '@/features/stay/useStayCatalog';
import { t } from '@/i18n';
import { useCompanions } from '@/services/companions';
import { useOsmCache } from '@/services/discoverOsm';

import { findPlace } from './discoverDisplay';
import { useDiscoverData } from './useDiscoverData';
import { withStayPlaces } from './useShelves';
import { useTripBudget } from './useTripBudget';

/** Un point autour duquel regarder : le centre de la ville, une étape du programme, une envie. */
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
}

/** Tout ce qu'Explorer sait montrer : lieux connus, catalogue du séjour et recherches gardées, rangés selon les goûts. */
export function useExplorer(ctx: TripContext, { around, allPrices = false }: ExplorerChoice = {}) {
  const data = useDiscoverData(ctx);
  const { city, places, profiles, myRow, steps, center, radiusKm, placeName, resort, centerKnown, seasonal, stay, reachKm: aroundKm } = data;
  const style = tripStyle(ctx.trip);
  const counts = useCompanions(ctx.tripId, ctx.me.id);
  const noDog = withoutDog(counts);

  const anchors = useMemo(() => {
    const list: Anchor[] = [];
    if (city) list.push({ key: 'city', label: t('discover.screen.aroundCity', { city: city.name }), ...city.center });
    // Lieu connu hors catalogue (station de ski, idée de « Où partir ? ») : son nom ; sinon le milieu des étapes.
    else if (center) list.push({ key: 'city', label: centerKnown ? t('discover.screen.aroundCity', { city: placeName }) : t('discover.screen.aroundPosition'), ...center });
    for (const step of steps) {
      list.push({ key: `event:${step.event.id}`, label: `${formatTime(step.event.startsAt, step.event.startTimezone)} · ${step.event.title}`, ...step.point });
    }
    for (const wish of myRow?.wishes ?? []) list.push({ key: wish.placeId, label: wish.name, latitude: wish.latitude, longitude: wish.longitude, placeId: wish.placeId });
    // Lieu choisi depuis une fiche (« Activités proches de celle-ci »).
    if (around && !list.some((anchor) => anchor.key === around)) {
      const place = findPlace(around);
      if (place) list.splice(1, 0, { key: place.id, label: place.name, latitude: place.latitude, longitude: place.longitude, placeId: place.id });
    }
    return list;
  }, [city, center, centerKnown, placeName, steps, myRow, around]);
  const anchor: Anchor | null = anchors.find((item) => item.key === around) ?? anchors[0] ?? null;

  // Lieux OpenStreetMap déjà trouvés autour de ce point (gardés sur le téléphone, voir `OsmCard`).
  const osmKey = anchor ? osmCacheKey(anchor, radiusKm) : '';
  const osmEntry = useOsmCache((state) => (osmKey ? state.entries[osmKey] : undefined));
  const stayCatalog = useStayCatalog(ctx);
  const candidates = useMemo<Place[]>(
    () => withStayPlaces(places, [...areaPlaces(stayCatalog.area), ...(osmEntry?.places ?? [])]),
    [places, stayCatalog.area, osmEntry],
  );

  // Depuis la ville, on regarde toujours aux environs : un lac ou une grotte n'est pas au centre.
  const reachKm = anchor?.key === 'city' ? Math.max(radiusKm, aroundKm ?? 0, SIGHT_KM) : radiusKm;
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
  // Aires de jeux et parcs à chiens : seulement sous « Avec un enfant » ou « Avec un animal » (ils noieraient les autres idées).
  const ranked = useMemo(() => everything.list.filter(({ place }) => !isCompanionOnly(place.kind)), [everything.list]);

  const groupThemes = useMemo(
    () => fittingThemes(INTEREST_THEMES.filter((theme) => profiles.some((profile) => profile.themes.includes(theme))), style),
    [profiles, style],
  );
  const peopleWithThemes = profiles.filter((profile) => profile.themes.length > 0).length;
  const snowy = snowyFor(style, resort !== null, ctx.trip.startDate, ranked);
  const families = useMemo(() => familiesOf(ranked, style, snowy), [ranked, style, snowy]);
  const hasEvents = (!!city && seasonal.during.length + seasonal.later.length > 0) || (!!stay && !!placeName) || !!stayCatalog.focus;

  // Les grandes images, dans l'ordre : ce qui n'a rien à montrer ici ne s'affiche pas.
  const tiles = useMemo<ExploreKey[]>(() => {
    const withUs = companionFilters(counts).filter((key) => everything.list.some(({ place }) => matchesCompanion(place, key, { withoutDog: noDog })));
    return [...families, ...(hasEvents ? (['events'] as const) : []), ...(peopleWithThemes >= 2 && groupThemes.length > 0 ? (['gang'] as const) : []), ...withUs];
  }, [families, hasEvents, peopleWithThemes, groupThemes, counts, everything.list, noDog]);

  /** Les lieux d'une grande image, déjà rangés. */
  const placesOf = (key: ExploreKey): RankedPlace[] => {
    if (isFamily(key)) return ranked.filter(({ place }) => inFamily(key, place));
    if (isCompanionFilter(key)) return everything.list.filter(({ place }) => matchesCompanion(place, key, { withoutDog: noDog }));
    if (key === 'gang') return ranked.filter(({ place }) => place.themes.some((theme) => groupThemes.includes(theme)));
    return key === 'all' ? ranked : [];
  };

  return {
    data, style, anchors, anchor, reachKm, candidates, ranked, tiles, families, placesOf, stayCatalog, peopleWithThemes, noDog,
    hidden: everything.hidden,
    budgetLevels: budget.levels.max,
    farParks: useMemo(() => farParksNear(FAR_PARKS, anchor, candidates), [anchor, candidates]),
    /** Envies à moi : le nombre écrit sur le cœur. */
    wishCount: (myRow?.wishes.length ?? 0) + (myRow?.ideas?.length ?? 0),
  };
}

export type Explorer = ReturnType<typeof useExplorer>;
