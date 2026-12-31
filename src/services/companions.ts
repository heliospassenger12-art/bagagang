/**
 * « Qui vient ? » (adultes, enfants, animaux) : les nombres donnés par une personne pour un voyage. Gardés
 * sur CE téléphone seulement (`session.companionsByKey`) : rien n'est envoyé au groupe ni à la base. Chacun ne règle
 * que les siens.
 */
import { useMemo } from 'react';

import { session, useSession } from '@/data/session';
import {
  cleanPetName,
  companionsKey,
  hasCompanions,
  isCompanion,
  needsAccess,
  normalizeCompanions,
  partyOf,
  withCompanionCount,
  withReduced,
  type Companion,
  type CompanionCounts,
  type Party,
} from '@/domain/companions';
import { tripHeadcount } from '@/domain/plannedGuests';
import type { ID, Trip } from '@/domain/types';

import { ServiceError } from './errors';
import { requireTripMember } from './guards';

/** Ce que la personne a indiqué pour ce voyage (tout à zéro par défaut). */
export function companionsOf(tripId: ID, userId: ID): CompanionCounts {
  return normalizeCompanions((session.get().companionsByKey ?? {})[companionsKey(tripId, userId)]);
}

function save(tripId: ID, actorId: ID, next: CompanionCounts): CompanionCounts {
  const rest = { ...(session.get().companionsByKey ?? {}) };
  const key = companionsKey(tripId, actorId);
  if (hasCompanions(next)) rest[key] = next;
  else delete rest[key];
  session.set({ companionsByKey: rest });
  return next;
}

/** Règle un nombre (adultes, bébés, chiens…) pour la personne qui agit, dans ce voyage. */
export async function setCompanionCount(tripId: ID, companion: Companion, count: number, actorId: ID): Promise<CompanionCounts> {
  if (!isCompanion(companion) || !Number.isFinite(count)) throw new ServiceError('invalid', 'companion');
  requireTripMember(tripId, actorId);
  return save(tripId, actorId, withCompanionCount(companionsOf(tripId, actorId), companion, count));
}

/** Nom de l'animal « autre » (« furet »). Vide : effacé. Sans animal « autre », rien ne change. */
export async function setOtherPetName(tripId: ID, name: string, actorId: ID): Promise<CompanionCounts> {
  requireTripMember(tripId, actorId);
  return save(tripId, actorId, normalizeCompanions({ ...companionsOf(tripId, actorId), otherName: cleanPetName(name) }));
}

/** Coche ou décoche « mobilité réduite » pour quelqu'un du gang. Reste sur ce téléphone, comme les nombres. */
export async function setReducedMobility(tripId: ID, personKey: string, on: boolean, actorId: ID): Promise<CompanionCounts> {
  if (typeof personKey !== 'string' || !personKey || personKey.length > 64) throw new ServiceError('invalid', 'person');
  requireTripMember(tripId, actorId);
  return save(tripId, actorId, withReduced(companionsOf(tripId, actorId), personKey, on));
}

/** Quelqu'un du gang est à mobilité réduite (coché par cette personne, dans ce voyage). */
export function useNeedsAccess(tripId: ID, userId: ID): boolean {
  return needsAccess(useCompanions(tripId, userId));
}

/** Lecture pour un écran : même objet tant que rien ne change (les `useMemo` des écrans s'y fient). */
export function useCompanions(tripId: ID, userId: ID): CompanionCounts {
  const stored = useSession((state) => (state.companionsByKey ?? {})[companionsKey(tripId, userId)]);
  return useMemo(() => normalizeCompanions(stored), [stored]);
}

/** Combien on est, soi compris : ce que la personne a dit, ou les personnes déjà nommées si elles sont plus nombreuses. */
export function useParty(trip: Trip, userId: ID): Party {
  const counts = useCompanions(trip.id, userId);
  return useMemo(() => partyOf(counts, tripHeadcount(trip)), [counts, trip]);
}

/** Le gang au complet : les personnes déjà là, et les adultes attendus. */
export function useGangSize(trip: Trip, userId: ID): number {
  return Math.max(trip.memberIds.length, useParty(trip, userId).adults);
}
