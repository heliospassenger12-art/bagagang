import { useSyncExternalStore } from 'react';

import type { PrepStep } from '@/domain/prepThread';
import type { ID } from '@/domain/types';

/**
 * « Je viens du fil » : l'étape ouverte depuis « Préparer le voyage », retenue le temps de la faire (jamais
 * enregistrée). Tant qu'elle est là, les écrans ouverts par-dessus les onglets montrent la coche « Valider ».
 */
export interface PrepReturn {
  tripId: ID;
  step: PrepStep;
}

let current: PrepReturn | null = null;
const listeners = new Set<() => void>();

export function setPrepReturn(next: PrepReturn | null): void {
  if (current === next) return;
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePrepReturn(): PrepReturn | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}
