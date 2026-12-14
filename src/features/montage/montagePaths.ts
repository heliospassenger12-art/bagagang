/** Adresses des écrans des montages (à utiliser avec `router.push`). */
import type { ID } from '@/domain/types';

/** Liste des montages du voyage. */
export function montagesPath(tripId: ID): string {
  return `/trip/${tripId}/montage`;
}

/**
 * Création d'un montage. `from` pré-sélectionne des médias : un album entier (`albumId`) ou des
 * médias cochés dans un album (`mediaIds`). L'écran ne garde que ceux que la personne peut diffuser.
 */
export function newMontagePath(tripId: ID, from: { albumId?: ID; mediaIds?: readonly ID[] } = {}): string {
  const params: string[] = [];
  if (from.albumId) params.push(`albumId=${encodeURIComponent(from.albumId)}`);
  if (from.mediaIds && from.mediaIds.length > 0) params.push(`mediaIds=${from.mediaIds.map(encodeURIComponent).join(',')}`);
  return params.length > 0 ? `/trip/${tripId}/montage/new?${params.join('&')}` : `/trip/${tripId}/montage/new`;
}

/** Fiche d'un montage (lecture de la vidéo, étapes CapCut, partage). */
export function montagePath(tripId: ID, montageId: ID): string {
  return `/trip/${tripId}/montage/${montageId}`;
}

export function editMontagePath(tripId: ID, montageId: ID): string {
  return `/trip/${tripId}/montage/${montageId}/edit`;
}

/** Aperçu animé plein écran. */
export function montagePreviewPath(tripId: ID, montageId: ID): string {
  return `/trip/${tripId}/montage/${montageId}/preview`;
}

/** Réglages du film (style, musique, transitions, effets, textes). */
export function montageStudioPath(tripId: ID, montageId: ID): string {
  return `/trip/${tripId}/montage/${montageId}/studio`;
}
