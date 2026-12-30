import { countriesNear, findArea, type AroundArea } from '@/domain/aroundPlaces';
import { isZone, normalizeDestination } from '@/domain/destinations';
import type { GeoPoint } from '@/domain/itinerary';

import { AREA_CENTERS } from './catalog/tops/around/centers';
import { TOP_ATLAS } from './catalog/tops/atlas';
import { knownPlace } from './destinations';

const found = new Map<string, AroundArea | null>();

/** Pays ou région que l'app connaît (« Laponie », « Islande », « Toscane »), sans réseau : son relevé de lieux, autour de son point. */
export function areaFor(name: string): AroundArea | null {
  const key = normalizeDestination(name);
  const known = found.get(key);
  if (known !== undefined) return known;
  const place = knownPlace(name);
  const area =
    place && isZone(place)
      ? place.area
        ? { key: place.area, country: place.area.slice(0, 2), center: place.point }
        : null
      : findArea(name, TOP_ATLAS.countries, AREA_CENTERS);
  found.set(key, area);
  return area;
}

export const countriesAround = (point: GeoPoint): string[] => countriesNear(point, AREA_CENTERS);
