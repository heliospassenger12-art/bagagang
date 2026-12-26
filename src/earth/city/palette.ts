/** Les couleurs de la ville, rangées par numéro pour la carte graphique. */
import { earthColors } from '@/ui/earthColors';

import type { EarthTheme } from '../protocol';

export const PALETTE_SIZE = 64;
/** Premier numéro et nombre de couleurs de chaque famille. */
export const SLOTS = {
  walls: [0, 8],
  modern: [8, 5],
  tiles: [13, 6],
  slate: [19, 4],
  flat: [23, 4],
  stone: [27, 1],
  factory: [28, 1],
  window: [29, 1],
  windowLit: [30, 3],
  shop: [33, 1],
  trees: [34, 5],
  trunk: [39, 1],
  shutters: [40, 4],
  awnings: [44, 3],
} as const;
export type Slot = keyof typeof SLOTS;

export function rgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/** Numéro de la couleur choisie dans une famille ; `pick` va de 0 à 1. */
export function slot(name: Slot, pick: number): number {
  const [first, count] = SLOTS[name];
  return first + Math.min(count - 1, Math.floor(pick * count));
}

export function cityPalette(theme: EarthTheme): Float32Array {
  const out = new Float32Array(PALETTE_SIZE * 3);
  const { city } = earthColors[theme];
  for (const name of Object.keys(SLOTS) as Slot[]) {
    const [first, count] = SLOTS[name];
    const colors = city[name];
    const list = typeof colors === 'string' ? [colors] : colors;
    for (let i = 0; i < count; i++) out.set(rgb(list[i % list.length]), (first + i) * 3);
  }
  return out;
}
