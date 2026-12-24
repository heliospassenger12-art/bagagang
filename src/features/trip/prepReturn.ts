import { useSyncExternalStore } from 'react';

import type { ID } from '@/domain/types';

/**
 * « Je viens du fil » : retenu le temps d'une étape (jamais enregistré). Tant que c'est vrai, les écrans ouverts
 * par-dessus les onglets montrent le bouton « Valider » qui ramène à la page du voyage.
 */
let current: ID | null = null;
const listeners = new Set<() => void>();

export function setPrepReturn(tripId: ID | null): void {
  if (current === tripId) return;
  current = tripId;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePrepReturn(): ID | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
