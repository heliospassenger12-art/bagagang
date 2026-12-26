/**
 * Les véhicules en 3D, en peu de facettes comme la ville. Dimensions réelles en mètres : `x` vers l'avant,
 * `y` vers la droite, `z` vers le haut. Une rame est faite de plusieurs caisses, posées une à une sur les rails.
 */
import type { EarthVehicle } from '../protocol';

/** Matière de chaque face : la carte graphique y met la couleur du jour ou de la nuit. */
export const PART = { body: 0, skirt: 1, glass: 2, trim: 3, dark: 4, front: 5, tail: 6, sign: 7 } as const;
export const PARTS = 8;
/** `x, y, z, nx, ny, nz, matière`. */
export const MODEL_STRIDE = 28;

type Point = readonly [number, number, number];
/** Coupe de la moitié droite d'une caisse, du bas vers le haut : `[demi-largeur, hauteur]`. */
interface Ring {
  x: number;
  side: readonly (readonly [number, number])[];
}

class Builder {
  readonly out: number[] = [];

  /** Face à quatre coins ; sa normale s'éloigne du cœur du véhicule. */
  quad(a: Point, b: Point, c: Point, d: Point, part: number) {
    this.triangle(a, b, c, part);
    this.triangle(a, c, d, part);
  }

  triangle(a: Point, b: Point, c: Point, part: number) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const size = Math.hypot(n[0], n[1], n[2]);
    if (size < 1e-6) return;
    const middle = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3 - 1.5];
    // Le cœur est un trait qui court dans la longueur : seule une face d'extrémité regarde vers l'avant ou l'arrière.
    const out = n[1] * middle[1] + n[2] * middle[2] + (Math.abs(n[0]) / size > 0.7 ? n[0] * middle[0] * 9 : 0);
    const k = (out < 0 ? -1 : 1) / size;
    for (const p of [a, b, c]) this.out.push(p[0], p[1], p[2], n[0] * k, n[1] * k, n[2] * k, part);
  }

  box([x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], [z0, z1]: readonly [number, number], part: number) {
    const from = this.out.length;
    const p = (x: number, y: number, z: number): Point => [x, y, z];
    this.quad(p(x0, y0, z1), p(x1, y0, z1), p(x1, y1, z1), p(x0, y1, z1), part);
    this.quad(p(x0, y0, z0), p(x1, y0, z0), p(x1, y0, z1), p(x0, y0, z1), part);
    this.quad(p(x0, y1, z0), p(x1, y1, z0), p(x1, y1, z1), p(x0, y1, z1), part);
    this.quad(p(x0, y0, z0), p(x0, y1, z0), p(x0, y1, z1), p(x0, y0, z1), part);
    this.quad(p(x1, y0, z0), p(x1, y1, z0), p(x1, y1, z1), p(x1, y0, z1), part);
    // Normales vers l'extérieur de CETTE boîte, pas du véhicule.
    const middle = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    for (let i = from; i < this.out.length; i += 21) {
      const center = [0, 1, 2].map((k) => (this.out[i + k] + this.out[i + 7 + k] + this.out[i + 14 + k]) / 3 - middle[k]);
      const facing = center[0] * this.out[i + 3] + center[1] * this.out[i + 4] + center[2] * this.out[i + 5];
      if (facing < 0) for (let v = 0; v < 3; v++) for (let k = 3; k < 6; k++) this.out[i + v * 7 + k] *= -1;
    }
  }

  /** Coque : relie des coupes d'avant en arrière. `parts[segment][bande]`, la dernière bande est le toit. */
  shell(rings: readonly Ring[], parts: readonly (readonly number[])[]) {
    const whole = rings.map(({ x, side }) => ({ x, right: side, count: side.length }));
    for (let i = 0; i + 1 < whole.length; i++) {
      const a = whole[i];
      const b = whole[i + 1];
      const bands = a.count - 1;
      for (let k = 0; k < bands; k++) {
        for (const hand of [1, -1]) {
          const at = (ring: typeof a, j: number): Point => [ring.x, ring.right[j][0] * hand, ring.right[j][1]];
          this.quad(at(a, k), at(b, k), at(b, k + 1), at(a, k + 1), parts[i][k]);
        }
      }
      const top = (ring: typeof a, hand: number): Point => [ring.x, ring.right[ring.count - 1][0] * hand, ring.right[ring.count - 1][1]];
      this.quad(top(a, 1), top(b, 1), top(b, -1), top(a, -1), parts[i][bands]);
    }
    for (const ring of [whole[0], whole[whole.length - 1]]) this.cap(ring.x, ring.right, PART.body);
  }

  /** Ferme une extrémité. */
  cap(x: number, side: readonly (readonly [number, number])[], part: number) {
    for (let k = 0; k + 1 < side.length; k++) this.quad([x, side[k][0], side[k][1]], [x, -side[k][0], side[k][1]], [x, -side[k + 1][0], side[k + 1][1]], [x, side[k + 1][0], side[k + 1][1]], part);
  }

  /** Vitres des deux côtés, posées à fleur de caisse. */
  panes(from: number, to: number, count: number, gap: number, half: number, [z0, z1]: readonly [number, number], doors: readonly number[] = [], floor = 0.5) {
    const width = (from - to - gap * (count - 1)) / count;
    for (let i = 0; i < count; i++) {
      const x1 = from - i * (width + gap);
      const x0 = x1 - width;
      for (const hand of [1, -1]) {
        const low = doors.includes(i) && hand === 1 ? floor : z0;
        const y = (half + 0.03) * hand;
        this.quad([x0, y, low], [x1, y, low], [x1, y, z1], [x0, y, z1], PART.glass);
      }
    }
  }

  wheels(places: readonly number[], half: number, radius = 0.5) {
    for (const x of places) for (const hand of [1, -1]) this.box([x - radius, x + radius], hand > 0 ? [half - 0.2, half + 0.05] : [-half - 0.05, -half + 0.2], [0, radius * 1.85], PART.dark);
  }

  get mesh(): Float32Array<ArrayBuffer> {
    return Float32Array.from(this.out);
  }
}

const { body, skirt, glass, trim, dark, front, tail, sign } = PART;

function bus(): Float32Array<ArrayBuffer> {
  const b = new Builder();
  const ring = (x: number, half: number, top: number): Ring => ({ x, side: [[half, 0.32], [half, 0.95], [half, top - 0.32], [half - 0.3, top]] });
  b.shell([ring(6, 1.08, 2.86), ring(5.55, 1.26, 3.05), ring(-5.75, 1.26, 3.05), ring(-6, 1.14, 2.92)], Array.from({ length: 3 }, () => [skirt, body, body, body]));
  // Pare-brise, girouette et vitre arrière.
  b.quad([6.04, -0.98, 1.05], [6.04, 0.98, 1.05], [6.04, 0.98, 2.42], [6.04, -0.98, 2.42], glass);
  b.quad([6.05, -0.72, 2.5], [6.05, 0.72, 2.5], [6.05, 0.72, 2.76], [6.05, -0.72, 2.76], sign);
  b.quad([-6.04, -0.9, 1.5], [-6.04, 0.9, 1.5], [-6.04, 0.9, 2.5], [-6.04, -0.9, 2.5], glass);
  b.panes(5.35, -5.5, 6, 0.16, 1.26, [1.42, 2.52], [0, 3], 0.5);
  for (const y of [-0.86, 0.52]) {
    b.box([5.9, 6.08], [y, y + 0.34], [0.58, 0.84], front);
    b.box([-6.08, -5.9], [y, y + 0.34], [0.7, 1.05], tail);
  }
  b.wheels([3.7, -3.1], 1.26);
  b.box([-3.4, -0.4], [-0.72, 0.72], [3.05, 3.4], trim);
  b.box([1.4, 2.3], [-0.5, 0.5], [3.05, 3.2], trim);
  return b.mesh;
}

interface Rail {
  half: number;
  top: number;
  /** Longueur du nez effilé, puis des caisses. */
  nose: number;
  head: number;
  car: number;
}

const wall = ({ half, top }: Rail): Ring['side'] => [[half, 0.3], [half, 0.95], [half, top - 0.5], [half - 0.28, top]];
/** Soufflet entre deux caisses. */
const JOINT = 0.55;

/** Caisse de tête (`tail` : la même à l'arrière de la rame, tournée, feux rouges). */
function head(rail: Rail, isTail: boolean): Float32Array<ArrayBuffer> {
  const b = new Builder();
  const { half, top, nose, head: length } = rail;
  const tip = length / 2;
  const k = half / 1.2;
  b.shell(
    [
      { x: tip, side: [[0.5 * k, 0.45], [0.68 * k, 0.8], [0.7 * k, 1.1], [0.5 * k, 1.28]] },
      { x: tip - nose * 0.22, side: [[0.96 * k, 0.34], [1.06 * k, 0.9], [1.04 * k, 1.4], [0.8 * k, 1.62]] },
      { x: tip - nose, side: wall(rail) },
      { x: -tip, side: wall(rail) },
    ],
    [[skirt, body, body, body], [skirt, body, glass, glass], [skirt, body, body, body]],
  );
  for (const y of [-0.5 * k, 0.24 * k]) b.box([tip - 0.1, tip + 0.05], [y, y + 0.26 * k], [0.72, 0.94], isTail ? tail : front);
  b.panes(tip - nose - 0.25, -tip + 0.35, Math.max(2, Math.round((length - nose) / 1.7)), 0.18, half, [1.3, top - 0.62], [1], 0.45);
  b.box([-tip + 0.7, tip - nose - 0.9], [-half * 0.55, half * 0.55], [top, top + 0.3], trim);
  b.wheels([-tip + 1.6], half, 0.36);
  if (!isTail) b.box([-tip - JOINT, -tip], [-half + 0.14, half - 0.14], [0.45, top - 0.2], dark);
  else mirror(b.out);
  return b.mesh;
}

/** Retourne un modèle bout pour bout. */
function mirror(out: number[]) {
  for (let i = 0; i < out.length; i += 7) for (const k of [0, 1, 3, 4]) out[i + k] *= -1;
}

function car(rail: Rail, raised: boolean): Float32Array<ArrayBuffer> {
  const b = new Builder();
  const { half, top, car: length } = rail;
  const end = length / 2;
  b.shell([{ x: end, side: wall(rail) }, { x: -end, side: wall(rail) }], [[skirt, body, body, body]]);
  b.panes(end - 0.3, -end + 0.3, Math.max(3, Math.round(length / 1.8)), 0.18, half, [1.3, top - 0.62], [1], 0.45);
  if (raised) b.box([-end * 0.6, end * 0.6], [-half * 0.6, half * 0.6], [top, top + 0.34], trim);
  b.wheels([0], half, 0.36);
  b.box([-end - JOINT, -end], [-half + 0.14, half - 0.14], [0.45, top - 0.2], dark);
  return b.mesh;
}

function boat(): Float32Array<ArrayBuffer> {
  const b = new Builder();
  const ring = (x: number, half: number, deck: number): Ring => ({ x, side: [[half * 0.7, -0.2], [half * 0.94, 0.55], [half, deck], [half - 0.16, deck + 0.02]] });
  b.shell([ring(9.6, 0.25, 1.75), ring(7.2, 1.7, 1.55), ring(3.5, 2.55, 1.35), ring(-8.6, 2.6, 1.3), ring(-9.2, 2.3, 1.3)], Array.from({ length: 4 }, () => [trim, body, body, trim]));
  // Cabine blanche, bandeau vitré, toit à la couleur de la ligne.
  b.box([-6.4, 4.2], [-1.95, 1.95], [1.3, 3.5], trim);
  b.panes(4, -6.2, 7, 0.16, 1.95, [1.95, 3.05]);
  b.quad([4.24, -1.7, 1.95], [4.24, 1.7, 1.95], [4.24, 1.7, 3.05], [4.24, -1.7, 3.05], glass);
  b.box([-6.9, 4.7], [-2.15, 2.15], [3.5, 3.72], body);
  b.box([-3.6, -1.6], [-0.7, 0.7], [3.72, 4.15], trim);
  b.box([-5.05, -4.9], [-0.07, 0.07], [3.72, 5.6], dark);
  b.quad([-5, 0.02, 5.55], [-6.1, 0.02, 5.4], [-6.1, 0.02, 4.9], [-5, 0.02, 4.85], front);
  return b.mesh;
}

const TRAM: Rail = { half: 1.2, top: 3.35, nose: 2.5, head: 7.6, car: 6.2 };
const METRO: Rail = { half: 1.3, top: 3.45, nose: 1.5, head: 12.5, car: 12.5 };
const TRAIN: Rail = { half: 1.45, top: 4, nose: 3.4, head: 18, car: 17 };

/** Une caisse d'un véhicule : son modèle, sa longueur, et où commence son avant derrière la tête. */
export interface Coach {
  model: string;
  back: number;
  length: number;
}

function rake(name: string, rail: Rail, cars: number): Coach[] {
  const out: Coach[] = [{ model: `${name}-head`, back: 0, length: rail.head }];
  let back = rail.head + JOINT;
  for (let i = 0; i < cars; i++) {
    out.push({ model: `${name}-${i % 2 ? 'low' : 'car'}`, back, length: rail.car });
    back += rail.car + JOINT;
  }
  out.push({ model: `${name}-tail`, back, length: rail.head });
  return out;
}

export const COACHES: Record<EarthVehicle['kind'], readonly Coach[]> = {
  bus: [{ model: 'bus', back: 0, length: 12 }],
  tram: rake('tram', TRAM, 3),
  metro: rake('metro', METRO, 2),
  train: rake('train', TRAIN, 2),
  boat: [{ model: 'boat', back: 0, length: 18 }],
};
/** Hauteur du toit, d'où part la tige de la plaque. */
export const ROOF: Record<EarthVehicle['kind'], number> = { bus: 3.3, tram: 3.6, metro: 3.7, train: 4.3, boat: 4 };
/** Largeur au sol, pour l'ombre et les phares. */
export const WIDTH: Record<EarthVehicle['kind'], number> = { bus: 2.6, tram: 2.5, metro: 2.7, train: 3, boat: 5.2 };
export const lengthOf = (kind: EarthVehicle['kind']) => {
  const last = COACHES[kind][COACHES[kind].length - 1];
  return last.back + last.length;
};

export function buildModels(): Map<string, Float32Array<ArrayBuffer>> {
  const out = new Map<string, Float32Array<ArrayBuffer>>([['bus', bus()], ['boat', boat()]]);
  for (const [name, rail] of [['tram', TRAM], ['metro', METRO], ['train', TRAIN]] as const) {
    out.set(`${name}-head`, head(rail, false));
    out.set(`${name}-tail`, head(rail, true));
    out.set(`${name}-car`, car(rail, true));
    out.set(`${name}-low`, car(rail, false));
  }
  return out;
}
