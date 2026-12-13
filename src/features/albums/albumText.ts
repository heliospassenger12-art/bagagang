/** Phrases des albums construites à partir du dictionnaire (compteurs, propriétaire, auteur). */
import { formatDayLong, zonedDayOf } from '@/domain/dates';
import type { Album, ID, MediaItem, Trip, User } from '@/domain/types';
import { t, tn } from '@/i18n';

import { dePrefix, type MediaCounts } from './albumModel';

/** « 12 photos · 2 vidéos », « 3 photos », « Aucune photo ». */
export function countsText(counts: MediaCounts): string {
  if (counts.total === 0) return t('albums.counts.empty');
  const parts: string[] = [];
  if (counts.photos > 0) parts.push(tn('albums.counts.photos', counts.photos));
  if (counts.videos > 0) parts.push(tn('albums.counts.videos', counts.videos));
  return parts.join(' · ');
}

/** « Mon album » ou « Album de Léa » : on sait toujours à qui appartient l'album. */
export function ownerText(album: Pick<Album, 'ownerId'>, owner: User | undefined, currentUserId: ID): string {
  if (album.ownerId === currentUserId) return t('albums.myAlbum');
  const name = owner?.name ?? '?';
  return t('albums.ownerAlbum', { de: dePrefix(name), name });
}

/** « Votre photo », « Vidéo de Léa » : titre de la visionneuse. */
export function authorText(media: Pick<MediaItem, 'kind' | 'authorId'>, author: User | undefined, currentUserId: ID): string {
  const video = media.kind === 'video';
  if (media.authorId === currentUserId) return video ? t('albums.viewer.yourVideo') : t('albums.viewer.yourPhoto');
  const name = author?.name ?? '?';
  return t(video ? 'albums.viewer.videoOf' : 'albums.viewer.photoOf', { de: dePrefix(name), name });
}

/** Jour de prise de vue, à l'heure du lieu du voyage : « samedi 9 janvier 2027 ». */
export function takenDayText(media: Pick<MediaItem, 'takenAt'>, trip: Pick<Trip, 'timezone'>): string {
  try {
    return formatDayLong(zonedDayOf(media.takenAt, trip.timezone));
  } catch {
    return '';
  }
}
