import type { ID } from '@/domain/types';

/** Suite de la création d'un voyage : « Qui vient ? », puis « Quel budget ? ». */
export function tripStartPath(tripId: ID): string {
  return `/trip/${tripId}/start`;
}
