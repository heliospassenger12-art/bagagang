/**
 * Petites fonctions PURES des albums (tri, compteurs, couverture, durée…).
 * Aucune dépendance à React ni au téléphone : elles sont testées dans
 * `albumModel.test.ts`.
 */
import type { Album, ID, MediaItem } from '@/domain/types';

/** Ordre d'affichage des médias d'un album. */
export type MediaSort = 'newest' | 'oldest';

export interface MediaCounts {
  photos: number;
  videos: number;
  total: number;
}

export function countMedia(media: readonly Pick<MediaItem, 'kind'>[]): MediaCounts {
  let photos = 0;
  let videos = 0;
  for (const item of media) {
    if (item.kind === 'video') videos += 1;
    else photos += 1;
  }
  return { photos, videos, total: photos + videos };
}

type Sortable = Pick<MediaItem, 'id' | 'takenAt' | 'createdAt'>;

function time(iso: string): number {
  const value = Date.parse(iso);
  return Number.isNaN(value) ? 0 : value;
}

/**
 * Trie par date de prise de vue. À date égale, on départage par date d'ajout
 * puis par identifiant : l'ordre est donc toujours le même d'un écran à l'autre
 * (la grille et la visionneuse doivent montrer les médias dans le même ordre).
 */
export function sortMedia<T extends Sortable>(media: readonly T[], sort: MediaSort): T[] {
  const direction = sort === 'newest' ? -1 : 1;
  return [...media].sort(
    (a, b) =>
      direction *
      (time(a.takenAt) - time(b.takenAt) || time(a.createdAt) - time(b.createdAt) || a.id.localeCompare(b.id)),
  );
}

/** Les médias à afficher : triés, et réduits à MES favoris si le filtre est actif. */
export function selectMedia<T extends Sortable & Pick<MediaItem, 'favoriteBy'>>(
  media: readonly T[],
  options: { sort: MediaSort; favoritesOnly: boolean; userId: ID },
): T[] {
  const kept = options.favoritesOnly ? media.filter((item) => item.favoriteBy.includes(options.userId)) : media;
  return sortMedia(kept, options.sort);
}

/** Range les médias par album (pour les compteurs et couvertures de l'onglet). */
export function groupByAlbum<T extends Pick<MediaItem, 'albumId'>>(media: readonly T[]): Record<ID, T[]> {
  const groups: Record<ID, T[]> = {};
  for (const item of media) {
    (groups[item.albumId] ??= []).push(item);
  }
  return groups;
}

/** Fichier IMAGE qui représente un média : la photo elle-même, ou la miniature d'une vidéo. */
export function previewFile(media: Pick<MediaItem, 'kind' | 'file' | 'thumbnailFile'>): string | null {
  return media.kind === 'photo' ? media.file : media.thumbnailFile;
}

/**
 * Média servant de couverture : celui choisi par le propriétaire s'il est
 * toujours dans l'album, sinon le plus récent qui a une image. `undefined`
 * quand l'album est vide : on affiche alors l'illustration par défaut.
 */
export function coverMediaOf<T extends Sortable & Pick<MediaItem, 'kind' | 'file' | 'thumbnailFile'>>(
  album: Pick<Album, 'coverMediaId'>,
  media: readonly T[],
): T | undefined {
  const chosen = album.coverMediaId ? media.find((item) => item.id === album.coverMediaId) : undefined;
  if (chosen && previewFile(chosen)) return chosen;
  return sortMedia(media, 'newest').find((item) => previewFile(item) !== null);
}

/** Durée d'une vidéo : « 0:07 », « 1:05 », « 1:02:03 ». Chaîne vide si inconnue. */
export function formatDuration(durationMs: number | null | undefined): string {
  if (durationMs === null || durationMs === undefined || !Number.isFinite(durationMs) || durationMs < 0) return '';
  const totalSeconds = Math.round(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const two = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${two(minutes)}:${two(seconds)}` : `${minutes}:${two(seconds)}`;
}

/** « de » ou « d’ » devant un prénom : Album de Léa, Album d’Hugo, Album d’Élise. */
export function dePrefix(name: string): string {
  const first = name.trim().charAt(0).toLowerCase().normalize('NFD').charAt(0);
  return first !== '' && 'aeiouyh'.includes(first) ? 'd’' : 'de ';
}

/** Un paramètre d'adresse peut arriver en double (`?a=1&a=2`) : on garde le premier. */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseSort(value: string | string[] | undefined): MediaSort {
  return firstParam(value) === 'oldest' ? 'oldest' : 'newest';
}

/** Ajoute l'identifiant s'il est absent, le retire sinon (sélection multiple). */
export function toggleId(ids: readonly ID[], id: ID): ID[] {
  return ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id];
}

/** Garde un numéro de page dans les limites de la liste (0 si la liste est vide). */
export function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return Math.min(Math.max(0, Math.round(index)), length - 1);
}
