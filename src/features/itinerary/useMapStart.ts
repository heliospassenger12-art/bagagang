import { useEffect, useState } from 'react';

import { useTripContext } from '@/data/hooks';
import type { GeoPoint } from '@/domain/itinerary';
import { findStopPoint, knownStopPoint } from '@/features/roadtrip/routePoints';
import { useFocusDestination } from '@/features/roadtrip/useFocusDestination';

const NO_TRIP = { id: '', destination: '', startDate: '', endDate: '', timezone: 'UTC' } as const;

/**
 * Où ouvrir la carte quand aucun point n'est posé : près d'un autre lieu du voyage (`around`), sinon sur la
 * destination : connue de l'app, dans nos villes, ou cherchée par son NOM (Open-Meteo, comme la météo). `null` tant qu'on ne sait pas.
 */
export function useMapStart(active: boolean, around: GeoPoint | null): GeoPoint | null {
  const ctx = useTripContext();
  const name = useFocusDestination(ctx?.trip ?? NO_TRIP);
  const known = around ?? (name ? knownStopPoint(name) : null);
  const [found, setFound] = useState<{ name: string; point: GeoPoint | null } | null>(null);
  const search = active && !known && name !== '';

  useEffect(() => {
    if (!search) return;
    let alive = true;
    void findStopPoint(name).then((point) => {
      if (alive) setFound({ name, point });
    });
    return () => {
      alive = false;
    };
  }, [search, name]);

  return known ?? (found?.name === name ? found.point : null);
}
