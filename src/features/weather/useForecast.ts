import { useMemo } from 'react';

import { addDays } from '@/domain/dates';
import type { ISODate, Trip } from '@/domain/types';
import { FORECAST_DAYS, type DayWeather } from '@/domain/weather';
import { useFocusDestination } from '@/features/roadtrip/useFocusDestination';

import { useDayWeather } from './useDayWeather';

/**
 * Les prévisions des jours du voyage qui viennent, là où l'on est chaque jour : « je prends le parapluie ? ». Seulement de vraies
 * prévisions (16 jours) : plus tôt, le temps de l'an dernier ne dirait rien d'utile ici. Sans réseau : rien, sans un mot.
 */
export function useForecast(trip: Trip, today: ISODate, until: ISODate = trip.endDate): ReadonlyMap<ISODate, DayWeather> {
  const focus = useFocusDestination(trip);
  const days = useMemo(() => {
    const first = today > trip.startDate ? today : trip.startDate;
    const reach = addDays(today, FORECAST_DAYS - 1);
    const last = until < reach ? until : reach;
    const out: ISODate[] = [];
    for (let day = first; day <= last; day = addDays(day, 1)) out.push(day);
    return out;
  }, [trip.startDate, today, until]);
  const { weather } = useDayWeather(trip, days, focus, null, today);
  return useMemo(() => new Map((weather?.days ?? []).filter(({ source }) => source === 'forecast').map((one) => [one.day, one])), [weather]);
}
