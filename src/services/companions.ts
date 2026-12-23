/**
 * « On voyage avec… » (bébé, enfant, animal de compagnie) : l'indication donnée par une personne pour un
 * voyage. Gardée sur CE téléphone seulement (`session.companionsByKey`) : rien n'est envoyé au groupe ni à
 * la base. Chacun ne règle que la sienne.
 */
import { session, useSession } from '@/data/session';
import { companionsKey, isCompanion, normalizeCompanions, withCompanion, type Companion } from '@/domain/companions';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';
import { requireTripMember } from './guards';

/** Ce que la personne a indiqué pour ce voyage (liste vide par défaut). */
export function companionsOf(tripId: ID, userId: ID): Companion[] {
  return normalizeCompanions((session.get().companionsByKey ?? {})[companionsKey(tripId, userId)]);
}

/** Coche ou décoche « bébé », « enfant » ou « animal » pour la personne qui agit, dans ce voyage. */
export async function setCompanion(tripId: ID, companion: Companion, on: boolean, actorId: ID): Promise<Companion[]> {
  if (!isCompanion(companion)) throw new ServiceError('invalid', 'companion');
  requireTripMember(tripId, actorId);
  const all = session.get().companionsByKey ?? {};
  const key = companionsKey(tripId, actorId);
  const next = withCompanion(normalizeCompanions(all[key]), companion, on);
  const rest = { ...all };
  if (next.length > 0) rest[key] = next;
  else delete rest[key];
  session.set({ companionsByKey: rest });
  return next;
}

const NONE: Companion[] = [];

/** Lecture pour un écran (se met à jour quand on coche). */
export function useCompanions(tripId: ID, userId: ID): Companion[] {
  const stored = useSession((state) => (state.companionsByKey ?? {})[companionsKey(tripId, userId)]);
  // Même tableau tant que rien ne change (les `useMemo` des écrans s'y fient).
  return stored && stored.length > 0 ? stored : NONE;
}
