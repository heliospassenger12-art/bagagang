/**
 * La mer pendant le voyage (Open-Meteo « Marine », gratuit et sans compte) : partie PURE, testée dans
 * sea.test.ts. L'appel réseau est dans `src/services/weather.ts` (`tripSea`).
 *
 * - Jusqu'à 8 jours à l'avance : les PRÉVISIONS (limite du service, doc lue le 17 décembre 2026).
 * - Au-delà : la mer l'an dernier aux mêmes dates, présentée comme telle.
 * - Température de l'eau : donnée heure par heure par le service ; on garde la moyenne du jour.
 * - Vagues : hauteur maximale du jour (vagues « significatives », en mètres).
 * Proposé seulement pour un voyage « Plage » ou « Bateau » : loin de la côte, le service prendrait la
 * mer la plus proche, ce qui ne voudrait rien dire.
 */
import { weatherRequests, lastYearDate, type WeatherRequest, type WeatherSource } from './weather';
import type { ISODate, TripType } from './types';

export const SEA_FORECAST_DAYS = 8;

export interface DaySea {
  day: ISODate;
  source: WeatherSource;
  /** Température de l'eau en °C (moyenne du jour), `null` si inconnue. */
  waterTemp: number | null;
  /** Hauteur maximale des vagues en mètres, `null` si inconnue. */
  waveMax: number | null;
}

export type SeaLevel = 'calm' | 'moderate' | 'rough';

/** Voyages pour lesquels la mer compte. */
export function wantsSea(type: TripType): boolean {
  return type === 'beach' || type === 'boat';
}

/** Demandes à faire pour les jours du voyage (prévisions sur 8 jours, puis l'an dernier). */
export function seaRequests(days: readonly ISODate[], today: ISODate): WeatherRequest[] {
  return weatherRequests(days, today, SEA_FORECAST_DAYS);
}

/** État de la mer d'après les vagues : calme sous 0,5 m, agitée à partir de 1,25 m (repères de l'échelle de Douglas). */
export function seaLevelOf(waveMax: number | null): SeaLevel | null {
  if (waveMax === null) return null;
  if (waveMax < 0.5) return 'calm';
  if (waveMax < 1.25) return 'moderate';
  return 'rough';
}

const numberOrNull = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/**
 * Réponse Open-Meteo Marine (`hourly.sea_surface_temperature`, `daily.wave_height_max`) → mer des jours
 * du voyage. Les jours sans aucune donnée (point loin de la mer) sont ignorés.
 */
export function parseSea(json: unknown, request: WeatherRequest): DaySea[] {
  const root = json as { hourly?: Record<string, unknown>; daily?: Record<string, unknown> } | null;
  const tripDayOf = new Map(request.days.map((day) => [request.source === 'lastYear' ? lastYearDate(day) : day, day]));
  const temps = new Map<ISODate, number[]>();
  const hourlyTimes = Array.isArray(root?.hourly?.time) ? (root.hourly.time as unknown[]) : [];
  const hourlyTemps = Array.isArray(root?.hourly?.sea_surface_temperature) ? (root.hourly.sea_surface_temperature as unknown[]) : [];
  hourlyTimes.forEach((time, index) => {
    const value = numberOrNull(hourlyTemps[index]);
    const day = typeof time === 'string' ? tripDayOf.get(time.slice(0, 10)) : undefined;
    if (!day || value === null) return;
    temps.set(day, [...(temps.get(day) ?? []), value]);
  });
  const waves = new Map<ISODate, number>();
  const dailyTimes = Array.isArray(root?.daily?.time) ? (root.daily.time as unknown[]) : [];
  const dailyWaves = Array.isArray(root?.daily?.wave_height_max) ? (root.daily.wave_height_max as unknown[]) : [];
  dailyTimes.forEach((time, index) => {
    const value = numberOrNull(dailyWaves[index]);
    const day = typeof time === 'string' ? tripDayOf.get(time) : undefined;
    if (day && value !== null) waves.set(day, value);
  });
  return request.days
    .map((day) => {
      const list = temps.get(day) ?? [];
      const waterTemp = list.length > 0 ? Math.round((list.reduce((sum, v) => sum + v, 0) / list.length) * 10) / 10 : null;
      return { day, source: request.source, waterTemp, waveMax: waves.get(day) ?? null };
    })
    .filter((item) => item.waterTemp !== null || item.waveMax !== null);
}
