import type { ID } from '@/domain/types';

/** Adresse d'une étape du premier voyage guidé (2 : « Qui vient ? », 3 : « Une première envie ? »). */
export function tripStartPath(tripId: ID, step: 2 | 3, options: { papers?: boolean } = {}): string {
  // `papers=1` : juste après « Créer le voyage », la fenêtre « Papiers d'entrée » s'ouvre (si le pays est connu).
  return `/trip/${tripId}/start?step=${step}${options.papers ? '&papers=1' : ''}`;
}
