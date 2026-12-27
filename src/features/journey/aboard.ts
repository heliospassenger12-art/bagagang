/**
 * Ce que l'on voit « À bord » : la scène 3D d'un trajet à un instant donné. Calcul pur. L'heure, la lumière et la météo
 * sont toujours celles du trajet : personne ne les choisit, même dans l'exemple.
 */
import { journeyTimes, type Journey } from '@/domain/journey';
import { spotAt, type JourneyPoint } from '@/domain/journeyPath';
import type { CinemaScene } from '@/earth/cinema/protocol';
import { sunAt } from '@/earth/sun';

import type { RideMoment } from './useJourneys';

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
export function sceneOf(journey: Journey, track: readonly JourneyPoint[], now: number, { sun, sky }: RideMoment, coarse = false): CinemaScene {
  const { start, end } = journeyTimes(journey);
  const at = Math.max(start, Math.min(end, now));
  const { lon, lat, metres } = spotAt(track, at);
  const side = sunAt(lon, lat, at).azimuth - headingAt(track, at);
  const climb = Math.max(0, Math.min(1, (metres - LAYER[0]) / (LAYER[1] - LAYER[0])));
  const plane = journey.vehicle === 'plane';
  return {
    vehicle: journey.vehicle,
    sun: tidy(sun, coarse ? 1 : 0.1),
    sunSide: tidy(((side + 540) % 360) - 180, coarse ? 6 : 1),
    sky: sky && { clouds: tidy(sky.clouds, 0.02), rain: tidy(sky.rain, 0.02), snow: tidy(sky.snow, 0.02), fog: tidy(sky.fog, 0.02), storm: tidy(sky.storm, 0.02) },
    // Un avion ne s'arrête pas en l'air : on ne monte à bord que d'un trajet en cours (`canBoard`).
    moving: plane || (now > start && now < end && !journey.arrivedAt),
    above: !plane ? 0 : tidy(climb * climb * (3 - 2 * climb), coarse ? 0.25 : 0.02),
  };
}
