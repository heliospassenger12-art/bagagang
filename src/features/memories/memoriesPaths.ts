/** Adresses de l'espace « Souvenirs » et des écrans vers lesquels il renvoie. */
import type { MemoryFilter } from '@/domain/memories';
import type { ID } from '@/domain/types';

export interface MemoriesPathOptions {
  /** Ne montrer que les souvenirs de ce voyage (raccourci de l'écran du voyage). */
  tripId?: ID;
  /** Filtre choisi à l'ouverture. */
  filter?: MemoryFilter;
}

/** Écran « Souvenirs » (`/memories`). */
export function memoriesPath(options: MemoriesPathOptions = {}): string {
  const params: string[] = [];
  if (options.tripId) params.push(`trip=${encodeURIComponent(options.tripId)}`);
  if (options.filter && options.filter !== 'all') params.push(`filter=${options.filter}`);
  return params.length > 0 ? `/memories?${params.join('&')}` : '/memories';
}

export function tripPath(tripId: ID): string {
  return `/trip/${tripId}`;
}

export function tripAlbumsPath(tripId: ID): string {
  return `/trip/${tripId}/albums`;
}

export function albumPath(tripId: ID, albumId: ID): string {
  return `/trip/${tripId}/album/${albumId}`;
}

/** Visionneuse d'un média ; `favoritesOnly` : on feuillette seulement ses favoris de l'album. */
export function mediaPath(tripId: ID, mediaId: ID, favoritesOnly = false): string {
  return `/trip/${tripId}/media/${mediaId}${favoritesOnly ? '?fav=1' : ''}`;
}

/** Écran « Hors ligne » du voyage : vérifie que tout est bien sur le téléphone. */
export function tripOfflinePath(tripId: ID): string {
  return `/trip/${tripId}/offline`;
}
