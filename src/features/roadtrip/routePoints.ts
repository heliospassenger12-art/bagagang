import { useEffect, useMemo, useState } from 'react';

import { areaFor } from '@/data/aroundAreas';
import { catalogCityFor } from '@/data/catalog';
import { INSPIRATION } from '@/data/inspirationThemes';
import { skiResortFor } from '@/data/ski';
import { townPoint } from '@/data/townPoints';
import { normalizeDestination } from '@/domain/destinations';
import type { GeoPoint } from '@/domain/itinerary';
import type { TransportCity } from '@/domain/transport';
import { findTown } from '@/services/towns';
import { findPlace } from '@/services/weather';

let ideaPoints: Map<string, GeoPoint> | null = null;

/** Point d'une étape que l'app connaît déjà (ville du catalogue, idée de « Où partir ? », station de ski, pays ou région), sans réseau. */
export function knownStopPoint(name: string): GeoPoint | null {
  const city = catalogCityFor(name);
  if (city) return city.center;
  const town = townPoint(name);
  if (town) return town;
  if (!ideaPoints) {
    ideaPoints = new Map();
    for (const theme of INSPIRATION) {
      for (const idea of theme.destinations) {
        if (idea.point) ideaPoints.set(normalizeDestination(idea.name), idea.point);
      }
    }
  }
  const idea = ideaPoints.get(normalizeDestination(name));
  if (idea) return idea;
  const resort = skiResortFor(name);
  if (resort) return { latitude: resort.latitude, longitude: resort.longitude };
  // Un pays ou une région (« Laponie », « Islande ») : sa ville la plus connue.
  return areaFor(name)?.center ?? null;
}

export type StopPoint = GeoPoint | null | 'searching';

/**
 * Le point de chaque étape : tout de suite pour un lieu connu, sinon dans nos villes, sinon par son nom (Open-Meteo,
 * comme la météo : seul le nom part). `null` : introuvable ou pas de réseau.
 */
export function useRoutePoints(names: readonly string[]): StopPoint[] {
  const key = names.join('\n');
  const [found, setFound] = useState<Record<string, GeoPoint | null>>({});

  useEffect(() => {
    let alive = true;
    for (const name of key === '' ? [] : key.split('\n')) {
      if (knownStopPoint(name)) continue;
      // Nos villes d'abord (rien ne part) ; Open-Meteo seulement pour un nom que nous n'avons pas.
      void findTown(name)
        .then((town) => town?.point ?? findPlace(name))
        .then((point) => {
          if (alive) setFound((current) => (name in current ? current : { ...current, [name]: point }));
        });
    }
    return () => {
      alive = false;
    };
  }, [key]);

  return useMemo(
    () => (key === '' ? [] : key.split('\n')).map((name) => knownStopPoint(name) ?? (name in found ? (found[name] ?? null) : 'searching')),
    [key, found],
  );
}

/**
 * Centre de chaque ville de « Transports ». Une ville hors catalogue (`generic`) n'a pas de point dans les données : il est retrouvé
 * par son nom, comme une étape. `null` : pas encore trouvé, ou introuvable.
 */
export function useTransportCenters(cities: readonly Pick<TransportCity, 'name' | 'center' | 'generic'>[]): (GeoPoint | null)[] {
  const points = useRoutePoints(cities.map((city) => city.name));
  return cities.map((city, index) => {
    const point = city.generic ? points[index] : city.center;
    return point === 'searching' ? null : (point ?? null);
  });
}

/** Seulement les points trouvés (`null` pour une étape cherchée ou introuvable). */
export function placedPoints(points: readonly StopPoint[]): (GeoPoint | null)[] {
  return points.map((point) => (point === 'searching' ? null : point));
}
