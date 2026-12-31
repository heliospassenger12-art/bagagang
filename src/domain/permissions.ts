/**
 * Règles privé / partagé. C'est LE point central de sécurité de l'app :
 * tout écran doit passer par ces fonctions pour décider ce qu'un utilisateur
 * voit ou peut faire. Les mêmes règles sont réécrites en SQL (row-level
 * security) dans supabase/schema.sql pour le futur backend.
 */
import type { Album, ID, MediaItem, Shareable, Trip, Visibility } from './types';

export interface ShareSettings {
  visibility: Visibility;
  sharedWith: ID[];
}

/** Valeur par défaut de tout nouvel élément : privé. */
export const PRIVATE: ShareSettings = { visibility: 'private', sharedWith: [] };
/** Éléments collectifs par nature (dépenses communes, chat). */
export const GROUP: ShareSettings = { visibility: 'group', sharedWith: [] };

export function isTripMember(trip: Pick<Trip, 'memberIds'> | null | undefined, userId: ID): boolean {
  return !!trip && trip.memberIds.includes(userId);
}

/**
 * Un utilisateur voit un élément si :
 * - il en est le propriétaire, ou
 * - l'élément est partagé au groupe et il participe au voyage, ou
 * - l'élément est partagé à certains participants dont lui (et il participe encore au voyage).
 */
export function canView(
  item: Shareable,
  userId: ID,
  trip: Pick<Trip, 'memberIds'> | null | undefined,
): boolean {
  if (item.ownerId === userId) return true;
  if (!isTripMember(trip, userId)) return false;
  if (item.visibility === 'group') return true;
  if (item.visibility === 'custom') return item.sharedWith.includes(userId);
  return false;
}

/** Seul le propriétaire peut modifier les réglages de partage, renommer ou supprimer. */
export function canManage(item: Shareable, userId: ID): boolean {
  return item.ownerId === userId;
}

/**
 * Contribuer = cocher / ajouter des lignes dans une liste partagée, ajouter
 * ses médias dans un album partagé. Autorisé à toute personne qui voit l'élément.
 */
export function canContribute(
  item: Shareable,
  userId: ID,
  trip: Pick<Trip, 'memberIds'> | null | undefined,
): boolean {
  return canView(item, userId, trip);
}

export function isShared(item: Pick<Shareable, 'visibility'>): boolean {
  return item.visibility !== 'private';
}

/**
 * Nettoie des réglages de partage avant enregistrement :
 * - `sharedWith` ne contient que des participants du voyage, sans le propriétaire, sans doublon
 * - un partage « à certains » sans personne redevient privé
 * - `sharedWith` est vidé quand il ne sert pas
 */
export function normalizeShare(
  settings: ShareSettings,
  ownerId: ID,
  trip: Pick<Trip, 'memberIds'>,
): ShareSettings {
  if (settings.visibility !== 'custom') {
    return { visibility: settings.visibility, sharedWith: [] };
  }
  const allowed = new Set(trip.memberIds);
  const sharedWith = Array.from(new Set(settings.sharedWith)).filter(
    (id) => id !== ownerId && allowed.has(id),
  );
  if (sharedWith.length === 0) return { visibility: 'private', sharedWith: [] };
  return { visibility: 'custom', sharedWith };
}

/** Liste des utilisateurs qui voient réellement l'élément (propriétaire inclus). */
export function audienceOf(item: Shareable, trip: Pick<Trip, 'memberIds'>): ID[] {
  if (item.visibility === 'group') {
    return Array.from(new Set([item.ownerId, ...trip.memberIds]));
  }
  if (item.visibility === 'custom') {
    const allowed = new Set(trip.memberIds);
    return Array.from(new Set([item.ownerId, ...item.sharedWith.filter((id) => allowed.has(id))]));
  }
  return [item.ownerId];
}

// ---------------------------------------------------------------------------
// Médias : visibilité héritée de l'album + règle de diffusion externe
// ---------------------------------------------------------------------------

/** Un média se voit si son album se voit. */
export function canViewMedia(
  media: Pick<MediaItem, 'albumId'>,
  album: Album | null | undefined,
  userId: ID,
  trip: Pick<Trip, 'memberIds'> | null | undefined,
): boolean {
  if (!album || album.id !== media.albumId) return false;
  return canView(album, userId, trip);
}

/** Déplacer une photo change qui la voit : seule la personne qui l'a prise le fait. */
export function canMoveMedia(media: Pick<MediaItem, 'authorId'>, userId: ID): boolean {
  return media.authorId === userId;
}

/** L'auteur d'un média ou le propriétaire de l'album peut le retirer. */
export function canManageMedia(
  media: Pick<MediaItem, 'authorId' | 'albumId'>,
  album: Album | null | undefined,
  userId: ID,
): boolean {
  if (!album || album.id !== media.albumId) return false;
  return media.authorId === userId || album.ownerId === userId;
}

export type BroadcastDecision =
  | { allowed: true; needsAuthorConsent: boolean }
  | { allowed: false; reason: 'not-visible' | 'private-of-other' };

/**
 * Diffusion vers l'extérieur (réseaux sociaux, feuille de partage).
 * Règle produit : un média privé d'un autre participant ne peut JAMAIS être
 * diffusé. On ne peut diffuser que ce qu'on voit ; pour le média d'un autre
 * (album partagé), on rappelle de demander son accord (`needsAuthorConsent`).
 */
export function canBroadcastMedia(
  media: Pick<MediaItem, 'authorId' | 'albumId'>,
  album: Album | null | undefined,
  userId: ID,
  trip: Pick<Trip, 'memberIds'> | null | undefined,
): BroadcastDecision {
  if (!album || album.id !== media.albumId) return { allowed: false, reason: 'not-visible' };
  if (!canView(album, userId, trip)) {
    return {
      allowed: false,
      reason: album.visibility === 'private' ? 'private-of-other' : 'not-visible',
    };
  }
  return { allowed: true, needsAuthorConsent: media.authorId !== userId };
}
