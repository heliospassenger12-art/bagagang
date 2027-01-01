import { useEffect, useMemo, useState } from 'react';

import { areaFor } from '@/data/aroundAreas';
import { catalogCityFor } from '@/data/catalog';
import { knownDestination } from '@/data/destinations';
import { INSPIRATION } from '@/data/inspirationThemes';
import { skiResortFor } from '@/data/ski';
import { useTownBook } from '@/data/townBook';
import { townPoint } from '@/data/townPoints';
import { normalizeDestination } from '@/domain/destinations';
import type { GeoPoint } from '@/domain/itinerary';
import type { TransportCity } from '@/domain/transport';
import { findTown } from '@/services/towns';
import { findPlace } from '@/services/weather';

let ideaPoints: Map<string, GeoPoint> | null = null;

function ideaPoint(name: string): GeoPoint | undefined {
  if (!ideaPoints) {
    ideaPoints = new Map();
    for (const theme of INSPIRATION) {
      for (const idea of theme.destinations) {
        if (idea.point) ideaPoints.set(normalizeDestination(idea.name), idea.point);
      }
    }
  }
  return ideaPoints.get(normalizeDestination(name));
}

/**
 * Point d'une étape que l'app connaît déjà, sans réseau : le SIEN d'abord (région, pays, ville déjà lue), puis celui de la ville du
 * catalogue qu'elle cite, d'une idée de « Où partir ? », d'une station de ski, enfin de la zone des tops.
 */
export function knownStopPoint(name: string): GeoPoint | null {
  // Un pays ou une région (« Laponie », « Islande ») : sa ville la plus connue.
  return ownPoint(name) ?? areaFor(name)?.center ?? null;
}

/** Sans deviner une région : « Québec » est peut-être la ville, son fichier le dira. */
function ownPoint(name: string): GeoPoint | null {
  const own = townPoint(name) ?? catalogCityFor(name)?.center ?? ideaPoint(name);
  if (own) return own;
  const resort = skiResortFor(name);
  return resort ? { latitude: resort.latitude, longitude: resort.longitude } : null;
}

/** L'app sait déjà de quel endroit il s'agit. Sinon ce n'est qu'une ville citée dans un texte : nos villes ont peut-être la bonne. */
const isSure = (name: string): boolean => knownDestination(name) !== null || ideaPoint(name) !== undefined;

/** Le point d'un endroit : connu de l'app, sinon dans nos villes (rien ne part), sinon par son nom (Open-Meteo, comme la météo). */
export async function findStopPoint(name: string): Promise<GeoPoint | null> {
  const known = isSure(name) ? knownStopPoint(name) : null;
  return known ?? (await findTown(name))?.point ?? knownStopPoint(name) ?? findPlace(name);
}

export type StopPoint = GeoPoint | null | 'searching';

/**
 * Le point de chaque étape : tout de suite pour un lieu connu, sinon dès qu'il est trouvé. `null` : introuvable ou pas de réseau.
 */
export function useRoutePoints(names: readonly string[]): StopPoint[] {
  const key = names.join('\n');
  const [found, setFound] = useState<Record<string, GeoPoint | null>>({});
  // Une ville lue ailleurs dans l'app donne aussitôt son point ici.
  const book = useTownBook((state) => state.byName);

  useEffect(() => {
    let alive = true;
    for (const name of key === '' ? [] : key.split('\n')) {
      if (isSure(name) && knownStopPoint(name)) continue;
      void findStopPoint(name).then((point) => {
        if (alive) setFound((current) => (name in current ? current : { ...current, [name]: point }));
      });
    }
    return () => {
      alive = false;
    };
  }, [key]);

  return useMemo(
    () => (key === '' ? [] : key.split('\n')).map((name) => (isSure(name) ? knownStopPoint(name) : ownPoint(name)) ?? (name in found ? (found[name] ?? null) : 'searching')),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, found, book],
  );
}

/**
 * Centre de chaque ville de « Transports ». Une ville hors catalogue (`generic`) n'a pas de point dans les données : il est retrouvé
 * par son nom, comme une étape. `null` : pas encore trouvé, ou introuvable.
 */
export function useTransportCenters(cities: readonly Pick<TransportCity, 'name' | 'place' | 'center' | 'generic'>[]): (GeoPoint | null)[] {
  const points = useRoutePoints(cities.map((city) => city.place ?? city.name));
  return cities.map((city, index) => {
    const point = city.generic ? points[index] : city.center;
    return point === 'searching' ? null : (point ?? null);
  });
}

/** Seulement les points trouvés (`null` pour une étape cherchée ou introuvable). */
export function placedPoints(points: readonly StopPoint[]): (GeoPoint | null)[] {
  return points.map((point) => (point === 'searching' ? null : point));
}
