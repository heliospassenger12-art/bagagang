import { useEffect, useMemo } from 'react';

import { areaFor, countriesAround } from '@/data/aroundAreas';
import { catalogCityFor } from '@/data/catalog';
import { placesAround } from '@/domain/aroundPlaces';
import type { GeoPoint } from '@/domain/itinerary';
import type { Place } from '@/domain/places';
import { useRoutePoints } from '@/features/roadtrip/routePoints';
import { loadAround, useAroundStore } from '@/services/aroundPlaces';

export interface Around {
  places: Place[];
  center: GeoPoint;
  /** Jusqu'où vont ces lieux (km) : une région ou un pays se prend en entier. */
  reachKm: number;
}

/** Lieux connus autour d'une destination qui n'est PAS dans le catalogue ; `null` pour une ville du catalogue ou un endroit introuvable. */
export function useAround(destination: string): Around | null {
  const inCatalog = catalogCityFor(destination) !== null;
  const names = useMemo(() => (inCatalog || destination.trim() === '' ? [] : [destination]), [inCatalog, destination]);
  const [found] = useRoutePoints(names);
  const point = found && found !== 'searching' ? found : null;
  const area = useMemo(() => (inCatalog ? null : areaFor(destination)), [inCatalog, destination]);
  const countries = useMemo(() => (area ? [area.country] : point ? countriesAround(point) : []), [area, point]);
  useEffect(() => {
    for (const country of countries) void loadAround(country);
  }, [countries]);
  const byCountry = useAroundStore((state) => state.byCountry);
  return useMemo(() => {
    const center = area?.center ?? point;
    if (!center || countries.length === 0) return null;
    return { center, ...placesAround(countries.flatMap((country) => byCountry[country] ?? []), area, center) };
  }, [area, point, countries, byCountry]);
}
