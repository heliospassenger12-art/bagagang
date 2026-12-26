/**
 * De la Terre à l'image : donne, en un lieu, les trois directions (est, nord, haut) et la place, telles que la carte
 * graphique les attend. Tout est calculé ici en grande précision : de près, rien ne tremble. Même calcul que `projector.ts`.
 */
import type { CustomRenderMethodInput } from 'maplibre-gl';

import { toMercator } from '../projector';

const RAD = Math.PI / 180;
export const EARTH_RADIUS = 6371008.8;
export const EARTH_AROUND = 40075016.686;

export type Vec3 = [number, number, number];
type Matrix = ArrayLike<number>;

/** Un repère posé sur la Terre : est, nord, haut (pour un mètre), puis la place. Quatre fois quatre nombres. */
export interface Base {
  axes: Float64Array;
  /** Direction de l'œil, vue de ce lieu (est, nord, haut). */
  eye: Vec3;
  /** Distance à l'œil : 1 = le centre de l'écran. */
  away: number;
  /** 1 = devant ; 0 = caché derrière la Terre, avec un passage doux au bord. */
  front: number;
}

/** Ce que voit l'œil : un rayon par point de l'image. */
export interface Rays {
  /** 1 : vu de l'espace (la Terre est ronde, rayon 1, centre à zéro) ; 0 : carte à plat (le sol est à zéro). */
  round: boolean;
  eye: Vec3;
  middle: Vec3;
  right: Vec3;
  up: Vec3;
  /** Distance de l'œil au centre de l'écran, en rayons de la Terre. */
  reach: number;
}

export class Space {
  private main: Matrix = [];
  private flat: Matrix = [];
  private plane: ArrayLike<number> = [0, 0, 0, 0];
  private globe = 0;
  private center = { lon: 0, lat: 0 };
  /** Distance de l'œil au centre de l'écran, dans l'unité de la carte. */
  private focal = 1;
  private eyeRound: Vec3 = [0, 0, 0];
  private eyeFlat: Vec3 = [0, 0, 0];

  set(args: CustomRenderMethodInput, center: { lng: number; lat: number }, height: number) {
    const data = args.defaultProjectionData;
    this.globe = data.projectionTransition;
    this.main = data.mainMatrix as unknown as Matrix;
    this.flat = this.globe > 0 ? (data.fallbackMatrix as unknown as Matrix) : this.main;
    this.plane = data.clippingPlane as unknown as ArrayLike<number>;
    this.center = { lon: center.lng, lat: center.lat };
    this.focal = (0.5 / Math.tan(args.fov / 2)) * height;
    if (this.globe > 0) this.eyeRound = eyeOf(invert(this.main));
    if (this.globe < 1) this.eyeFlat = eyeOf(invert(this.flat));
  }

  /** Vrai : la Terre est ronde à l'écran. */
  get round(): boolean {
    return this.globe > 0.5;
  }

  at(lon: number, lat: number, metres = 0): Base {
    const axes = new Float64Array(16);
    const { main, flat, plane, globe } = this;
    const cos = Math.cos(lat * RAD);
    const sinLat = Math.sin(lat * RAD);
    const sinLon = Math.sin(lon * RAD);
    const cosLon = Math.cos(lon * RAD);
    let front = 1;
    let eye: Vec3 = [0, 0, 1];
    if (globe > 0) {
      const k = 1 + metres / EARTH_RADIUS;
      const up: Vec3 = [sinLon * cos, sinLat, cosLon * cos];
      const east: Vec3 = [cosLon, 0, -sinLon];
      const north: Vec3 = [-sinLon * sinLat, cos, -cosLon * sinLat];
      spread(axes, main, east, north, up, [up[0] * k, up[1] * k, up[2] * k], 1 / EARTH_RADIUS, globe);
      const lean = up[0] * plane[0] + up[1] * plane[1] + up[2] * plane[2] + plane[3];
      const size = Math.hypot(plane[0], plane[1], plane[2]) || 1;
      // Un avion dépasse un peu de l'horizon : il s'efface au lieu de disparaître d'un coup.
      front = globe > 0.5 ? Math.max(0, Math.min(1, lean / size / 0.012 + 1 + (k - 1) * 40)) : 1;
      const to: Vec3 = [this.eyeRound[0] - up[0] * k, this.eyeRound[1] - up[1] * k, this.eyeRound[2] - up[2] * k];
      eye = unit([dot(to, east), dot(to, north), dot(to, up)]);
    }
    if (globe < 1) {
      const near = lon + 360 * Math.round((this.center.lon - lon) / 360);
      const [x, y] = toMercator(near, lat);
      const metre = 1 / (EARTH_AROUND * cos);
      const z = metres * metre;
      spread(axes, flat, [1, 0, 0], [0, -1, 0], [0, 0, 1], [x, y, z], metre, 1 - globe);
      if (globe <= 0.5) eye = unit([this.eyeFlat[0] - x, y - this.eyeFlat[1], this.eyeFlat[2] - z]);
    }
    return { axes, eye, away: axes[15] / this.focal, front: axes[15] > 0 ? front : 0 };
  }

  rays(): Rays {
    const { round } = this;
    const matrix = round ? this.main : this.flat;
    const inverse = invert(matrix);
    const eye = round ? this.eyeRound : this.eyeFlat;
    // Tous les rayons s'arrêtent à la profondeur du centre de l'écran : la même partout, ils s'ajoutent donc tout droit.
    const [x, y] = toMercator(this.center.lon, this.center.lat);
    const cos = Math.cos(this.center.lat * RAD);
    const middle: Vec3 = round ? [Math.sin(this.center.lon * RAD) * cos, Math.sin(this.center.lat * RAD), Math.cos(this.center.lon * RAD) * cos] : [x, y, 0];
    const seen = times(matrix, [middle[0], middle[1], middle[2], 1]);
    const depth = seen[2] / seen[3];
    const ray = (nx: number, ny: number): Vec3 => {
      const p = times(inverse, [nx, ny, depth, 1]);
      const d: Vec3 = [p[0] / p[3] - eye[0], p[1] / p[3] - eye[1], p[2] / p[3] - eye[2]];
      return round ? d : [d[0], -d[1], d[2]];
    };
    const straight = ray(0, 0);
    const toRight = ray(1, 0);
    const toUp = ray(0, 1);
    // À plat, l'unité devient le rayon de la Terre et le sol passe à zéro.
    const unitSize = round ? 1 : (EARTH_AROUND * cos) / EARTH_RADIUS;
    return {
      round,
      eye: round ? eye : [0, 0, eye[2] * unitSize],
      middle: straight,
      right: [toRight[0] - straight[0], toRight[1] - straight[1], toRight[2] - straight[2]],
      up: [toUp[0] - straight[0], toUp[1] - straight[1], toUp[2] - straight[2]],
      reach: Math.hypot(middle[0] - eye[0], middle[1] - eye[1], middle[2] - eye[2]) * unitSize,
    };
  }

  /** Une direction donnée au sol (est, nord, haut), dans les axes de `rays()`. */
  outward([east, north, up]: Vec3, lon: number, lat: number): Vec3 {
    if (!this.round) return [east, north, up];
    const cos = Math.cos(lat * RAD);
    const sinLat = Math.sin(lat * RAD);
    const sinLon = Math.sin(lon * RAD);
    const cosLon = Math.cos(lon * RAD);
    return [
      east * cosLon - north * sinLon * sinLat + up * sinLon * cos,
      north * cos + up * sinLat,
      -east * sinLon - north * cosLon * sinLat + up * cosLon * cos,
    ];
  }
}

/**
 * Le même repère, basculé vers nous de `angle` degrés autour de l'horizontale de l'écran (`bearing` : ce qui est en haut).
 * Vu pile du dessus, un train ne serait qu'un toit : ainsi, il se montre de trois quarts, sur une carte restée à plat.
 */
export function leaned(base: Base, angle: number, bearing: number): Base {
  const [c, s] = [Math.cos(angle * RAD), Math.sin(angle * RAD)];
  const [e, n] = [Math.sin(bearing * RAD), Math.cos(bearing * RAD)];
  const turned: readonly Vec3[] = [
    [n * n + e * e * c, (c - 1) * e * n, -e * s],
    [(c - 1) * e * n, e * e + n * n * c, -n * s],
    [e * s, n * s, c],
  ];
  const axes = new Float64Array(base.axes);
  for (const [column, v] of turned.entries()) {
    for (let i = 0; i < 4; i++) axes[column * 4 + i] = base.axes[i] * v[0] + base.axes[4 + i] * v[1] + base.axes[8 + i] * v[2];
  }
  return { ...base, axes, eye: [dot(turned[0], base.eye), dot(turned[1], base.eye), dot(turned[2], base.eye)] };
}

/** Ajoute à `axes` le repère vu par une matrice, avec son poids (globe et carte à plat se mélangent pendant le passage). */
function spread(axes: Float64Array, m: Matrix, east: Vec3, north: Vec3, up: Vec3, place: Vec3, metre: number, weight: number) {
  for (const [column, v] of [east, north, up].entries()) {
    for (let i = 0; i < 4; i++) axes[column * 4 + i] += (m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2]) * metre * weight;
  }
  for (let i = 0; i < 4; i++) axes[12 + i] += (m[i] * place[0] + m[4 + i] * place[1] + m[8 + i] * place[2] + m[12 + i]) * weight;
}

function times(m: Matrix, v: readonly number[]): number[] {
  return [0, 1, 2, 3].map((i) => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2] + m[12 + i] * v[3]);
}

/** L'œil : le seul point que la matrice envoie à la fois au milieu et à distance nulle. */
function eyeOf(inverse: Matrix): Vec3 {
  const p = times(inverse, [0, 0, 1, 0]);
  return [p[0] / p[3], p[1] / p[3], p[2] / p[3]];
}

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function unit(v: Vec3): Vec3 {
  const size = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / size, v[1] / size, v[2] / size];
}

export function invert(m: Matrix): number[] {
  const b = [
    m[0] * m[5] - m[1] * m[4], m[0] * m[6] - m[2] * m[4], m[0] * m[7] - m[3] * m[4], m[1] * m[6] - m[2] * m[5], m[1] * m[7] - m[3] * m[5], m[2] * m[7] - m[3] * m[6],
    m[8] * m[13] - m[9] * m[12], m[8] * m[14] - m[10] * m[12], m[8] * m[15] - m[11] * m[12], m[9] * m[14] - m[10] * m[13], m[9] * m[15] - m[11] * m[13], m[10] * m[15] - m[11] * m[14],
  ];
  const det = b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6];
  const k = det ? 1 / det : 0;
  return [
    (m[5] * b[11] - m[6] * b[10] + m[7] * b[9]) * k, (m[2] * b[10] - m[1] * b[11] - m[3] * b[9]) * k, (m[13] * b[5] - m[14] * b[4] + m[15] * b[3]) * k, (m[10] * b[4] - m[9] * b[5] - m[11] * b[3]) * k,
    (m[6] * b[8] - m[4] * b[11] - m[7] * b[7]) * k, (m[0] * b[11] - m[2] * b[8] + m[3] * b[7]) * k, (m[14] * b[2] - m[12] * b[5] - m[15] * b[1]) * k, (m[8] * b[5] - m[10] * b[2] + m[11] * b[1]) * k,
    (m[4] * b[10] - m[5] * b[8] + m[7] * b[6]) * k, (m[1] * b[8] - m[0] * b[10] - m[3] * b[6]) * k, (m[12] * b[4] - m[13] * b[2] + m[15] * b[0]) * k, (m[9] * b[2] - m[8] * b[4] - m[11] * b[0]) * k,
    (m[5] * b[7] - m[4] * b[9] - m[6] * b[6]) * k, (m[0] * b[9] - m[1] * b[7] + m[2] * b[6]) * k, (m[13] * b[1] - m[12] * b[3] - m[14] * b[0]) * k, (m[8] * b[3] - m[9] * b[1] + m[10] * b[0]) * k,
  ];
}
