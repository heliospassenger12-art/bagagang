import type { ID } from '@/domain/types';

/** Adresse d'une étape du premier voyage guidé (2 : « Qui vient ? », 3 : « Une première envie ? »). */
export function tripStartPath(tripId: ID, step: 2 | 3): string {
  return `/trip/${tripId}/start?step=${step}`;
}
