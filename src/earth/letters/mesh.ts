/** Un nom de ville en lettres épaisses : contours de la police, découpés puis mis en volume. */
import earcut from 'earcut';

import { area2 } from '../city/shapes';
import { GLYPHS } from './glyphs';

/** Hauteur d'une majuscule, et épaisseur, dans l'unité des contours (200 = taille du texte). */
export const CAP = 138;
export const DEPTH = 46;
const LEADING = 188;

/** Une lettre : `x, y, z, nx, ny, nz` par sommet (x vers la droite, y vers le haut, z vers nous). */
export interface LetterMesh {
  vertices: Float32Array<ArrayBuffer>;
  indices: Uint16Array<ArrayBuffer>;
  /** Milieu de la lettre dans le mot, centré sur zéro. */
  x: number;
  y: number;
}

export interface NameMesh {
  letters: LetterMesh[];
  width: number;
  height: number;
}

/** « Rio de Janeiro » → deux lignes ; un nom court reste sur une ligne. */
export function splitName(name: string): string[] {
  const words = name.trim().split(/\s+|(?<=-)/);
  if (name.length <= 10 || words.length < 2) return [name.trim()];
  const lines = name.length > 24 ? 3 : 2;
  const target = Math.ceil(name.length / lines);
  const out: string[] = [''];
  for (const word of words) {
    const line = out[out.length - 1];
    const joined = line ? (line.endsWith('-') ? line + word : `${line} ${word}`) : word;
    if (line && joined.length > target + 2 && out.length < lines) out.push(word);
    else out[out.length - 1] = joined;
  }
  return out;
}

/** La lettre dessinable la plus proche (« Ḩ » → « H »). */
function glyphOf(letter: string): readonly (number | string)[] | null {
  return GLYPHS[letter] ?? GLYPHS[letter.normalize('NFD')[0]] ?? null;
}

function inside(ring: readonly number[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    if (ring[i + 1] > y !== ring[j + 1] > y && x < ((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) hit = !hit;
  }
  return hit;
}

function extrude(rings: number[][], cx: number, cy: number): Pick<LetterMesh, 'vertices' | 'indices'> {
  const vertices: number[] = [];
  const indices: number[] = [];
  // Un contour contenu dans un autre est un trou (le rond du « O »).
  const depth = rings.map((ring, i) => rings.filter((other, j) => j !== i && inside(other, ring[0], ring[1])).length);
  const half = DEPTH / 2;
  rings.forEach((outer, i) => {
    if (depth[i] % 2) return;
    const holes = rings.filter((ring, j) => depth[j] === depth[i] + 1 && inside(outer, ring[0], ring[1]));
    const flat: number[] = [...outer];
    const starts: number[] = [];
    for (const hole of holes) {
      starts.push(flat.length / 2);
      flat.push(...hole);
    }
    const triangles = earcut(flat, starts);
    for (const side of [1, -1]) {
      const base = vertices.length / 6;
      for (let k = 0; k < flat.length; k += 2) vertices.push(flat[k] - cx, flat[k + 1] - cy, half * side, 0, 0, side);
      for (const index of triangles) indices.push(base + index);
    }
  });
  rings.forEach((ring, i) => {
    // Vers l'extérieur de la matière, quel que soit le sens du contour.
    const turn = Math.sign(area2(ring)) * (depth[i] % 2 ? -1 : 1);
    const n = ring.length / 2;
    const normals: [number, number][] = [];
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const dx = ring[j * 2] - ring[k * 2];
      const dy = ring[j * 2 + 1] - ring[k * 2 + 1];
      const size = Math.hypot(dx, dy) || 1;
      normals.push([(dy / size) * turn, (-dx / size) * turn]);
    }
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const base = vertices.length / 6;
      for (const [at, neighbour] of [[k, (k + n - 1) % n], [j, j]] as const) {
        // Arrondi : on mélange avec le côté voisin, sauf dans un angle vif.
        const [ax, ay] = normals[k];
        const [bx, by] = normals[neighbour];
        const soft = ax * bx + ay * by > 0.55;
        const nx = soft ? ax + bx : ax;
        const ny = soft ? ay + by : ay;
        const size = Math.hypot(nx, ny) || 1;
        for (const z of [half, -half]) vertices.push(ring[at * 2] - cx, ring[at * 2 + 1] - cy, z, nx / size, ny / size, 0);
      }
      indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  });
  return { vertices: Float32Array.from(vertices), indices: Uint16Array.from(indices) };
}

export function nameMesh(name: string): NameMesh {
  const lines = splitName(name.toLocaleUpperCase('fr'));
  const letters: LetterMesh[] = [];
  let width = 0;
  lines.forEach((line, row) => {
    const glyphs = [...line].map((letter) => (letter === ' ' ? null : glyphOf(letter)));
    const advance = glyphs.map((glyph, i) => (glyph ? (glyph[0] as number) + 6 : line[i] === ' ' ? 58 : 0));
    const total = advance.reduce((sum, value) => sum + value, 0);
    width = Math.max(width, total);
    let x = -total / 2;
    glyphs.forEach((glyph, i) => {
      if (glyph) {
        const cx = (glyph[0] as number) / 2;
        const rings = glyph.slice(1).map((ring) => (ring as string).split(' ').map(Number));
        letters.push({ ...extrude(rings, cx, CAP / 2), x: x + cx, y: (lines.length - 1 - row) * LEADING + CAP / 2 });
      }
      x += advance[i];
    });
  });
  return { letters, width, height: (lines.length - 1) * LEADING + CAP };
}
