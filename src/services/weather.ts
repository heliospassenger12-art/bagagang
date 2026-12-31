/**
 * Météo du voyage par Open-Meteo (gratuit, sans compte ni clé). Seuls partent : le point GPS de la
 * destination (arrondi) et les dates, ou le nom de la ville pour la trouver. Rien sur la personne.
 *
 * Aucune fonction ne lève d'erreur : sans réseau, on renvoie ce qu'on a déjà (statut `offline`).
 * Les réponses sont gardées en mémoire 3 heures.
 */
import { countryHint, knownDestination } from '@/data/destinations';
import { normalizeDestination, placeQueries, sameCountry } from '@/domain/destinations';
import { roundCoordinate, type GeoPoint } from '@/domain/itinerary';
import { destinationCityName } from '@/domain/transport';
import { parseSea, seaRequests, type DaySea } from '@/domain/sea';
import { renown } from '@/domain/towns';
import { parseDailyWeather, weatherRequests, type DayWeather, type WeatherRequest } from '@/domain/weather';
import type { ISODate, TimeZone } from '@/domain/types';

export type WeatherFetcher = (url: string, init: { signal?: AbortSignal }) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

export type WeatherStatus = 'ok' | 'offline' | 'unavailable';

export interface TripWeather {
  days: DayWeather[];
  status: WeatherStatus;
}

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const MARINE_URL = 'https://marine-api.open-meteo.com/v1/marine';
const TIMEOUT_MS = 12_000;
const CACHE_MS = 3 * 3_600_000;

const weatherCache = new Map<string, { at: number; days: DayWeather[] }>();
const seaCache = new Map<string, { at: number; days: DaySea[] }>();
const placeCache = new Map<string, GeoPoint | null>();

/** Vide les caches (tests). */
export function clearWeatherCache(): void {
  weatherCache.clear();
  seaCache.clear();
  placeCache.clear();
}

function defaultFetcher(): WeatherFetcher | undefined {
  return typeof fetch === 'function' ? (fetch as unknown as WeatherFetcher) : undefined;
}

async function getJson(url: string, fetcher: WeatherFetcher): Promise<unknown> {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => controller?.abort(), TIMEOUT_MS);
  try {
    const response = await fetcher(url, { signal: controller?.signal });
    if (!response.ok) throw new Error('weather-http');
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/** Le pays écrit à côté du nom (« Strasbourg, Canada »), ou celui de la ville déjà connue ; `null` : le nom est seul. */
function countryOf(destination: string): string | null {
  const [query] = placeQueries(destination, countryHint);
  const written = [query?.inside ?? '', ...(query?.after ?? [])].map((hint) => (hint ? countryHint(hint) : null)).find((code) => code !== null);
  return written ?? knownDestination(destination)?.country ?? null;
}

/** Point GPS d'une ville d'après son nom (Open-Meteo), `null` si introuvable : celle du pays écrit, sinon la plus connue, jamais un homonyme au hasard. */
export async function findPlace(destination: string, fetcher: WeatherFetcher | undefined = defaultFetcher()): Promise<GeoPoint | null> {
  const name = destinationCityName(destination);
  if (!name || !fetcher) return null;
  const country = countryOf(destination);
  const cacheKey = `${name.toLowerCase()}|${country ?? ''}`;
  if (placeCache.has(cacheKey)) return placeCache.get(cacheKey) ?? null;
  try {
    const json = (await getJson(`${GEOCODING_URL}?name=${encodeURIComponent(name)}&count=20&language=fr&format=json`, fetcher)) as {
      results?: { name?: unknown; latitude?: unknown; longitude?: unknown; country_code?: unknown; population?: unknown }[];
    };
    const rows = (Array.isArray(json?.results) ? json.results : []).filter((row) => !country || typeof row.country_code !== 'string' || sameCountry(row.country_code, country));
    const same = rows.filter((row) => typeof row.name === 'string' && normalizeDestination(row.name) === normalizeDestination(name));
    const fame = (row: (typeof rows)[number]) =>
      renown({ country: typeof row.country_code === 'string' ? row.country_code : '', population: typeof row.population === 'number' ? row.population : 0 });
    const first = (same.length > 0 ? same : rows).reduce<(typeof rows)[number] | undefined>((best, row) => (best && fame(best) >= fame(row) ? best : row), undefined);
    const point =
      first && typeof first.latitude === 'number' && typeof first.longitude === 'number'
        ? { latitude: first.latitude, longitude: first.longitude }
        : null;
    placeCache.set(cacheKey, point);
    return point;
  } catch {
    return null;
  }
}

function urlOf(request: WeatherRequest, point: GeoPoint, timezone: TimeZone): string {
  const base = request.source === 'forecast' ? FORECAST_URL : ARCHIVE_URL;
  const daily =
    request.source === 'forecast'
      ? 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'
      : 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum';
  const params = [
    `latitude=${roundCoordinate(point.latitude)}`,
    `longitude=${roundCoordinate(point.longitude)}`,
    `daily=${daily}`,
    `timezone=${encodeURIComponent(timezone)}`,
    `start_date=${request.start}`,
    `end_date=${request.end}`,
  ];
  return `${base}?${params.join('&')}`;
}

/**
 * Météo des jours du voyage encore à venir : prévisions jusqu'à 15 jours, sinon l'an dernier aux
 * mêmes dates. `today` : date du jour à l'heure du voyage.
 */
export async function tripWeather(
  point: GeoPoint,
  days: readonly ISODate[],
  timezone: TimeZone,
  today: ISODate,
  options: { fetcher?: WeatherFetcher; now?: number } = {},
): Promise<TripWeather> {
  const fetcher = options.fetcher ?? defaultFetcher();
  const now = options.now ?? Date.now();
  const requests = weatherRequests(days, today);
  if (requests.length === 0) return { days: [], status: 'ok' };
  const results: DayWeather[] = [];
  let failed = false;
  for (const request of requests) {
    const url = urlOf(request, point, timezone);
    const cached = weatherCache.get(url);
    if (cached && now - cached.at < CACHE_MS) {
      results.push(...cached.days);
      continue;
    }
    if (!fetcher) {
      failed = true;
      continue;
    }
    try {
      const parsed = parseDailyWeather(await getJson(url, fetcher), request);
      weatherCache.set(url, { at: now, days: parsed });
      results.push(...parsed);
    } catch {
      failed = true;
      if (cached) results.push(...cached.days);
    }
  }
  const status: WeatherStatus = !failed ? 'ok' : results.length > 0 ? 'offline' : 'unavailable';
  return { days: results.sort((a, b) => a.day.localeCompare(b.day)), status };
}

export interface TripSea {
  days: DaySea[];
  status: WeatherStatus;
}

/** Des jours passés au même endroit (`point` : `null` s'il est introuvable). */
export interface DaysAt {
  point: GeoPoint | null;
  days: readonly ISODate[];
}

/** La météo (ou la mer) de chaque jour, là où l'on est ce jour-là : un endroit introuvable ou sans réseau laisse seulement SES jours sans météo. */
export async function readAlong<D extends { day: ISODate }>(
  read: (point: GeoPoint, days: readonly ISODate[], timezone: TimeZone, today: ISODate) => Promise<{ days: D[]; status: WeatherStatus }>,
  places: readonly DaysAt[],
  timezone: TimeZone,
  today: ISODate,
): Promise<{ days: D[]; status: WeatherStatus }> {
  const parts = await Promise.all(places.map(({ point, days }) => (point ? read(point, days, timezone, today) : { days: [], status: 'unavailable' as const })));
  const days = parts.flatMap((part) => part.days).sort((a, b) => a.day.localeCompare(b.day));
  return { days, status: parts.every(({ status }) => status === 'ok') ? 'ok' : days.length > 0 ? 'offline' : 'unavailable' };
}

function seaUrlOf(request: WeatherRequest, point: GeoPoint, timezone: TimeZone): string {
  const params = [
    `latitude=${roundCoordinate(point.latitude)}`,
    `longitude=${roundCoordinate(point.longitude)}`,
    'hourly=sea_surface_temperature',
    'daily=wave_height_max',
    `timezone=${encodeURIComponent(timezone)}`,
    `start_date=${request.start}`,
    `end_date=${request.end}`,
    'cell_selection=sea',
  ];
  return `${MARINE_URL}?${params.join('&')}`;
}

/**
 * La mer des jours du voyage encore à venir (température de l'eau, vagues) : prévisions sur 8 jours,
 * sinon l'an dernier aux mêmes dates. Même envoi que la météo : point arrondi et dates seulement.
 */
export async function tripSea(
  point: GeoPoint,
  days: readonly ISODate[],
  timezone: TimeZone,
  today: ISODate,
  options: { fetcher?: WeatherFetcher; now?: number } = {},
): Promise<TripSea> {
  const fetcher = options.fetcher ?? defaultFetcher();
  const now = options.now ?? Date.now();
  const requests = seaRequests(days, today);
  const results: DaySea[] = [];
  let failed = false;
  for (const request of requests) {
    const url = seaUrlOf(request, point, timezone);
    const cached = seaCache.get(url);
    if (cached && now - cached.at < CACHE_MS) {
      results.push(...cached.days);
      continue;
    }
    if (!fetcher) {
      failed = true;
      continue;
    }
    try {
      const parsed = parseSea(await getJson(url, fetcher), request);
      seaCache.set(url, { at: now, days: parsed });
      results.push(...parsed);
    } catch {
      failed = true;
      if (cached) results.push(...cached.days);
    }
  }
  const status: WeatherStatus = !failed ? 'ok' : results.length > 0 ? 'offline' : 'unavailable';
  return { days: results.sort((a, b) => a.day.localeCompare(b.day)), status };
}
