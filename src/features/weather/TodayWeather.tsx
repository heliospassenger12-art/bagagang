import type { Trip } from '@/domain/types';
import { todayISO } from '@/domain/dates';

import { useForecast } from './useForecast';
import { WeatherPill } from './WeatherPill';

/** Le temps d'aujourd'hui, sur la photo du voyage en cours. Sans réseau : rien. */
export function TodayWeather({ trip, testID }: { trip: Trip; testID: string }) {
  const today = todayISO(new Date(), trip.timezone);
  const weather = useForecast(trip, today, today).get(today);
  return weather ? <WeatherPill weather={weather} onPhoto testID={testID} /> : null;
}
