import { countriesNear, findArea, type AroundArea } from '@/domain/aroundPlaces';
import { isZone, normalizeDestination } from '@/domain/destinations';
import type { GeoPoint } from '@/domain/itinerary';

import { AREA_CENTERS } from './catalog/tops/around/centers';
import { TOP_ATLAS } from './catalog/tops/atlas';
import { DESTINATIONS, knownPlace } from './destinations';
import { townInBook } from './townBook';

const found = new Map<string, AroundArea | null>();

/** Une ville d'un autre pays qui porte le nom d'une région doit être grande pour passer devant : Canterbury oui, le village de Hesse non. */
const CITY = 50_000;

/**
 * Pays ou région que l'app connaît (« Laponie », « Islande », « Toscane »), sans réseau : son relevé de lieux, autour de son point.
 * Une ville qui s'appelle comme sa région est une ville : sinon Québec montrait Montréal, et Washington Seattle (essai du 01/01/2027).
 */
export function areaFor(name: string): AroundArea | null {
  const area = areaNamed(name);
  const town = area && townInBook(name);
  return town && !knownPlace(name) && (town.country === area.country || town.population >= CITY) ? null : area;
}

/** Destinations du catalogue qui sont un territoire entier ; toutes les autres sont des villes, même si une région ou un pays porte leur nom (Grenade, Dubaï). */
const WHOLE = new Set(['luxembourg', 'malte', 'laponie', 'crete', 'sardaigne', 'toscane']);

function areaNamed(name: string): AroundArea | null {
  const key = normalizeDestination(name);
  const known = found.get(key);
  if (known !== undefined) return known;
  const place = knownPlace(name);
  const area =
    place && isZone(place)
      ? place.area
        ? { key: place.area, country: place.area.slice(0, 2), center: place.point }
        : null
      : place && !WHOLE.has(normalizeDestination(place.name)) && DESTINATIONS.includes(place)
        ? null
        : findArea(name, TOP_ATLAS.countries, AREA_CENTERS);
  found.set(key, area);
  return area;
}

export const countriesAround = (point: GeoPoint): string[] => countriesNear(point, AREA_CENTERS);
