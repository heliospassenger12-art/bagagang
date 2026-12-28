/**
 * La route d'un trajet en voiture ou en car : la réponse du calcul d'itinéraire de l'IGN (Géoplateforme, routes de France).
 *
 * Il ne connaît que la France : pour Luxembourg → Strasbourg, sa route commence à la frontière, douze kilomètres plus loin.
 * On relie alors la ville tout droit. Mais on ne garde pas une route qui s'arrête bien avant l'arrivée (Strasbourg → Berlin).
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { kmBetween } from './journey';
import type { PathPoint } from './journeyPath';

/** Au-delà, ce n'est pas la réponse attendue. */
const MOST_TEXT = 600_000;
/** Ce qui peut manquer entre la ville et la route, à chaque bout : quinze kilomètres, et un dixième du trajet. */
const GAP_KM = 15;
const GAP_SHARE = 0.1;
/** On garde les virages que l'on voit de loin. */
const TOLERANCE_KM = 0.06;
const MOST_POINTS = 900;
/** Brest → Nice en demande moins de la moitié ; au-delà, la réponse est tordue, et le tri occuperait le téléphone une minute. */
const MOST_STEPS = 2_000_000;

const km = (a: PathPoint, b: PathPoint) => kmBetween({ longitude: a[0], latitude: a[1] }, { longitude: b[0], latitude: b[1] });

/** « Encoded polyline » à cinq décimales : latitude, puis longitude, chacune en différence avec la précédente. */
export function decodePolyline(text: string): PathPoint[] {
  const points: PathPoint[] = [];
  let [lat, lon, at] = [0, 0, 0];
  const next = (): number => {
    let [value, shift, byte] = [0, 0, 0];
    do {
      byte = text.charCodeAt(at++) - 63;
      if (!(byte >= 0 && byte < 64) || shift > 25) return NaN;
      value |= (byte & 31) << shift;
      shift += 5;
    } while (byte >= 32);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  while (at < text.length) {
    lat += next();
    lon += next();
    if (!(Math.abs(lat) <= 85e5 && Math.abs(lon) <= 180e5)) return [];
    points.push([lon / 1e5, lat / 1e5]);
  }
  return points;
}

/** Garde les points qui comptent : ceux qui s'écartent de la ligne droite (Douglas-Peucker). Trop long : on garde ce qu'on a trouvé. */
export function simplify(points: readonly PathPoint[], toleranceKm: number): PathPoint[] {
  if (points.length < 3) return [...points];
  const wide = Math.cos((points[0][1] * Math.PI) / 180);
  // Tableaux de nombres et distances au carré : dix fois plus vite sur une longue route.
  const xs = Float64Array.from(points, ([lon]) => lon * 111.32 * wide);
  const ys = Float64Array.from(points, ([, lat]) => lat * 110.57);
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const parts: [number, number][] = [[0, points.length - 1]];
  let steps = 0;
  while (parts.length > 0 && steps < MOST_STEPS) {
    const [a, b] = parts.pop()!;
    steps += b - a;
    const ax = xs[a];
    const ay = ys[a];
    const dx = xs[b] - ax;
    const dy = ys[b] - ay;
    const length = dx * dx + dy * dy;
    let worst = -1;
    let far = toleranceKm * toleranceKm;
    for (let i = a + 1; i < b; i++) {
      const x = xs[i] - ax;
      const y = ys[i] - ay;
      const t = length > 0 ? Math.max(0, Math.min(1, (x * dx + y * dy) / length)) : 0;
      const away = (x - t * dx) ** 2 + (y - t * dy) ** 2;
      if (away > far) {
        worst = i;
        far = away;
      }
    }
    if (worst > 0) {
      keep[worst] = 1;
      parts.push([a, worst], [worst, b]);
    }
  }
  return points.filter((_, i) => keep[i] === 1);
}

/** La route, de ville à ville. `null` : le service n'en a pas, ou pas jusqu'au bout. */
export function readRoad(json: unknown, from: PathPoint, to: PathPoint): PathPoint[] | null {
  const geometry = (json as { geometry?: unknown } | null)?.geometry;
  if (typeof geometry !== 'string' || geometry.length > MOST_TEXT) return null;
  const points = decodePolyline(geometry);
  if (points.length < 2) return null;
  const most = Math.min(GAP_KM, Math.max(2, km(from, to) * GAP_SHARE));
  if (km(points[0], from) > most || km(points[points.length - 1], to) > most) return null;
  let line = simplify([from, ...points, to], TOLERANCE_KM);
  for (let tolerance = TOLERANCE_KM * 2; line.length > MOST_POINTS; tolerance *= 2) line = simplify(line, tolerance);
  return line;
}

/** Les deux villes sont-elles là où ce service connaît les routes (la France et ses bords) ? */
export function inFrance(...points: readonly PathPoint[]): boolean {
  return points.every(([lon, lat]) => lon > -5.3 && lon < 9.7 && lat > 41.2 && lat < 51.2);
}
