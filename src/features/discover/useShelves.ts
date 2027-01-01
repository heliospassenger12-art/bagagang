import { useMemo } from 'react';

import { TWINS } from '@/data/catalog/twins';
import type { TripContext } from '@/data/hooks';
import { canPropose } from '@/domain/access';
import { isCompanionOnly } from '@/domain/companions';
import { familiesOf, snowyFor, type FamilyKey } from '@/domain/families';
import { isEatingPlace, isShopKind, normalizeSearch, rankPlaces, type Place, type RankedPlace } from '@/domain/places';
import { shelvesOf, type Shelf } from '@/domain/shelves';
import { resortReachKm } from '@/domain/resortStay';
import { SIGHT_KM } from '@/domain/sights';
import { kindFits, tripStyle } from '@/domain/themeGroups';
import { areaPlaces } from '@/domain/tripCatalog';
import { useStayCatalog } from '@/features/stay/useStayCatalog';
import { useNeedsAccess } from '@/services/companions';
import { knownPlacePhoto } from '@/services/placePhotos';

import type { DiscoverData } from './useDiscoverData';

/** Lieux connus, puis ceux du catalogue du séjour qui n'y sont pas déjà ; un lieu écrit à la main y prend sa popularité (la tour de Belém). */
export function withStayPlaces(places: readonly Place[], more: readonly Place[]): Place[] {
  const names = new Set(places.map((place) => normalizeSearch(place.name)));
  const ids = new Set(places.flatMap((place) => [place.id, place.wikidata ?? TWINS[place.id] ?? place.id]));
  const extra: Place[] = [];
  const known = new Map<string, number>();
  for (const place of more) {
    if (place.fame !== undefined) for (const key of [place.wikidata, normalizeSearch(place.name)]) if (key) known.set(key, place.fame);
    if (names.has(normalizeSearch(place.name)) || ids.has(place.id) || (place.wikidata && ids.has(place.wikidata))) continue;
    ids.add(place.id);
    extra.push(place);
  }
  const own = places.map((place) => {
    const renown = place.fame ?? place.renown ?? known.get(place.wikidata ?? TWINS[place.id] ?? '') ?? known.get(normalizeSearch(place.name));
    return place.fame !== undefined || renown === undefined || renown === place.renown ? place : { ...place, renown };
  });
  return [...own, ...extra];
}

/** Boutiques du village et petites activités (`public/neige/`) : seulement quand on séjourne dans la station, pas dans la grande ville d'en dessous. */
export const fitsStay = (place: Pick<Place, 'kind'>, resort: DiscoverData['resort']): boolean => resort !== null || (place.kind !== 'localShop' && place.kind !== 'resortFun');

/** Jusqu'où l'on regarde d'office depuis le centre : en station, tout près ; ailleurs, la ville et ses environs. */
export function stayReachKm(data: Pick<DiscoverData, 'resort' | 'center' | 'reachKm'>, places: readonly Place[]): number {
  if (data.resort && data.center) return resortReachKm(places.filter((place) => !isShopKind(place.kind) && !isEatingPlace(place)), data.center);
  return Math.max(SIGHT_KM, data.reachKm ?? 0);
}

function useRanked(ctx: TripContext, data: DiscoverData): RankedPlace[] {
  const stay = useStayCatalog(ctx, { auto: false });
  const style = tripStyle(ctx.trip);
  const needsAccess = useNeedsAccess(ctx.tripId, ctx.me.id);
  return useMemo(() => {
    const pool = withStayPlaces(data.places, areaPlaces(stay.area)).filter((place) => (!needsAccess || canPropose(place)) && !isCompanionOnly(place.kind) && kindFits(place.kind, style) && fitsStay(place, data.resort));
    return rankPlaces(pool, { profiles: data.profiles, anchor: data.center, radiusKm: stayReachKm(data, pool) });
  }, [data, stay.area, style, needsAccess]);
}

/** Les rayons du voyage, pour sa page (« À ne pas manquer »). */
export function useShelves(ctx: TripContext, data: DiscoverData): Shelf[] {
  const ranked = useRanked(ctx, data);
  const style = tripStyle(ctx.trip);
  return useMemo(() => shelvesOf(ranked, style, (place) => !!knownPlacePhoto(place)), [ranked, style]);
}

/** Les familles d'Explorer qui ont des lieux ici, pour les raccourcis de la page du voyage. */
export function useFamilies(ctx: TripContext, data: DiscoverData): FamilyKey[] {
  const ranked = useRanked(ctx, data);
  const style = tripStyle(ctx.trip);
  const resort = data.resort !== null;
  const { startDate } = ctx.trip;
  return useMemo(() => familiesOf(ranked, style, snowyFor(style, resort, startDate, ranked)), [ranked, style, resort, startDate]);
}
