/**
 * Les arbres : posés au hasard, mais seulement dans les vrais bois, parcs et jardins de la carte,
 * jamais sur une rue, un immeuble ou de l'eau.
 */
import { chance } from './buildings';
import { UNITS } from './mesh';
import type { RegionStyle } from './region';
import type { Ring } from './shapes';

/** Octets par arbre : x, y (sur 16 bits), rayon en décimètres, couleur, forme, orientation. */
export const TREE_STRIDE = 8;

/** Une grille grossière de la tuile, pour savoir ce qu'il y a à chaque endroit. */
export class Mask {
  readonly size = 256;
  readonly data = new Uint8Array(this.size * this.size);
  private readonly cell = UNITS / this.size;

  at(x: number, y: number): number {
    const cx = Math.floor(x / this.cell);
    const cy = Math.floor(y / this.cell);
    return cx < 0 || cy < 0 || cx >= this.size || cy >= this.size ? 0 : this.data[cy * this.size + cx];
  }

  /** Remplit un polygone (extérieur et trous), en unités de tuile. */
  fill(rings: readonly Ring[], value: number, grow = 0) {
    const { cell, size, data } = this;
    let top = Infinity;
    let bottom = -Infinity;
    for (const ring of rings) {
      for (let i = 1; i < ring.length; i += 2) {
        if (ring[i] < top) top = ring[i];
        if (ring[i] > bottom) bottom = ring[i];
      }
    }
    const first = Math.max(0, Math.floor((top - grow) / cell));
    const last = Math.min(size - 1, Math.floor((bottom + grow) / cell));
    const xs: number[] = [];
    for (let row = first; row <= last; row++) {
      const y = Math.min(bottom - 0.01, Math.max(top + 0.01, (row + 0.5) * cell));
      xs.length = 0;
      for (const ring of rings) {
        const n = ring.length;
        for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
          if (ring[i + 1] > y !== ring[j + 1] > y) xs.push(((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]);
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const from = Math.max(0, Math.floor((xs[i] - grow) / cell));
        const to = Math.min(size - 1, Math.floor((xs[i + 1] + grow) / cell));
        if (to >= from) data.fill(value, row * size + from, row * size + to + 1);
      }
    }
  }

  /** Trace une ligne épaisse (route, rail). */
  stroke(line: Ring, half: number, value: number) {
    const { cell, size, data } = this;
    const reach = Math.max(0, Math.round(half / cell));
    for (let i = 0; i + 3 < line.length; i += 2) {
      const dx = line[i + 2] - line[i];
      const dy = line[i + 3] - line[i + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / cell));
      for (let s = 0; s <= steps; s++) {
        const cx = Math.floor((line[i] + (dx * s) / steps) / cell);
        const cy = Math.floor((line[i + 1] + (dy * s) / steps) / cell);
        for (let y = Math.max(0, cy - reach); y <= Math.min(size - 1, cy + reach); y++) {
          for (let x = Math.max(0, cx - reach); x <= Math.min(size - 1, cx + reach); x++) data[y * size + x] = value;
        }
      }
    }
  }
}

export const GREEN = { none: 0, park: 1, wood: 2 } as const;

/** `scale` : unités de tuile par mètre. */
export function plantTrees(mask: Mask, scale: number, seed: number, region: RegionStyle, limit = 1500): Uint8Array<ArrayBuffer> {
  let parks = 0;
  let woods = 0;
  for (const value of mask.data) {
    if (value === GREEN.wood) woods++;
    else if (value === GREEN.park) parks++;
  }
  const cells = mask.size * mask.size;
  const side = UNITS / scale;
  const squareMetres = side * side;
  // Un arbre tous les 10 m dans les bois, tous les 19 m dans les parcs, moins si la forêt est immense.
  const wanted = ((woods / cells) * squareMetres) / 100 + ((parks / cells) * squareMetres) / 361;
  const thin = Math.max(1, Math.sqrt(wanted / limit));
  const out: number[] = [];
  const plant = (kind: number, spacing: number, small: number, big: number, turn: number) => {
    const step = spacing * thin * scale;
    const n = Math.floor(UNITS / step);
    for (let row = 0; row < n; row++) {
      for (let column = 0; column < n; column++) {
        const id = Math.imul(row * 4099 + column + turn, 2654435761) ^ seed;
        const x = (column + 0.12 + 0.76 * chance(id, 1)) * step;
        const y = (row + 0.12 + 0.76 * chance(id, 2)) * step;
        if (mask.at(x, y) !== kind) continue;
        const radius = small + (big - small) * chance(id, 3);
        const fir = chance(id, 4) < region.firs;
        out.push(Math.round(x), Math.round(y), Math.round(radius * 10), Math.floor(chance(id, 5) * 5), fir ? 1 : 0, Math.floor(chance(id, 6) * 256));
      }
    }
  };
  if (woods) plant(GREEN.wood, 10, 2.6, 4.4, 0);
  if (parks) plant(GREEN.park, 19, 2, 3.6, 77);
  const count = out.length / 6;
  const bytes = new Uint8Array(count * TREE_STRIDE);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < count; i++) {
    const at = i * TREE_STRIDE;
    view.setInt16(at, out[i * 6], true);
    view.setInt16(at + 2, out[i * 6 + 1], true);
    bytes[at + 4] = out[i * 6 + 2];
    bytes[at + 5] = out[i * 6 + 3];
    bytes[at + 6] = out[i * 6 + 4];
    bytes[at + 7] = out[i * 6 + 5];
  }
  return bytes;
}
