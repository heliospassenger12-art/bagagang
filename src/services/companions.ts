/**
 * « On voyage avec… » (bébés, enfants, chiens, chats) : les nombres donnés par une personne pour un voyage. Gardés
 * sur CE téléphone seulement (`session.companionsByKey`) : rien n'est envoyé au groupe ni à la base. Chacun ne règle
 * que les siens.
 */
import { useMemo } from 'react';

import { session, useSession } from '@/data/session';
import { companionsKey, hasCompanions, isCompanion, normalizeCompanions, withCompanionCount, type Companion, type CompanionCounts } from '@/domain/companions';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';
import { requireTripMember } from './guards';

/** Ce que la personne a indiqué pour ce voyage (tout à zéro par défaut). */
export function companionsOf(tripId: ID, userId: ID): CompanionCounts {
  return normalizeCompanions((session.get().companionsByKey ?? {})[companionsKey(tripId, userId)]);
}

/** Règle le nombre de bébés, d'enfants, de chiens ou de chats de la personne qui agit, dans ce voyage. */
export async function setCompanionCount(tripId: ID, companion: Companion, count: number, actorId: ID): Promise<CompanionCounts> {
  if (!isCompanion(companion) || !Number.isFinite(count)) throw new ServiceError('invalid', 'companion');
  requireTripMember(tripId, actorId);
  const next = withCompanionCount(companionsOf(tripId, actorId), companion, count);
  const rest = { ...(session.get().companionsByKey ?? {}) };
  const key = companionsKey(tripId, actorId);
  if (hasCompanions(next)) rest[key] = next;
  else delete rest[key];
  session.set({ companionsByKey: rest });
  return next;
}

/** Lecture pour un écran : même objet tant que rien ne change (les `useMemo` des écrans s'y fient). */
export function useCompanions(tripId: ID, userId: ID): CompanionCounts {
  const stored = useSession((state) => (state.companionsByKey ?? {})[companionsKey(tripId, userId)]);
  return useMemo(() => normalizeCompanions(stored), [stored]);
}
