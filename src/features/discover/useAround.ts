import { useEffect, useMemo } from 'react';

import { areaFor, countriesAround } from '@/data/aroundAreas';
import { catalogCityFor, catalogPlacesNear, catalogPlacesOf } from '@/data/catalog';
import { knownDestination } from '@/data/destinations';
import { ISLAND_REACH } from '@/data/islandReach';
import { placesAround } from '@/domain/aroundPlaces';
import { isZone } from '@/domain/destinations';
import type { GeoPoint } from '@/domain/itinerary';
import type { Place } from '@/domain/places';
import { SIGHT_KM, sightsNear, tilesAround } from '@/domain/sights';
import { useRoutePoints } from '@/features/roadtrip/routePoints';
import { loadAround, useAroundStore } from '@/services/aroundPlaces';
import { loadSights, useSightStore } from '@/services/sights';

import { withStayPlaces } from './useShelves';

export interface Around {
  places: Place[];
  center: GeoPoint;
  /** Jusqu'où vont ces lieux (km) : une région ou un pays se prend en entier. */
  reachKm: number;
}

/** Une ville du catalogue qui a moins de lieux que cela est complétée. */
const THIN = 60;
/** Assez de lieux tout près : inutile d'aller chercher à cent kilomètres. */
const ENOUGH = 12;
const NO_TILES: string[] = [];

/** Une région, un département ou un pays se visite en entier ; une île, un parc et une ville, tout autour. */
function isWide(destination: string): boolean {
  const place = knownDestination(destination);
  return place !== null && isZone(place) && (place.kind === 'region' || place.kind === 'department' || place.kind === 'country');
}

/**
 * Lieux connus autour d'une destination : ceux des environs (toutes les villes du monde, `services/sights.ts` ; le catalogue d'une voisine
 * compris : Lagos a l'Algarve), et, quand il y en a peu ou que la destination est une région, ceux du pays. `null` : ville du catalogue
 * déjà bien remplie, ou endroit introuvable.
 */
export function useAround(destination: string): Around | null {
  const names = useMemo(() => (destination.trim() === '' ? [] : [destination]), [destination]);
  // Toujours : la ville se lit ici si l'app ne la connaît pas encore, et ce n'est peut-être pas celle du catalogue.
  const [found] = useRoutePoints(names);
  const city = catalogCityFor(destination);
  const full = city !== null && catalogPlacesOf(city.key).length >= THIN;
  const point = city ? (city.heart ?? city.center) : found && found !== 'searching' ? found : null;
  // Pas avant d'avoir lu la ville : « Québec » n'est pas la province.
  const area = useMemo(() => (city || found === 'searching' ? null : areaFor(destination)), [city, destination, found]);
  const wide = !city && isWide(destination);
  const countries = useMemo(() => (city ? [] : area ? [area.country] : point ? countriesAround(point) : []), [city, area, point]);
  const tiles = useMemo(() => (point && !area && !full ? tilesAround(point) : NO_TILES), [point, area, full]);
  useEffect(() => {
    for (const country of countries) void loadAround(country);
  }, [countries]);
  useEffect(() => {
    for (const tile of tiles) void loadSights(tile);
  }, [tiles]);
  const byCountry = useAroundStore((state) => state.byCountry);
  const byTile = useSightStore((state) => state.byTile);
  return useMemo(() => {
    const center = area?.center ?? point;
    if (!center || full) return null;
    const sights = sightsNear(tiles.flatMap((tile) => byTile[tile] ?? []), center, ISLAND_REACH);
    const near = city || area ? sights : withStayPlaces(catalogPlacesNear(center, SIGHT_KM), sights);
    if (city || (!wide && near.length >= ENOUGH)) return { center, places: near, reachKm: SIGHT_KM };
    if (countries.length === 0) return null;
    const far = placesAround(countries.flatMap((country) => byCountry[country] ?? []), area, center, ISLAND_REACH);
    return { center, places: withStayPlaces(near, far.places), reachKm: far.reachKm };
  }, [city, full, area, wide, point, countries, tiles, byCountry, byTile]);
}
