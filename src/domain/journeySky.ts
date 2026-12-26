/**
 * Le temps qu'il fait le long d'un trajet, heure par heure : la partie PURE. L'appel réseau est dans
 * `src/services/journeyWeather.ts` (Open-Meteo : des points arrondis à 10 km sur le chemin, et des jours).
 *
 * On ne montre que des prévisions du service : trop loin dans le temps, ou sans réponse, le ciel est dégagé et l'écran ne
 * dit rien de la météo.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { spotAt, type JourneyPoint } from './journeyPath';

/** Le ciel à un instant ; chaque part va de 0 à 1 (même forme que `EarthSky`, le moteur de la Terre). */
export interface JourneySky {
  at: number;
  clouds: number;
  rain: number;
  snow: number;
  fog: number;
  storm: number;
}

export interface SkyStop {
  latitude: number;
  longitude: number;
  /** Quand le véhicule y passe. */
  at: number;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Prévisions disponibles : aujourd'hui + 15 jours. */
const FORECAST_MS = 15 * DAY;
/** Un relevé tous les 250 km environ, jamais plus de six. */
const MOST_STOPS = 6;

const tenth = (degrees: number) => Math.round(degrees * 10) / 10 + 0;

/** Les endroits où demander le ciel : le départ, l'arrivée, et quelques points entre les deux. */
export function skyStops(track: readonly JourneyPoint[], km: number): SkyStop[] {
  const [start, end] = [track[0][3], track[track.length - 1][3]];
  const count = Math.max(2, Math.min(MOST_STOPS, Math.round(km / 250) + 1));
  const stops: SkyStop[] = [];
  for (let i = 0; i < count; i++) {
    const at = start + ((end - start) * i) / (count - 1);
    const { lat, lon } = spotAt(track, at);
    const [latitude, longitude] = [tenth(lat), tenth(lon)];
    const last = stops[stops.length - 1];
    if (last?.latitude !== latitude || last.longitude !== longitude) stops.push({ latitude, longitude, at });
  }
  return stops;
}

export interface SkyRequest {
  stops: SkyStop[];
  /** Jours à demander (UTC), de `start` à `end`. */
  start: string;
  end: string;
}

const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** `null` : trop tôt pour une prévision, ou trajet déjà loin derrière. */
export function skyRequest(track: readonly JourneyPoint[], km: number, now: number): SkyRequest | null {
  const [start, end] = [track[0][3], track[track.length - 1][3]];
  if (end > now + FORECAST_MS || end < now - 3 * DAY) return null;
  return { stops: skyStops(track, km), start: dayOf(Math.min(start - HOUR, Math.max(now, start - DAY))), end: dayOf(Math.min(end + 4 * HOUR, now + FORECAST_MS)) };
}

const share = (value: number) => Math.max(0, Math.min(1, value));
const numberAt = (list: unknown, index: number): number | null => {
  const value: unknown = Array.isArray(list) ? list[index] : null;
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

/** Une heure du service : millimètres de pluie, centimètres de neige, code du temps (WMO), visibilité en mètres. */
function skyOf(at: number, clouds: number | null, water: number | null, flakes: number | null, code: number | null, sight: number | null): JourneySky {
  const isSnow = (code !== null && ((code >= 71 && code <= 77) || code === 85 || code === 86)) || (flakes ?? 0) > 0.05;
  const isRain = !isSnow && ((code !== null && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95)) || (water ?? 0) >= 0.1);
  const isFog = code === 45 || code === 48;
  return {
    at,
    clouds: share(Math.max((clouds ?? 0) / 100, isRain || isSnow ? 0.7 : 0)),
    // Une bruine se voit à peine, une averse de 6 mm remplit l'écran.
    rain: isRain ? share(Math.max(0.2, Math.sqrt((water ?? 0) / 6))) : 0,
    snow: isSnow ? share(Math.max(0.3, Math.sqrt((flakes ?? 0) / 2.5))) : 0,
    fog: isFog ? Math.max(0.7, share(1 - (sight ?? 0) / 4000)) : 0,
    storm: code !== null && code >= 95 ? 1 : 0,
  };
}

/** Les heures d'un endroit. */
function hoursOf(json: unknown): JourneySky[] {
  const hourly = (json as { hourly?: Record<string, unknown> } | null)?.hourly;
  if (!hourly || !Array.isArray(hourly.time)) return [];
  const { time, cloud_cover: clouds, precipitation, snowfall, weather_code: code, visibility } = hourly;
  return (time as unknown[]).flatMap((second, i) => {
    // Une heure sans relevé (`null`) n'est pas un ciel bleu : on la saute.
    if (typeof second !== 'number' || (numberAt(clouds, i) === null && numberAt(code, i) === null)) return [];
    return [skyOf(second * 1000, numberAt(clouds, i), numberAt(precipitation, i), numberAt(snowfall, i), numberAt(code, i), numberAt(visibility, i))];
  });
}

const mix = (a: JourneySky, b: JourneySky, t: number, at: number): JourneySky => {
  const part = (name: 'clouds' | 'rain' | 'snow' | 'fog' | 'storm') => a[name] + (b[name] - a[name]) * t;
  return { at, clouds: part('clouds'), rain: part('rain'), snow: part('snow'), fog: part('fog'), storm: part('storm') };
};

/** Le ciel d'une liste à un instant, entre deux heures connues. */
export function skyAt(list: readonly JourneySky[], at: number): JourneySky | null {
  if (list.length === 0) return null;
  const next = list.findIndex((sky) => sky.at >= at);
  if (next <= 0) return { ...list[next === 0 ? 0 : list.length - 1], at };
  const [a, b] = [list[next - 1], list[next]];
  return mix(a, b, (at - a.at) / (b.at - a.at), at);
}

/** Toutes les vingt minutes au plus fin, pour un long trajet moins souvent. */
const STEP = HOUR / 3;
const MOST_STEPS = 60;

/**
 * Le ciel que traverse le véhicule : celui du départ avant qu'il parte, celui de l'arrivée ensuite, et entre deux relevés un
 * mélange des deux. Vide si le service n'a pas répondu pour tous les points.
 */
export function readSkies(json: unknown, stops: readonly SkyStop[]): JourneySky[] {
  const places = (Array.isArray(json) ? json : [json]).map(hoursOf);
  if (stops.length === 0 || places.length !== stops.length || places.some((hours) => hours.length === 0)) return [];
  const [start, end] = [stops[0].at, stops[stops.length - 1].at];
  const before = places[0].filter(({ at }) => at < start);
  const after = places[places.length - 1].filter(({ at }) => at > end);
  const steps = Math.max(1, Math.min(MOST_STEPS, Math.ceil((end - start) / STEP)));
  const during = Array.from({ length: steps + 1 }, (_, i) => {
    const at = start + ((end - start) * i) / steps;
    const next = Math.max(1, stops.findIndex((stop) => stop.at >= at));
    const [a, b] = [Math.min(next - 1, stops.length - 1), Math.min(next, stops.length - 1)];
    const gap = stops[b].at - stops[a].at;
    return mix(skyAt(places[a], at)!, skyAt(places[b], at)!, gap > 0 ? share((at - stops[a].at) / gap) : 0, at);
  });
  return [...before, ...during, ...after];
}

export type SkyWord = 'storm' | 'snow' | 'rain' | 'fog' | 'cloudy' | 'veiled' | 'clear';

/** Le mot qui résume ce ciel. */
export function skyWord({ clouds, rain, snow, fog, storm }: Omit<JourneySky, 'at'>): SkyWord {
  if (storm > 0.5) return 'storm';
  if (snow > 0.15) return 'snow';
  if (rain > 0.15) return 'rain';
  if (fog > 0.4) return 'fog';
  if (clouds > 0.8) return 'cloudy';
  return clouds > 0.35 ? 'veiled' : 'clear';
}
