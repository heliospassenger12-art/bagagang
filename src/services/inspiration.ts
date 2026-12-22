/**
 * « Où partir ? » : retient les destinations qui tentent une personne (« Mes idées de voyage »).
 * Gardé sur ce téléphone seulement (`session.inspirationLikedByUser`) : rien n'est envoyé ni partagé.
 */
import { INSPIRATION } from '@/data/inspirationThemes';
import { session } from '@/data/session';
import { findInspiration, withInspiration } from '@/domain/inspiration';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';

/** Ajoute (ou retire) une destination des idées de `actorId`. On ne touche qu'à SES idées. */
export async function setInspirationLiked(actorId: ID, destinationId: string, liked: boolean): Promise<void> {
  if (!findInspiration(INSPIRATION, destinationId)) throw new ServiceError('not-found');
  const all = session.get().inspirationLikedByUser ?? {};
  session.set({ inspirationLikedByUser: { ...all, [actorId]: withInspiration(all[actorId] ?? [], destinationId, liked) } });
}
