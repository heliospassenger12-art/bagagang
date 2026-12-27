/**
 * Ce que l'on voit « À bord » : la scène 3D d'un trajet à un instant donné. Calcul pur. Dans un vrai trajet, l'heure, la
 * lumière et la météo sont toujours les vraies ; seul l'EXEMPLE laisse choisir son ciel.
 */
import { journeyTimes, type Journey } from '@/domain/journey';
import { spotAt, type JourneyPoint } from '@/domain/journeyPath';
import type { JourneySky } from '@/domain/journeySky';
import type { CinemaScene } from '@/earth/cinema/protocol';
import { sunAt } from '@/earth/sun';

import type { RideMoment } from './useJourneys';

export const MOMENTS = ['sunrise', 'day', 'sunset', 'night'] as const;
export type SkyMoment = (typeof MOMENTS)[number];
export const WEATHERS = ['clear', 'clouds', 'rain', 'snow'] as const;
export type SkyWeather = (typeof WEATHERS)[number];

/** Le ciel choisi dans l'exemple ; `null` : celui du trajet. */
export interface SkyChoice {
  moment: SkyMoment | null;
  weather: SkyWeather | null;
}
export const NO_CHOICE: SkyChoice = { moment: null, weather: null };

/** Hauteur du soleil, et sa direction depuis l'avant du véhicule. */
const SUNS: Record<SkyMoment, { sun: number; side: number }> = {
  // Lever et coucher derrière le véhicule vu de trois quarts ; la nuit, c'est la lune qui s'y trouve.
  sunrise: { sun: 3, side: -146 },
  day: { sun: 40, side: -85 },
  sunset: { sun: 1, side: 146 },
  night: { sun: -16, side: 2 },
};
const FALLS = { rain: 0, snow: 0, fog: 0, storm: 0 };
const SKIES: Record<SkyWeather, Omit<JourneySky, 'at'>> = {
  clear: { ...FALLS, clouds: 0.14 },
  clouds: { ...FALLS, clouds: 0.62 },
  rain: { ...FALLS, clouds: 0.95, rain: 0.8, fog: 0.08 },
  snow: { ...FALLS, clouds: 0.85, snow: 0.85, fog: 0.08 },
};

/** L'heure et le temps montrés, une fois le choix appliqué. */
export function choose(moment: RideMoment, { moment: hour, weather }: SkyChoice): RideMoment {
  return {
    sun: hour ? SUNS[hour].sun : moment.sun,
    rising: hour ? hour === 'sunrise' : moment.rising,
    sky: weather ? { at: 0, ...SKIES[weather] } : moment.sky,
  };
}

/** Le bouton à allumer pour ce ciel : ce que l'on voit, même quand rien n'a été choisi. */
export function shownChoice({ sun, rising, sky }: RideMoment): { moment: SkyMoment; weather: SkyWeather } {
  return {
    moment: sun > 9 ? 'day' : sun < -7 ? 'night' : rising ? 'sunrise' : 'sunset',
    weather: !sky ? 'clear' : sky.snow > 0.05 ? 'snow' : sky.rain > 0.05 ? 'rain' : sky.clouds > 0.4 ? 'clouds' : 'clear',
  };
}

const RAD = Math.PI / 180;
/** Entre ces altitudes, l'avion traverse la couche de nuages. */
const LAYER = [1800, 4600] as const;

/** Vers où il avance (0 = nord, 90 = est). */
export function headingAt(track: readonly JourneyPoint[], now: number): number {
  const [start, end] = [track[0][3], track[track.length - 1][3]];
  // Assez large pour ne pas suivre chaque tremblement du tracé ; plus encore tant qu'il est à quai ou sur la piste.
  let step = Math.max(60_000, (end - start) * 0.012);
  let [a, b] = [spotAt(track, now - step), spotAt(track, now + step)];
  while (Math.hypot(b.lat - a.lat, b.lon - a.lon) < 0.004 && step < end - start) {
    step *= 2;
    [a, b] = [spotAt(track, now - step), spotAt(track, now + step)];
  }
  const east = (((b.lon - a.lon + 540) % 360) - 180) * Math.cos(((a.lat + b.lat) / 2) * RAD);
  return (Math.atan2(east, b.lat - a.lat) / RAD + 360) % 360;
}

/** On monte à bord d'un trajet en cours, ou d'un film ; pas d'un avion encore à sa porte. */
export function canBoard(journey: Journey, now: number, film: boolean): boolean {
  const { start, end } = journeyTimes(journey);
  return film || (now >= start && now < end && !journey.arrivedAt);
}

const tidy = (value: number, step: number) => Math.round(value / step) * step + 0;

/**
 * La scène à dessiner. `coarse` (animations réduites) : elle ne change que par paliers, l'image reste posée.
 */
export function sceneOf(journey: Journey, track: readonly JourneyPoint[], now: number, moment: RideMoment, choice: SkyChoice = NO_CHOICE, coarse = false): CinemaScene {
  const { start, end } = journeyTimes(journey);
  const at = Math.max(start, Math.min(end, now));
  const { lon, lat, metres } = spotAt(track, at);
  const { sun, sky } = choose(moment, choice);
  const side = choice.moment ? SUNS[choice.moment].side : sunAt(lon, lat, at).azimuth - headingAt(track, at);
  const chosen = choice.moment !== null || choice.weather !== null;
  const falling = choice.weather === 'rain' || choice.weather === 'snow';
  const climb = Math.max(0, Math.min(1, (metres - LAYER[0]) / (LAYER[1] - LAYER[0])));
  const plane = journey.vehicle === 'plane';
  return {
    vehicle: journey.vehicle,
    sun: tidy(sun, coarse ? 1 : 0.1),
    sunSide: tidy(((side + 540) % 360) - 180, coarse ? 6 : 1),
    sky: sky && { clouds: tidy(sky.clouds, 0.02), rain: tidy(sky.rain, 0.02), snow: tidy(sky.snow, 0.02), fog: tidy(sky.fog, 0.02), storm: tidy(sky.storm, 0.02) },
    // Sous la pluie ou la neige choisies, l'avion est dans les nuages : au-dessus, il fait toujours beau.
    // Un avion ne s'arrête pas en l'air : on ne monte à bord que d'un trajet en cours (`canBoard`).
    moving: chosen || plane || (now > start && now < end && !journey.arrivedAt),
    above: !plane ? 0 : falling ? 0 : chosen ? 1 : tidy(climb * climb * (3 - 2 * climb), coarse ? 0.25 : 0.02),
  };
}
