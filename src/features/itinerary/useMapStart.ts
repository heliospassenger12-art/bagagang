import { useEffect, useMemo, useState } from 'react';

import { useTripContext } from '@/data/hooks';
import type { GeoPoint } from '@/domain/itinerary';
import { datedStops, isRoadTrip, parseRoute, stopOnDay } from '@/domain/roadTrip';
import type { ISODate } from '@/domain/types';
import { findStopPoint, knownStopPoint } from '@/features/roadtrip/routePoints';
import { useFocusDestination } from '@/features/roadtrip/useFocusDestination';

const NO_TRIP = { id: '', destination: '', startDate: '', endDate: '', timezone: 'UTC' } as const;

/** La ville du voyage ce jour-là. Sans jour, ou si les nuits ne sont pas décidées : celle que l'app regarde. */
export function useTownOf(day: ISODate | null): string {
  const { destination, startDate, endDate, ...rest } = useTripContext()?.trip ?? NO_TRIP;
  const focus = useFocusDestination({ destination, startDate, endDate, ...rest });
  return useMemo(
    () => (day && isRoadTrip(destination) ? stopOnDay(datedStops(parseRoute(destination), startDate), day, endDate)?.name : null) ?? focus,
    [day, destination, startDate, endDate, focus],
  );
}

/**
 * Où ouvrir la carte quand aucun point n'est posé : près d'un autre lieu du voyage (`around`), sinon sur la
 * destination (dans un road trip, la ville de ce jour) : connue de l'app, dans nos villes, ou cherchée par son NOM (Open-Meteo, comme la météo). `null` tant qu'on ne sait pas.
 */
export function useMapStart(active: boolean, around: GeoPoint | null, day: ISODate | null = null): GeoPoint | null {
  const name = useTownOf(day);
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
