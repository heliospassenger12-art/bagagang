import { useEffect, useMemo } from 'react';

import { areaFor, countriesAround } from '@/data/aroundAreas';
import { catalogCityFor, catalogPlacesOf } from '@/data/catalog';
import { placesAround } from '@/domain/aroundPlaces';
import type { GeoPoint } from '@/domain/itinerary';
import type { Place } from '@/domain/places';
import { SIGHT_KM, sightsNear, tilesAround } from '@/domain/sights';
import { useRoutePoints } from '@/features/roadtrip/routePoints';
import { loadAround, useAroundStore } from '@/services/aroundPlaces';
import { loadSights, useSightStore } from '@/services/sights';

export interface Around {
  places: Place[];
  center: GeoPoint;
  /** Jusqu'où vont ces lieux (km) : une région ou un pays se prend en entier. */
  reachKm: number;
}

/** Une ville du catalogue qui a moins de lieux que cela est complétée. */
const THIN = 40;
/** Assez de lieux tout près : inutile d'aller chercher à cent kilomètres. */
const ENOUGH = 12;
const NO_TILES: string[] = [];

/**
 * Lieux connus autour d'une destination : ceux des environs (toutes les villes du monde, `services/sights.ts`), et, quand il y en a peu ou
 * que la destination est une région, ceux du pays. `null` : ville du catalogue déjà bien remplie, ou endroit introuvable.
 */
export function useAround(destination: string): Around | null {
  const city = catalogCityFor(destination);
  const full = city !== null && catalogPlacesOf(city.key).length >= THIN;
  const names = useMemo(() => (city || destination.trim() === '' ? [] : [destination]), [city, destination]);
  const [found] = useRoutePoints(names);
  const point = city ? city.center : found && found !== 'searching' ? found : null;
  const area = useMemo(() => (city ? null : areaFor(destination)), [city, destination]);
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
    const near = sightsNear(tiles.flatMap((tile) => byTile[tile] ?? []), center);
    if (city || near.length >= ENOUGH) return { center, places: near, reachKm: SIGHT_KM };
    if (countries.length === 0) return null;
    const wide = placesAround(countries.flatMap((country) => byCountry[country] ?? []), area, center);
    const ids = new Set(wide.places.map((place) => place.id));
    return { center, places: [...wide.places, ...near.filter((place) => !ids.has(place.id))], reachKm: wide.reachKm };
  }, [city, full, area, point, countries, tiles, byCountry, byTile]);
}
