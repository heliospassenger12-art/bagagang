/**
 * Le paysage que traversent le train, le car et la voiture : calcul pur, toujours le même. Il se répète tous les `ROUND`
 * mètres ; la voie est la ligne z = `bendAt(x)`, et `d` la distance à cette ligne (positive : à droite).
 */
import { smooth } from '../gl';
import { mix } from './math';

/** Longueur du paysage avant qu'il ne recommence, et longueur d'un morceau. */
export const ROUND = 4096;
export const CHUNK = 256;
export const CHUNKS = ROUND / CHUNK;
/** Les montagnes, plus loin, recommencent plus tard : on ne voit pas la boucle. */
export const FAR_ROUND = 16384;

const TURN = (Math.PI * 2) / ROUND;
/** Virages (tours par boucle, écart en mètres, départ), puis montées. */
const BENDS = [[2, 58, 0.4], [5, 15, 2.1], [9, 5.5, 4]] as const;
const CLIMBS = [[1, 5, 0.6], [3, 2.6, 1.9]] as const;

const sum = (list: readonly (readonly [number, number, number])[], x: number) => list.reduce((all, [turns, size, from]) => all + size * Math.sin(turns * TURN * x + from), 0);
const slope = (list: readonly (readonly [number, number, number])[], x: number) => list.reduce((all, [turns, size, from]) => all + size * turns * TURN * Math.cos(turns * TURN * x + from), 0);

export const bendAt = (x: number) => sum(BENDS, x);
export const bendSlope = (x: number) => slope(BENDS, x);
export const wayHeight = (x: number) => sum(CLIMBS, x);
export const waySlope = (x: number) => slope(CLIMBS, x);

/** Hasard d'un point de grille, toujours le même (0 à 1). */
export function chance(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Bosses douces (0 à 1), qui se referment sur elles-mêmes après `round` cases en x. */
export function bumps(x: number, y: number, round: number, seed = 0): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy];
  const [u, v] = [fx * fx * fx * (fx * (fx * 6 - 15) + 10), fy * fy * fy * (fy * (fy * 6 - 15) + 10)];
  const at = (i: number, j: number) => chance((((ix + i) % round) + round) % round, iy + j + seed * 977);
  return mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), v);
}

function hills(x: number, z: number, cell: number, seed: number, layers: number, round = ROUND): number {
  let [out, size, all] = [0, 1, 0];
  for (let i = 0; i < layers; i++) {
    out += size * bumps(x / cell, z / cell, round / cell, seed + i);
    all += size;
    size *= 0.5;
    cell /= 2;
  }
  return out / all;
}

/** Le lac, du côté gauche : où il commence et finit le long de la voie, entre quelles distances. */
const LAKE = { from: 1050, to: 2500, near: 30, wide: 520 };
export const lakeLevel = wayHeight(1750) - 4.2;

/** Hauteur du sol, et profondeur d'eau (négative : terre ferme). */
export function groundAt(x: number, d: number): { y: number; water: number } {
  const side = Math.abs(d);
  const seed = d < 0 ? 40 : 0;
  const base = wayHeight(x);
  const roll = smooth(7, 46, side) * (hills(x, d, 128, seed + 3, 3) - 0.42) * 9;
  const rise = smooth(22, 1000, side);
  const big = rise * (16 + 150 * Math.max(0, hills(x, d, 1024, seed + 9, 4) - 0.28));
  const ditch = -0.55 * smooth(5.6, 7.4, side) * (1 - smooth(8.5, 13, side));
  let y = base - 0.1 + ditch + roll + big + Math.pow(side / 1250, 1.6) * 60;
  const beside = d < 0 && x > LAKE.from && x < LAKE.to && side > 14;
  if (!beside) return { y, water: -50 };
  const along = smooth(LAKE.from, LAKE.from + 330, x) * (1 - smooth(LAKE.to - 330, LAKE.to, x));
  const shore = (hills(x, d, 256, 77, 3) - 0.5) * 70;
  const across = smooth(LAKE.near - 12, LAKE.near + 60, side + shore * 0.35) * (1 - smooth(LAKE.wide - 170, LAKE.wide, side + shore));
  y = mix(y, lakeLevel - 7, along * across);
  return { y: Math.max(y, lakeLevel), water: lakeLevel - y };
}

/** Combien la forêt est dense ici (0 à 1). */
export function woodAt(x: number, d: number): number {
  return smooth(0.44, 0.58, hills(x, d, 512, d < 0 ? 140 : 100, 3)) * smooth(11, 26, Math.abs(d));
}

/** Hauteur des montagnes : `x` le long de la vallée (boucle de `FAR_ROUND`), `away` la distance à la vallée. */
export function peakAt(x: number, away: number, side: number): number {
  const seed = side < 0 ? 300 : 200;
  let [out, size, cell, carry, all] = [0, 1, 4096, 1, 0];
  const bend = (hills(x, away, 2048, seed + 50, 2, FAR_ROUND) - 0.5) * 900;
  for (let i = 0; i < 6; i++) {
    // Des crêtes : le bruit est plié, et les détails s'accrochent aux hauteurs.
    const v = 1 - Math.abs(bumps((x + bend) / cell, (away + bend * 0.6) / cell, FAR_ROUND / cell, seed + i) * 2 - 1);
    const sharp = v * v * carry;
    out += sharp * size;
    all += size;
    carry = Math.min(1, sharp * 1.7 + 0.12);
    size *= 0.52;
    cell /= 2;
  }
  const lift = smooth(1050, 2600, away);
  return -40 + lift * (away * 0.024 + Math.min(1500, 50 + away * 0.17) * Math.pow(out / all, 1.15) * 1.5);
}

export interface Thing {
  x: number;
  y: number;
  z: number;
  size: number;
  turn: number;
  /** Sa teinte parmi celles de sa sorte. */
  tint: number;
}
export const THINGS = ['fir', 'round', 'bush', 'tuft', 'house', 'post', 'sleeper'] as const;
export type ThingKind = (typeof THINGS)[number];

/** Tout ce qui est posé sur le paysage, morceau par morceau. `clear` : demi-largeur de la voie, à laisser libre. */
export function scatter(clear: number, rails: boolean): Record<ThingKind, Thing[][]> {
  const out = Object.fromEntries(THINGS.map((kind) => [kind, Array.from({ length: CHUNKS }, () => [])])) as unknown as Record<ThingKind, Thing[][]>;
  const put = (kind: ThingKind, x: number, d: number, size: number, i: number, sink = 0) => {
    const { y, water } = groundAt(x, d);
    if (water > -0.4) return;
    out[kind][Math.floor(x / CHUNK) % CHUNKS].push({ x, y: y - sink, z: bendAt(x) + d, size, turn: chance(i, 5) * 6.283, tint: chance(i, 6) });
  };
  let i = 0;
  for (let x = 2; x < ROUND; x += 5.2) {
    for (let k = 0; k < 12; k++) {
      i++;
      const side = chance(i, 1) < 0.5 ? -1 : 1;
      // Serrés près de la voie, plus rares au loin.
      const d = side * (clear + 5 + Math.pow(chance(i, 2), 1.9) * 330);
      const at = x + (chance(i, 3) - 0.5) * 6;
      if (at < 0 || at >= ROUND) continue;
      const wood = woodAt(at, d);
      const pick = chance(i, 4);
      const far = Math.abs(d);
      if (pick < wood * 0.95) {
        const fir = bumps(at / 128, d / 128, ROUND / 128, 500) + (chance(i, 7) - 0.5) * 0.5 > 0.42;
        put(fir ? 'fir' : 'round', at, d, (fir ? 11 : 8) * (0.75 + 0.6 * chance(i, 8)), i, 0.25);
      } else if (pick < 0.07 && far > clear + 6) put('round', at, d, 7.5 * (0.8 + 0.5 * chance(i, 8)), i, 0.2);
      else if (pick < 0.16) put('bush', at, d * (far < 90 ? 1 : 0.4), 1.3 + 1.5 * chance(i, 8), i, 0.15);
    }
    // Au loin, la forêt monte sur les collines : des arbres plus gros, moins nombreux.
    for (let k = 0; k < 7; k++) {
      i++;
      const d = (chance(i, 1) < 0.5 ? -1 : 1) * (300 + 720 * Math.pow(chance(i, 2), 1.25));
      const at = x + (chance(i, 3) - 0.5) * 6;
      if (at < 0 || at >= ROUND || chance(i, 4) > woodAt(at, d) * 0.96 + 0.015) continue;
      const fir = bumps(at / 128, d / 128, ROUND / 128, 500) > 0.44;
      put(fir ? 'fir' : 'round', at, d, (fir ? 15 : 12) * (0.8 + 0.5 * chance(i, 8)), i, 0.6);
    }
    for (let k = 0; k < 110; k++) {
      i++;
      const d = (chance(i, 1) < 0.5 ? -1 : 1) * (clear + 0.6 + Math.pow(chance(i, 2), 1.5) * 34);
      const at = x + (chance(i, 3) - 0.5) * 5;
      if (at >= 0 && at < ROUND) put('tuft', at, d, 0.45 + 0.55 * chance(i, 8), i, 0.04);
    }
  }
  // Quelques hameaux, loin des virages serrés et hors de l'eau.
  for (const [from, d, count] of [[430, 78, 8], [900, -120, 7], [2780, -96, 9], [3320, 105, 7], [3900, -150, 6]] as const) {
    for (let k = 0; k < count; k++) {
      i++;
      put('house', from + (chance(i, 1) - 0.5) * 190, d + (chance(i, 2) - 0.5) * 66, 9 + 4 * chance(i, 3), i, 0.3);
    }
  }
  if (rails) {
    const every = ROUND / 5120;
    for (let x = 0.3; x < ROUND; x += every) out.sleeper[Math.floor(x / CHUNK)].push({ x, y: wayHeight(x), z: bendAt(x), size: 1, turn: Math.atan(bendSlope(x)), tint: chance(i++, 6) });
  } else for (let x = 12; x < ROUND; x += 32) for (const side of [-1, 1]) put('post', x, side * (clear + 0.45), 1.05, i++, 0.05);
  // Mélangés : un téléphone à la peine n'en dessine qu'une partie, prise partout.
  for (const kind of ['fir', 'round', 'bush', 'tuft'] as const) for (const list of out[kind]) list.sort((a, b) => a.tint - b.tint || a.x - b.x).forEach((t, k) => (t.tint = chance(k, 9)));
  // Un arbre ne pousse pas dans une maison.
  for (const kind of ['fir', 'round', 'bush'] as const) out[kind] = out[kind].map((list, c) => list.filter((t) => out.house[c].every((h) => Math.hypot(h.x - t.x, h.z - t.z) > 11)));
  return out;
}
