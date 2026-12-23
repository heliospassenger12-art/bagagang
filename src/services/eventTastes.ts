/**
 * « Événements » des thèmes (match, concert, festival…) : ce qui tente une personne pour un voyage. Gardé sur CE
 * téléphone seulement (`session.eventTastesByKey`) : la base ne connaît pas ces envies, rien n'est envoyé.
 */
import { session, useSession } from '@/data/session';
import { eventTastesKey, isEventTaste, normalizeEventTastes, type EventTaste } from '@/domain/themeGroups';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';
import { requireTripMember } from './guards';

export function eventTastesOf(tripId: ID, userId: ID): EventTaste[] {
  return normalizeEventTastes((session.get().eventTastesByKey ?? {})[eventTastesKey(tripId, userId)]);
}

/** Coche ou décoche une envie d'événement pour la personne qui agit, dans ce voyage. */
export async function toggleEventTaste(tripId: ID, taste: EventTaste, actorId: ID): Promise<EventTaste[]> {
  if (!isEventTaste(taste)) throw new ServiceError('invalid', 'event taste');
  requireTripMember(tripId, actorId);
  const current = eventTastesOf(tripId, actorId);
  const next = normalizeEventTastes(current.includes(taste) ? current.filter((one) => one !== taste) : [...current, taste]);
  const all = { ...(session.get().eventTastesByKey ?? {}) };
  const key = eventTastesKey(tripId, actorId);
  if (next.length > 0) all[key] = next;
  else delete all[key];
  session.set({ eventTastesByKey: all });
  return next;
}

const NONE: EventTaste[] = [];

/** Lecture pour un écran (même tableau tant que rien ne change). */
export function useEventTastes(tripId: ID, userId: ID): EventTaste[] {
  const stored = useSession((state) => (state.eventTastesByKey ?? {})[eventTastesKey(tripId, userId)]);
  return stored && stored.length > 0 ? stored : NONE;
}
