import type { ID } from '@/domain/types';

/** Adresse de « Qui vient ? », juste après la création du voyage. */
export function tripStartPath(tripId: ID, options: { papers?: boolean } = {}): string {
  // `papers=1` : la fenêtre « Papiers d'entrée » s'ouvre une fois (si le pays est connu).
  return `/trip/${tripId}/start${options.papers ? '?papers=1' : ''}`;
}
