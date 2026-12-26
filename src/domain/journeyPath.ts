/**
 * Le chemin daté d'un trajet partagé : où est le véhicule à chaque instant, calculé d'après les horaires.
 *
 * Un avion suit le plus court chemin autour de la Terre, avec sa montée et sa descente ; un train suit les vrais rails
 * quand on les connaît (`path`). Sans tracé connu, on relie les deux villes par une courbe, et l'écran le dit.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { instantOf, journeyTimes, kmBetween, type Journey, type JourneyPlace } from './journey';

/** Longitude, latitude, hauteur au-dessus du sol (mètres), instant (ms) : ce qu'attend le moteur de la Terre. */
export type JourneyPoint = readonly [lon: number, lat: number, metres: number, at: number];
export type PathPoint = readonly [lon: number, lat: number];

const RAD = Math.PI / 180;
const STEPS = 96;

/** Le plus court chemin autour de la Terre ; `share` : 0 au départ, 1 à l'arrivée. */
export function alongEarth(from: Pick<JourneyPlace, 'latitude' | 'longitude'>, to: Pick<JourneyPlace, 'latitude' | 'longitude'>, share: number): PathPoint {
  const [x1, y1, x2, y2] = [from.longitude * RAD, from.latitude * RAD, to.longitude * RAD, to.latitude * RAD];
  const angle = Math.max(1e-9, kmBetween(from, to) / 6371);
  const p = Math.sin((1 - share) * angle) / Math.sin(angle);
  const q = Math.sin(share * angle) / Math.sin(angle);
  const x = p * Math.cos(y1) * Math.cos(x1) + q * Math.cos(y2) * Math.cos(x2);
  const y = p * Math.cos(y1) * Math.sin(x1) + q * Math.cos(y2) * Math.sin(x2);
  const z = p * Math.sin(y1) + q * Math.sin(y2);
  return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
}

/** Une courbe souple entre deux villes, quand on ne connaît ni la route ni les rails. */
function softCurve(from: JourneyPlace, to: JourneyPlace, share: number): PathPoint {
  const [lon, lat] = alongEarth(from, to, share);
  const bend = Math.sin(Math.PI * share) * 0.05 + Math.sin(3 * Math.PI * share) * 0.012;
  const wide = Math.max(0.2, Math.cos(lat * RAD));
  return [lon - ((to.latitude - from.latitude) * bend) / wide, lat + (to.longitude - from.longitude) * wide * bend];
}

const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

/** Altitude de croisière : un petit saut de puce ne monte pas aussi haut qu'une traversée. */
export const cruise = (km: number) => 4500 + 6700 * smooth((km - 150) / 900);

/** Le vol minute par minute : il roule, monte, avance, descend, roule encore. */
function flightTrack(journey: Journey): JourneyPoint[] {
  const { from, to } = journey;
  const minutes = (Date.parse(journey.arrivesAt) - Date.parse(journey.departsAt)) / 60_000;
  const [taxiOut, taxiIn] = [Math.min(10, minutes * 0.1), Math.min(6, minutes * 0.06)];
  const flying = minutes - taxiOut - taxiIn;
  const [climb, descent] = [Math.min(24, flying * 0.32), Math.min(26, flying * 0.34)];
  const top = cruise(kmBetween(from, to));
  const height = (t: number) => Math.min(smooth(t / climb), smooth((flying - t) / descent));
  const speed = (t: number) => 0.34 + 0.66 * Math.min(1, t / climb, (flying - t) / descent);
  const far = [0];
  for (let i = 1; i <= STEPS; i++) far.push(far[i - 1] + speed(((i - 0.5) / STEPS) * flying));
  const track: JourneyPoint[] = [[from.longitude, from.latitude, 0, instantOf(journey, 0)]];
  for (let i = 0; i <= STEPS; i++) {
    const t = (i / STEPS) * flying;
    const [lon, lat] = alongEarth(from, to, far[i] / far[STEPS]);
    track.push([lon, lat, Math.round(top * height(t)), instantOf(journey, (taxiOut + t) / minutes)]);
  }
  track.push([to.longitude, to.latitude, 0, instantOf(journey, 1)]);
  return track;
}

/** Le tracé donné part de l'origine et finit à l'arrivée ; sinon, une courbe. */
export function journeyLine(journey: Journey, path?: readonly PathPoint[] | null): PathPoint[] {
  if (path && path.length > 1) return [...path];
  const curve = journey.vehicle === 'plane' ? alongEarth : softCurve;
  return Array.from({ length: STEPS + 1 }, (_, i) => curve(journey.from, journey.to, i / STEPS));
}

/**
 * Le chemin daté du véhicule. `path` : les rails ou la route, s'ils sont connus ; `seconds` : le temps qu'il faut pour en
 * atteindre chaque point (un train traverse la ville au pas et file en pleine campagne).
 */
export function journeyTrack(journey: Journey, path?: readonly PathPoint[] | null, seconds?: readonly number[] | null): JourneyPoint[] {
  if (journey.vehicle === 'plane') return flightTrack(journey);
  const line = journeyLine(journey, path);
  const far = [0];
  const at = ([longitude, latitude]: PathPoint) => ({ latitude, longitude });
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + kmBetween(at(line[i - 1]), at(line[i])));
  const paced = seconds?.length === line.length && seconds[seconds.length - 1] > 0 ? seconds : far;
  const whole = paced[paced.length - 1] || 1;
  return line.map(([lon, lat], i) => [lon, lat, 0, instantOf(journey, timeShare(paced[i] / whole))]);
}

/** Un départ et une arrivée en douceur : le premier et le dernier vingtième se font deux fois plus lentement. */
const EASE = 0.05;
export function timeShare(distance: number): number {
  const slow = 2 * EASE;
  const full = 1 + 2 * EASE;
  if (distance <= EASE) return (distance * 2) / full;
  if (distance >= 1 - EASE) return 1 - ((1 - distance) * 2) / full;
  return (slow + (distance - EASE)) / full;
}

export interface JourneySpot {
  lon: number;
  lat: number;
  metres: number;
}

/** Où il est à cet instant : il attend au départ, il s'arrête à l'arrivée. */
export function spotAt(track: readonly JourneyPoint[], now: number): JourneySpot {
  const next = track.findIndex((point) => point[3] > now);
  const [a, b] = next === 0 ? [track[0], track[0]] : next < 0 ? [track[track.length - 1], track[track.length - 1]] : [track[next - 1], track[next]];
  const gap = b[3] - a[3];
  const t = gap > 0 ? (now - a[3]) / gap : 0;
  // De l'autre côté du Pacifique, la longitude continue au lieu de sauter de 180 à −180.
  const turn = Math.round((a[0] - b[0]) / 360) * 360;
  const lon = a[0] + (b[0] + turn - a[0]) * t;
  return { lon: lon - Math.round(lon / 360) * 360, lat: a[1] + (b[1] - a[1]) * t, metres: a[2] + (b[2] - a[2]) * t };
}

/** Un avion roule encore, ou déjà, sur la piste. */
export function onGround(journey: Journey, now: number): boolean {
  if (journey.vehicle !== 'plane') return true;
  const { start, end } = journeyTimes(journey);
  return now <= start || now >= end || spotAt(journeyTrack(journey), now).metres < 60;
}
