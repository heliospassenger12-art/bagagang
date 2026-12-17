/**
 * Météo du voyage (service Open-Meteo, gratuit et sans compte) : la partie PURE, testée dans
 * weather.test.ts. L'appel réseau est dans `src/services/weather.ts`.
 *
 * - Jusqu'à 15 jours à l'avance : les PRÉVISIONS.
 * - Au-delà : le temps qu'il a fait l'an dernier aux mêmes dates, présenté comme tel (« l'an
 *   dernier »), jamais comme une prévision.
 * - Les jours déjà passés du voyage n'ont pas besoin de météo.
 */
import { addDays } from './dates';
import type { ISODate } from './types';

/** Prévisions disponibles : aujourd'hui + 15 jours (limite d'Open-Meteo, vérifiée le 16 décembre 2026). */
export const FORECAST_DAYS = 16;

export type WeatherKind = 'sun' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';
export type WeatherSource = 'forecast' | 'lastYear';

export interface DayWeather {
  /** Jour du voyage (et non le jour de l'an dernier). */
  day: ISODate;
  source: WeatherSource;
  kind: WeatherKind;
  /** Code météo international (WMO). */
  code: number;
  tMax: number | null;
  tMin: number | null;
  /** Risque de pluie en % (prévisions seulement). */
  rainChance: number | null;
  /** Pluie tombée en mm (l'an dernier seulement). */
  rainMm: number | null;
}

/** Famille de temps d'après le code WMO. */
export function weatherKindOf(code: number): WeatherKind {
  if (code <= 1) return 'sun';
  if (code <= 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloud';
}

/** Note du jour pour une activité dehors : plus elle est haute, mieux c'est (0 = à éviter). */
export function outdoorScore(weather: DayWeather | null | undefined): number {
  if (!weather) return 1;
  const base = { sun: 3, cloud: 2, fog: 1, drizzle: 0.5, rain: 0, snow: 0, storm: 0 }[weather.kind];
  const rain = weather.rainChance != null ? weather.rainChance / 100 : weather.rainMm != null ? Math.min(weather.rainMm / 5, 1) : 0;
  return Math.max(0, base - rain);
}

/** Jour agréable pour sortir (beau ou nuageux, peu de risque de pluie). */
export function isNiceDay(weather: DayWeather | null | undefined): boolean {
  return !!weather && outdoorScore(weather) >= 1.5;
}

/** Même date l'an dernier (le 29 février devient le 28). */
export function lastYearDate(day: ISODate): ISODate {
  const year = Number(day.slice(0, 4)) - 1;
  const monthDay = day.slice(5) === '02-29' ? '02-28' : day.slice(5);
  return `${year}-${monthDay}`;
}

export interface WeatherRequest {
  source: WeatherSource;
  /** Jours du voyage concernés. */
  days: ISODate[];
  /** Dates à demander au service (l'an dernier pour `lastYear`). */
  start: ISODate;
  end: ISODate;
}

/**
 * Ce qu'il faut demander pour les jours du voyage, vu `today` : une demande de prévisions et/ou une
 * demande « l'an dernier ». Les jours passés sont ignorés.
 */
export function weatherRequests(
  days: readonly ISODate[],
  today: ISODate,
  forecastDays: number = FORECAST_DAYS,
): WeatherRequest[] {
  const lastForecastDay = addDays(today, forecastDays - 1);
  const future = days.filter((day) => day >= today);
  const forecast = future.filter((day) => day <= lastForecastDay);
  const later = future.filter((day) => day > lastForecastDay);
  const requests: WeatherRequest[] = [];
  if (forecast.length > 0) {
    requests.push({ source: 'forecast', days: forecast, start: forecast[0], end: forecast[forecast.length - 1] });
  }
  if (later.length > 0) {
    requests.push({
      source: 'lastYear',
      days: later,
      start: lastYearDate(later[0]),
      end: lastYearDate(later[later.length - 1]),
    });
  }
  return requests;
}

const numberOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/**
 * Réponse « daily » d'Open-Meteo → météo des jours du voyage. Les lignes illisibles sont ignorées.
 * Pour `lastYear`, la date reçue (l'an dernier) est ramenée au jour du voyage correspondant.
 */
export function parseDailyWeather(json: unknown, request: WeatherRequest): DayWeather[] {
  const daily = (json as { daily?: Record<string, unknown> } | null)?.daily;
  if (!daily || !Array.isArray(daily.time)) return [];
  const column = (name: string): unknown[] => (Array.isArray(daily[name]) ? (daily[name] as unknown[]) : []);
  const codes = column('weather_code');
  const maxes = column('temperature_2m_max');
  const mins = column('temperature_2m_min');
  const chances = column('precipitation_probability_max');
  const sums = column('precipitation_sum');
  const tripDayOf = new Map(request.days.map((day) => [request.source === 'lastYear' ? lastYearDate(day) : day, day]));
  const out: DayWeather[] = [];
  (daily.time as unknown[]).forEach((time, index) => {
    const day = typeof time === 'string' ? tripDayOf.get(time) : undefined;
    const code = numberOrNull(codes[index]);
    if (!day || code === null) return;
    out.push({
      day,
      source: request.source,
      kind: weatherKindOf(code),
      code,
      tMax: numberOrNull(maxes[index]),
      tMin: numberOrNull(mins[index]),
      rainChance: request.source === 'forecast' ? numberOrNull(chances[index]) : null,
      rainMm: request.source === 'lastYear' ? numberOrNull(sums[index]) : null,
    });
  });
  return out;
}
