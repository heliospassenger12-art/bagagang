/**
 * Vérifications communes à tous les services : « cet élément existe-t-il ? »,
 * « cette personne a-t-elle le droit ? ». Chaque écriture passe par ici.
 * Demain, le serveur refera exactement les mêmes contrôles (règles RLS de
 * supabase/schema.sql) : l'app ne doit jamais être la seule barrière.
 */
import { db } from '@/data/db';
import {
  canContribute,
  canManage,
  canView,
  isTripMember,
  normalizeShare,
  type ShareSettings,
} from '@/domain/permissions';
import type { ID, Shareable, TableName, Tables, Trip } from '@/domain/types';

import { ServiceError } from './errors';

/** Tables dont les lignes portent un réglage privé / partagé. */
export type ShareableTable =
  | 'checklists'
  | 'expenses'
  | 'albums'
  | 'planEvents'
  | 'tickets'
  | 'postcards'
  | 'montages';

export function requireRow<K extends TableName>(table: K, id: ID): Tables[K] {
  const row = db.get(table, id);
  if (!row) throw new ServiceError('not-found', `${table}/${id}`);
  return row;
}

/** Renvoie le voyage si l'utilisateur en fait partie, sinon refuse. */
export function requireTripMember(tripId: ID, userId: ID): Trip {
  const trip = requireRow('trips', tripId);
  if (!isTripMember(trip, userId)) throw new ServiceError('forbidden', 'not a trip member');
  return trip;
}

/** L'utilisateur voit l'élément (propriétaire, ou partagé avec lui). Renvoie le voyage. */
export function requireCanView(item: Shareable & { tripId: ID }, userId: ID): Trip {
  const trip = requireRow('trips', item.tripId);
  if (!canView(item, userId, trip)) throw new ServiceError('forbidden', 'cannot view');
  return trip;
}

/** L'utilisateur peut contribuer (cocher, ajouter) : il suffit de voir l'élément. */
export function requireCanContribute(item: Shareable & { tripId: ID }, userId: ID): Trip {
  const trip = requireRow('trips', item.tripId);
  if (!canContribute(item, userId, trip)) throw new ServiceError('forbidden', 'cannot contribute');
  return trip;
}

/** Seul le propriétaire gère (renommer, supprimer, changer le partage). */
export function requireCanManage(item: Shareable, userId: ID): void {
  if (!canManage(item, userId)) throw new ServiceError('forbidden', 'owner only');
}

/** Texte obligatoire : renvoie le texte nettoyé ou refuse s'il est vide. */
export function requireText(value: string, field: string): string {
  const text = value.trim();
  if (text === '') throw new ServiceError('invalid', `${field} is empty`);
  return text;
}

/**
 * Change le réglage privé / partagé d'un élément. Réservé au propriétaire.
 * Le réglage est nettoyé (`normalizeShare`) : partager « à certains » sans
 * personne revient à garder l'élément privé.
 */
export function applyShare<K extends ShareableTable>(
  table: K,
  id: ID,
  share: ShareSettings,
  actorId: ID,
): Tables[K] {
  const row = requireRow(table, id);
  requireCanManage(row, actorId);
  const trip = requireRow('trips', row.tripId);
  const normalized = normalizeShare(share, row.ownerId, trip);
  const updated = db.update(table, id, normalized as Partial<Tables[K]>);
  if (!updated) throw new ServiceError('not-found', `${table}/${id}`);
  return updated;
}
