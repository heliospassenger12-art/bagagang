/**
 * « Mes logements » : garder ou retirer un logement où l'on retourne. Règles (décrites par savedStays.test.ts) :
 * - chacun ne garde et ne retire QUE les siens (`forbidden` sinon) ;
 * - sur CET appareil seulement (`session.staysByUser`, chiffré avec le reste) : jamais envoyé en ligne ni dans « Emporter mes voyages » ;
 * - une sorte, un nom, une adresse : jamais les dates ni le voyage.
 */
import { db } from '@/data/db';
import { newId } from '@/data/ids';
import { session, useSession } from '@/data/session';
import { canSaveStay, STAY_KINDS, withSavedStay, type SavedStay, type Stay } from '@/domain/savedStays';
import type { ID } from '@/domain/types';

import { ServiceError } from './errors';

const NONE: readonly SavedStay[] = [];

function requireSelf(userId: ID, actorId: ID): void {
  if (userId !== actorId) throw new ServiceError('forbidden', 'saved stays belong to their holder only');
  if (!db.get('users', actorId)) throw new ServiceError('not-found', `users/${actorId}`);
}

function write(userId: ID, stays: SavedStay[]): void {
  session.set({ staysByUser: { ...session.get().staysByUser, [userId]: stays } });
}

export async function saveStay(userId: ID, { who, kind, name, address }: Stay, actorId: ID): Promise<SavedStay> {
  requireSelf(userId, actorId);
  if (!(STAY_KINDS[who] as readonly string[]).includes(kind)) throw new ServiceError('invalid', 'kind');
  if (!canSaveStay({ name, address })) throw new ServiceError('invalid', 'name or address');
  const stay: SavedStay = { id: newId(), who, kind, name: name.trim(), address: address.trim() };
  write(userId, withSavedStay(session.get().staysByUser?.[userId] ?? NONE, stay));
  return stay;
}

export async function removeStay(userId: ID, stayId: ID, actorId: ID): Promise<void> {
  requireSelf(userId, actorId);
  const mine = session.get().staysByUser?.[userId] ?? NONE;
  if (!mine.some((stay) => stay.id === stayId)) throw new ServiceError('not-found', `stays/${stayId}`);
  write(userId, mine.filter((stay) => stay.id !== stayId));
}

/** À n'appeler QU'AVEC l'identité affichée. */
export function useSavedStays(userId: ID): readonly SavedStay[] {
  return useSession((state) => state.staysByUser?.[userId]) ?? NONE;
}
