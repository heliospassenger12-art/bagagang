/**
 * Le coin du monde que l'on regarde sur le radar (avions, trains) : ce qu'il faut montrer autour, et compter dedans.
 *
 * Fichier PUR (aucun import React ni Expo).
 */

/** Où l'on regarde. `spanKm` : largeur de l'écran sur la Terre ; `tall` : sa hauteur, pour une largeur de 1. */
export interface RadarView {
  lon: number;
  lat: number;
  zoom: number;
  spanKm: number;
  tall: number;
}

const KM_PER_DEGREE = 111.195;

/** Autour du milieu de l'écran, coins compris, avec de l'avance : on fait glisser la carte sans découvrir de vide. */
export const reachKm = ({ spanKm, tall }: RadarView): number => Math.max(20, spanKm * Math.hypot(1, tall) * 0.62);

/** Vrai si ce point est à l'écran (carte vue du dessus, le nord en haut). */
export function onScreen({ lon, lat }: { lon: number; lat: number }, view: RadarView): boolean {
  const around = ((((lon - view.lon) % 360) + 540) % 360) - 180;
  const east = Math.abs(around) * KM_PER_DEGREE * Math.cos((view.lat * Math.PI) / 180);
  const north = Math.abs(lat - view.lat) * KM_PER_DEGREE;
  return east <= view.spanKm / 2 && north <= (view.spanKm * view.tall) / 2;
}

/** Une carte qui bouge sans arrêt n'a pas à tout refaire à chaque image. */
const FAR = 0.3;
const ZOOMED = 0.6;

/** La vue à garder : la nouvelle si la carte s'est posée, ou si elle est déjà loin de l'ancienne. */
export function nextView(before: RadarView | null, next: RadarView, settled: boolean): RadarView {
  if (!before) return next;
  const east = (next.lon - before.lon) * Math.cos((next.lat * Math.PI) / 180);
  const moved = (Math.hypot(east, next.lat - before.lat) * KM_PER_DEGREE) / reachKm(before);
  const zoomed = Math.abs(next.zoom - before.zoom);
  if (moved > FAR || zoomed > ZOOMED || next.tall !== before.tall) return next;
  return settled && (moved > 0.01 || zoomed > 0.01) ? next : before;
}
