import { boxInFrame } from '../frame';
import type { TileRef } from './build';

/** Hauteur du sol sous un morceau, en mètres : la plus basse et la plus haute. */
export type Ground = readonly [low: number, high: number];

/** De quoi contenir un immeuble posé sur le sol, en mètres. */
const TALL = 90;

/**
 * Distance à la caméra du bord le plus proche d'un morceau (1 = le centre de l'écran), ou `null` s'il est hors de
 * l'image. `wx`, `wy` : le centre de la carte (0 à 1) ; `metre` : un mètre dans ces unités. Le sol compte : jugée au
 * niveau de la mer, une station à 2 100 m paraît derrière la caméra.
 */
export function sightOf(main: ArrayLike<number>, { z, x, y }: TileRef, [low, high]: Ground, wx: number, wy: number, metre: number): number | null {
  const n = 2 ** z;
  let code = 31;
  for (let i = 0; i < 8; i++) {
    const px = (x + (i & 1)) / n;
    const py = (y + ((i >> 1) & 1)) / n;
    const pz = (i & 4 ? high + TALL : low) * metre;
    const cx = main[0] * px + main[4] * py + main[8] * pz + main[12];
    const cy = main[1] * px + main[5] * py + main[9] * pz + main[13];
    const cw = main[3] * px + main[7] * py + main[11] * pz + main[15];
    code &= (cx < -cw ? 1 : 0) | (cx > cw ? 2 : 0) | (cy < -cw ? 4 : 0) | (cy > cw ? 8 : 0) | (cw < 0 ? 16 : 0);
  }
  if (code) return null;
  // Pas le milieu du morceau : de près, il est loin devant alors qu'on se tient sur son bord.
  const px = Math.min((x + 1) / n, Math.max(x / n, wx));
  const py = Math.min((y + 1) / n, Math.max(y / n, wy));
  return main[3] * px + main[7] * py + main[11] * ((low + high) / 2) * metre + main[15];
}

/**
 * Une case d'immeubles touche-t-elle l'image ? `box` : voir `BOX` ; `matrix` : du morceau (unités, mètres) vers l'écran ;
 * `cast` : l'ombre portée par un mètre de haut, qui peut entrer dans l'image alors que l'immeuble est dehors.
 */
export function boxSeen(matrix: ArrayLike<number>, box: ArrayLike<number>, at: number, [low, high]: Ground, cast: readonly [number, number] = [0, 0]): boolean {
  const [left, top, right, bottom, peak] = [box[at], box[at + 1], box[at + 2], box[at + 3], box[at + 4] / 10];
  if (left > right) return false;
  const [x, y] = [cast[0] * peak, cast[1] * peak];
  return boxInFrame(matrix, left + Math.min(0, x), top + Math.min(0, y), low, right + Math.max(0, x), bottom + Math.max(0, y), high + peak + 1);
}
