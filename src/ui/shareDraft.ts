/**
 * Passage du « brouillon » de la feuille de partage au réglage enregistré.
 * Fonction pure (sans React) pour pouvoir être testée : c'est elle qui
 * garantit qu'on n'enregistre jamais un réglage incohérent.
 */
import type { ShareSettings } from '@/domain/permissions';
import type { ID } from '@/domain/types';

/**
 * Nettoie le choix de l'utilisateur, avec les mêmes règles que `normalizeShare` :
 * - « certains » ne garde que des participants du voyage, sans le propriétaire ni doublon ;
 * - « certains » sans personne redevient privé ;
 * - la liste de personnes est vidée quand elle ne sert pas.
 */
export function resolveShareDraft(draft: ShareSettings, memberIds: readonly ID[], ownerId: ID): ShareSettings {
  if (draft.visibility !== 'custom') return { visibility: draft.visibility, sharedWith: [] };
  const chosen = new Set(draft.sharedWith);
  const sharedWith = Array.from(new Set(memberIds)).filter((id) => id !== ownerId && chosen.has(id));
  if (sharedWith.length === 0) return { visibility: 'private', sharedWith: [] };
  return { visibility: 'custom', sharedWith };
}

/** `true` si les deux réglages décrivent le même partage (l'ordre des personnes ne compte pas). */
export function sameShare(a: ShareSettings, b: ShareSettings): boolean {
  if (a.visibility !== b.visibility) return false;
  if (a.sharedWith.length !== b.sharedWith.length) return false;
  return a.sharedWith.every((id) => b.sharedWith.includes(id));
}
