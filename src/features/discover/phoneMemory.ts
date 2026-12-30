/**
 * Deux réponses gardées EN MÉMOIRE seulement, le temps que l'app est ouverte : un régime (il peut parler de santé ou de religion) et ma
 * position. Ni l'une ni l'autre n'est enregistrée, montrée au groupe ou envoyée. Rangées par personne : une autre identité repart de zéro.
 */
import { create } from 'zustand';

import type { Diet } from '@/domain/foodTags';
import type { GeoPoint } from '@/domain/itinerary';
import type { ID } from '@/domain/types';

interface PhoneMemory {
  diets: Readonly<Record<ID, readonly Diet[]>>;
  positions: Readonly<Record<ID, GeoPoint>>;
}

const useMemory = create<PhoneMemory>(() => ({ diets: {}, positions: {} }));
const NONE: readonly Diet[] = [];

export const useDiets = (userId: ID): readonly Diet[] => useMemory((state) => state.diets[userId] ?? NONE);
export function setDiets(userId: ID, diets: readonly Diet[]): void {
  useMemory.setState((state) => ({ diets: { ...state.diets, [userId]: diets } }));
}

export const useMyPosition = (userId: ID): GeoPoint | null => useMemory((state) => state.positions[userId] ?? null);
export function setMyPosition(userId: ID, point: GeoPoint): void {
  useMemory.setState((state) => ({ positions: { ...state.positions, [userId]: point } }));
}
