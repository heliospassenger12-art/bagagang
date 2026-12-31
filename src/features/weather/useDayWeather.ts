import { useEffect, useState } from 'react';

import type { GeoPoint } from '@/domain/itinerary';
import { daysByStop } from '@/domain/roadTrip';
import { wantsSea, type DaySea } from '@/domain/sea';
import type { ISODate, Trip } from '@/domain/types';
import { findStopPoint } from '@/features/roadtrip/routePoints';
import { readAlong, tripSea, tripWeather, type TripWeather } from '@/services/weather';

export interface DayWeatherData {
  /** `null` : pas encore lue. */
  weather: TripWeather | null;
  /** La mer (eau, vagues) : seulement pour un voyage « Plage » ou « Bateau ». */
  seaDays: ReadonlyMap<ISODate, DaySea>;
  /** Le point de la ville regardée (`focus`). */
  point: GeoPoint | null;
}

/**
 * La météo de chaque jour, dans la ville où l'on est ce jour-là. `focus` et `center` : la ville regardée et son point, quand l'écran le
 * connaît déjà ; elle sert aussi pour les jours dont on ne sait pas la ville.
 */
export function useDayWeather(trip: Trip, days: readonly ISODate[], focus: string, center: GeoPoint | null, today: ISODate): DayWeatherData {
  const [data, setData] = useState<DayWeatherData>({ weather: null, seaDays: new Map(), point: null });
  const { destination, startDate, endDate, timezone } = trip;
  const withSea = wantsSea(trip.type);
  const daysKey = days.join(',');
  const centerKey = center ? `${center.latitude},${center.longitude}` : '';

  useEffect(() => {
    if (days.length === 0) return;
    let alive = true;
    void (async () => {
      const point = center ?? (await findStopPoint(focus));
      if (alive) setData((current) => ({ ...current, point }));
      const places = await Promise.all(
        daysByStop({ destination, startDate, endDate }, days, focus).map(async (stop) => ({ days: stop.days, point: stop.name === focus ? point : await findStopPoint(stop.name) })),
      );
      const weather = await readAlong(tripWeather, places, timezone, today);
      if (alive) setData((current) => ({ ...current, weather }));
      if (!withSea) return;
      const sea = await readAlong(tripSea, places, timezone, today);
      if (alive) setData((current) => ({ ...current, seaDays: new Map(sea.days.map((item) => [item.day, item])) }));
    })();
    return () => {
      alive = false;
    };
    // `days` et `center` sont suivis par leurs clés (mêmes valeurs = pas de nouvel appel).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [daysKey, centerKey, focus, destination, startDate, endDate, timezone, today, withSea]);

  return data;
}
