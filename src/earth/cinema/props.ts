/** Les petites choses du décor, construites par le calcul : sapins, arbres ronds, buissons, herbes, maisons, bornes, traverses. */
import { chance, type ThingKind } from './ground';
import { mix, unit, type Vec3 } from './math';

/** Place, normale, ombre naturelle (0 = au creux), matière. */
export const PROP_NUMBERS = 8;
const MATTER = { trunk: 0, leaf: 1, wall: 2, roof: 3, glass: 4, mark: 5, wood: 6 } as const;

export interface Prop {
  points: Float32Array;
  order: Uint16Array;
}

class Builder {
  private readonly points: number[] = [];
  private readonly order: number[] = [];

  point(at: Vec3, normal: Vec3, open: number, matter: number): number {
    this.points.push(...at, ...unit(normal), open, matter);
    return this.points.length / PROP_NUMBERS - 1;
  }

  face(a: number, b: number, c: number) {
    this.order.push(a, b, c);
  }

  quad(corners: readonly [Vec3, Vec3, Vec3, Vec3], normal: Vec3, matter: number, open: readonly number[] = [1, 1, 1, 1]) {
    const [a, b, c, d] = corners.map((at, i) => this.point(at, normal, open[i], matter));
    this.order.push(a, b, c, a, c, d);
  }

  box([x0, y0, z0]: Vec3, [x1, y1, z1]: Vec3, matter: number, foot = 0.5) {
    const o = [foot, foot, 1, 1];
    this.quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], matter, o);
    this.quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], matter, o);
    this.quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], matter, o);
    this.quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], matter, o);
    this.quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], matter);
  }

  trunk(radius: number, top: number, sides: number) {
    const rings = [0, 1].map((t) =>
      Array.from({ length: sides + 1 }, (_, i) => {
        const a = (i / sides) * Math.PI * 2;
        const r = radius * (1 - 0.35 * t);
        return this.point([Math.cos(a) * r, t * top, Math.sin(a) * r], [Math.cos(a), 0.1, Math.sin(a)], 0.55 + 0.1 * t, MATTER.trunk);
      }),
    );
    for (let i = 0; i < sides; i++) this.order.push(rings[0][i], rings[1][i], rings[0][i + 1], rings[0][i + 1], rings[1][i], rings[1][i + 1]);
  }

  /** Une boule de feuillage un peu cabossée. */
  blob(center: Vec3, radius: Vec3, rings: number, sides: number, seed: number) {
    const rows: number[][] = [];
    for (let r = 0; r <= rings; r++) {
      const h = (r / rings) * Math.PI;
      const row: number[] = [];
      for (let s = 0; s <= sides; s++) {
        const a = ((s % sides) / sides) * Math.PI * 2 + r * 0.4;
        const n: Vec3 = [Math.sin(h) * Math.cos(a), Math.cos(h), Math.sin(h) * Math.sin(a)];
        const wide = r === 0 || r === rings ? 1 : 0.86 + 0.3 * chance((s % sides) + seed * 31, r + seed);
        const at: Vec3 = [center[0] + n[0] * radius[0] * wide, center[1] + n[1] * radius[1] * wide, center[2] + n[2] * radius[2] * wide];
        // Vers l'extérieur de l'arbre entier : la lumière glisse d'une boule à l'autre.
        const open = Math.min(1, 0.34 + 0.4 * (n[1] * 0.5 + 0.5) + 0.63 * Math.hypot(at[0], at[2]));
        row.push(this.point(at, [n[0] + at[0] * 0.8, n[1] + 0.15, n[2] + at[2] * 0.8], open, MATTER.leaf));
      }
      rows.push(row);
    }
    for (let r = 0; r < rings; r++) for (let s = 0; s < sides; s++) this.order.push(rows[r][s], rows[r][s + 1], rows[r + 1][s], rows[r + 1][s], rows[r][s + 1], rows[r + 1][s + 1]);
  }

  build(): Prop {
    return { points: Float32Array.from(this.points), order: Uint16Array.from(this.order) };
  }
}

/** Un sapin : des jupes de branches qui retombent. Hauteur 1. */
function fir(tiers: number, sides: number): Prop {
  const b = new Builder();
  b.trunk(0.028, 0.3, 5);
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const wide = mix(0.27, 0.075, Math.pow(t, 0.85));
    const foot = mix(0.13, 0.8, t);
    const tip = b.point([0, Math.min(1, foot + mix(0.36, 0.21, t)), 0], [0, 1, 0], mix(0.42, 1, t), MATTER.leaf);
    const under = b.point([0, foot + 0.05, 0], [0, -1, 0], 0.12, MATTER.leaf);
    const ring: number[] = [];
    const points = sides * 2;
    for (let s = 0; s <= points; s++) {
      const a = ((s % points) / points) * Math.PI * 2 + i * 0.7;
      const out = s % 2 === 0;
      const r = wide * (out ? 1 + 0.16 * (chance(s % points, i) - 0.5) : 0.66);
      ring.push(b.point([Math.cos(a) * r, foot + (out ? -0.014 : 0.032), Math.sin(a) * r], [Math.cos(a), out ? 0.62 : 0.4, Math.sin(a)], out ? 1 : 0.52, MATTER.leaf));
    }
    for (let s = 0; s < points; s++) {
      b.face(tip, ring[s + 1], ring[s]);
      b.face(under, ring[s], ring[s + 1]);
    }
  }
  return b.build();
}

function round(fine: boolean): Prop {
  const b = new Builder();
  b.trunk(0.045, 0.45, 5);
  if (!fine) b.blob([0, 0.62, 0], [0.33, 0.36, 0.33], 4, 7, 1);
  else {
    b.blob([0, 0.7, 0], [0.27, 0.28, 0.27], 6, 10, 1);
    b.blob([0.19, 0.55, 0.06], [0.2, 0.19, 0.2], 5, 9, 2);
    b.blob([-0.16, 0.52, 0.13], [0.2, 0.18, 0.19], 5, 9, 3);
    b.blob([-0.03, 0.54, -0.19], [0.21, 0.19, 0.19], 5, 9, 4);
  }
  return b.build();
}

function bush(): Prop {
  const b = new Builder();
  b.blob([0, 0.22, 0], [0.5, 0.36, 0.46], 4, 8, 5);
  b.blob([0.38, 0.13, 0.12], [0.3, 0.24, 0.3], 4, 7, 6);
  return b.build();
}

function tuft(): Prop {
  const b = new Builder();
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const r = 0.1 + 0.22 * chance(i, 71);
    const high = 0.55 + 0.45 * chance(i, 72);
    const lean = 0.18 + 0.25 * chance(i, 73);
    const w = 0.05;
    const up: Vec3 = [c * 0.3, 1, s * 0.3];
    b.face(
      b.point([c * r - s * w, 0, s * r + c * w], up, 0.42, MATTER.leaf),
      b.point([c * r + s * w, 0, s * r - c * w], up, 0.42, MATTER.leaf),
      b.point([c * (r + lean), high, s * (r + lean)], up, 1, MATTER.leaf),
    );
  }
  return b.build();
}

/** Une maison aux murs clairs et au toit de tuiles. Longueur 1. */
function house(): Prop {
  const b = new Builder();
  const [x, z, wall, top] = [0.5, 0.36, 0.42, 0.8];
  b.box([-x, 0, -z], [x, wall, z], MATTER.wall, 0.6);
  for (const s of [-1, 1]) {
    const out: Vec3 = [s, 0, 0];
    b.face(b.point([s * x, wall, -z], out, 1, MATTER.wall), b.point([s * x, wall, z], out, 1, MATTER.wall), b.point([s * x, top - 0.02, 0], out, 1, MATTER.wall));
    const [e, w] = [0.07, 0.09];
    const drop = (w * (top - wall)) / z;
    b.quad([[-x - e, wall - drop, s * (z + w)], [x + e, wall - drop, s * (z + w)], [x + e, top, 0], [-x - e, top, 0]], [0, z, s * (top - wall)], MATTER.roof, [0.8, 0.8, 1, 1]);
    const f = s * (z + 0.006);
    for (const at of [-0.29, 0, 0.29]) {
      const door = at === 0 && s > 0;
      const [half, low, high] = door ? [0.06, 0, 0.27] : [0.055, 0.15, 0.3];
      b.quad([[at - half, low, f], [at + half, low, f], [at + half, high, f], [at - half, high, f]], [0, 0, s], door ? MATTER.trunk : MATTER.glass);
    }
    const g = s * (x + 0.006);
    b.quad([[g, 0.42, -0.06], [g, 0.42, 0.06], [g, 0.56, 0.06], [g, 0.56, -0.06]], out, MATTER.glass);
  }
  b.box([0.2, 0.6, -0.17], [0.29, 0.92, -0.08], MATTER.wall);
  return b.build();
}

function post(): Prop {
  const b = new Builder();
  b.box([-0.05, 0, -0.06], [0.05, 0.74, 0.06], MATTER.wall);
  b.box([-0.052, 0.74, -0.062], [0.052, 0.9, 0.062], MATTER.mark);
  b.box([-0.05, 0.9, -0.06], [0.05, 1, 0.06], MATTER.wall);
  return b.build();
}

function sleeper(): Prop {
  const b = new Builder();
  b.box([-0.15, -0.1, -1.75], [0.15, 0.045, 1.75], MATTER.wood);
  return b.build();
}

/** Chaque sorte, de près puis de loin (la même quand il n'y a rien à alléger). */
export function buildProps(): Record<ThingKind, readonly [Prop, Prop]> {
  const same = (prop: Prop) => [prop, prop] as const;
  return { fir: [fir(6, 8), fir(4, 4)], round: [round(true), round(false)], bush: same(bush()), tuft: same(tuft()), house: same(house()), post: same(post()), sleeper: same(sleeper()) };
}
