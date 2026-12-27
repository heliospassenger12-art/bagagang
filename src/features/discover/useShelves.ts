import { useMemo } from 'react';

import type { TripContext } from '@/data/hooks';
import { isCompanionOnly } from '@/domain/companions';
import { normalizeSearch, rankPlaces, type Place } from '@/domain/places';
import { shelvesOf, type Shelf } from '@/domain/shelves';
import { SIGHT_KM } from '@/domain/sights';
import { kindFits, tripStyle } from '@/domain/themeGroups';
import { areaPlaces } from '@/domain/tripCatalog';
import { useStayCatalog } from '@/features/stay/useStayCatalog';
import { knownPlacePhoto } from '@/services/placePhotos';

import type { DiscoverData } from './useDiscoverData';

/** Lieux connus, puis ceux du catalogue du séjour qui n'y sont pas déjà. */
export function withStayPlaces(places: readonly Place[], more: readonly Place[]): Place[] {
  const names = new Set(places.map((place) => normalizeSearch(place.name)));
  const ids = new Set(places.flatMap((place) => (place.wikidata ? [place.id, place.wikidata] : [place.id])));
  const extra: Place[] = [];
  for (const place of more) {
    if (names.has(normalizeSearch(place.name)) || ids.has(place.id) || (place.wikidata && ids.has(place.wikidata))) continue;
    ids.add(place.id);
    extra.push(place);
  }
  return [...places, ...extra];
}

/** Les rayons du voyage, pour sa page (Explorer calcule les siens avec ses filtres). */
export function useShelves(ctx: TripContext, data: DiscoverData): Shelf[] {
  const stay = useStayCatalog(ctx, { auto: false });
  const style = tripStyle(ctx.trip);
  return useMemo(() => {
    const pool = withStayPlaces(data.places, areaPlaces(stay.area)).filter((place) => !isCompanionOnly(place.kind) && kindFits(place.kind, style));
    const ranked = rankPlaces(pool, { profiles: data.profiles, anchor: data.center, radiusKm: Math.max(SIGHT_KM, data.reachKm ?? 0) });
    return shelvesOf(ranked, style, (place) => !!knownPlacePhoto(place));
  }, [data.places, data.profiles, data.center, data.reachKm, stay.area, style]);
}
