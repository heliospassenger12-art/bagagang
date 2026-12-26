/**
 * Le voyage : on s'envole dans l'espace, la Terre tourne, puis on plonge à travers les nuages
 * jusqu'à la ville. Le chemin est calculé ici, sans rien dessiner (donc testable).
 */
import type { EarthCamera } from './protocol';
import { clamp01, smooth } from './gl';

export type FullCamera = Required<EarthCamera>;

const RAD = Math.PI / 180;

/** Angle au centre de la Terre entre deux lieux, en degrés. */
export function angleBetween(a: { lon: number; lat: number }, b: { lon: number; lat: number }): number {
  const cos = Math.sin(a.lat * RAD) * Math.sin(b.lat * RAD) + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos((a.lon - b.lon) * RAD);
  return Math.acos(Math.min(1, Math.max(-1, cos))) / RAD;
}

/** Point du plus court chemin entre deux lieux ; `t` de 0 à 1. */
export function along(a: { lon: number; lat: number }, b: { lon: number; lat: number }, t: number): [number, number] {
  const angle = angleBetween(a, b) * RAD;
  if (angle < 1e-6) return [b.lon, b.lat];
  const wa = Math.sin((1 - t) * angle) / Math.sin(angle);
  const wb = Math.sin(t * angle) / Math.sin(angle);
  const x = wa * Math.cos(a.lat * RAD) * Math.cos(a.lon * RAD) + wb * Math.cos(b.lat * RAD) * Math.cos(b.lon * RAD);
  const y = wa * Math.cos(a.lat * RAD) * Math.sin(a.lon * RAD) + wb * Math.cos(b.lat * RAD) * Math.sin(b.lon * RAD);
  const z = wa * Math.sin(a.lat * RAD) + wb * Math.sin(b.lat * RAD);
  if (!Number.isFinite(x + y + z)) return t < 0.5 ? [a.lon, a.lat] : [b.lon, b.lat];
  return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
}

/** Hauteur du sommet du vol : plus c'est loin, plus on monte. */
export function topZoom(from: FullCamera, to: FullCamera): number {
  const angle = angleBetween(from, to);
  const top = angle < 0.02 ? 99 : 8.4 - Math.log2(Math.max(0.05, angle)) * 1.02;
  return Math.min(from.zoom, to.zoom, Math.max(1.5, top));
}

export function voyageLength(from: FullCamera, to: FullCamera): number {
  const top = topZoom(from, to);
  const climb = Math.max(0, from.zoom - top);
  const dive = Math.max(0, to.zoom - top);
  return Math.round(1500 + Math.min(900, climb * 110) + Math.min(2700, dive * 200) + Math.min(700, angleBetween(from, to) * 14));
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Caméra au moment `t` (0 à 1) du voyage. */
export function voyageAt(from: FullCamera, to: FullCamera, t: number): FullCamera {
  if (t >= 1) return to;
  const top = topZoom(from, to);
  const climb = from.zoom - top > 0.4 ? 0.3 : 0;
  // On tourne autour de la Terre surtout quand on est haut.
  const [lon, lat] = along(from, to, ease(clamp01((t - climb * 0.35) / (0.6 - climb * 0.35))));
  let zoom: number;
  if (t < climb) zoom = from.zoom + (top - from.zoom) * smooth(0, climb, t);
  else {
    const d = clamp01((t - Math.max(climb, 0.12)) / (1 - Math.max(climb, 0.12)));
    // Départ lent, plongeon, arrivée en douceur.
    zoom = top + (to.zoom - top) * (d < 0.5 ? 2 ** 1.4 * d ** 2.4 : 1 - 2 ** 1.6 * (1 - d) ** 2.6);
  }
  const turn = ((((to.bearing - from.bearing) % 360) + 540) % 360) - 180;
  const lift = smooth(0.62, 1, t);
  const settle = 1 - smooth(0, Math.max(0.2, climb), t);
  return {
    lon,
    lat,
    zoom,
    pitch: from.pitch * settle + to.pitch * lift,
    // Un léger virage pendant la descente.
    bearing: from.bearing + turn * smooth(0.1, 1, t) - 38 * smooth(0.45, 0.62, t) * (1 - lift),
  };
}
