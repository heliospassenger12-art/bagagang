/** Phrases des albums construites à partir du dictionnaire (compteurs, propriétaire, auteur). */
import { formatDayLong, zonedDayOf } from '@/domain/dates';
import { MOST_SHARED_PHOTOS, type AlbumSending } from '@/domain/sharedFiles';
import type { Album, ID, MediaItem, Trip, User } from '@/domain/types';
import type { FilesReach } from '@/features/common/useSharedFiles';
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

export interface AlbumFacts {
  mine: boolean;
  shared: boolean;
  reach: FilesReach;
  offline: boolean;
  /** Mes photos et vidéos qui ne sont pas chez les autres. */
  sending: AlbumSending;
}

/** Une seule phrase, la plus utile : pourquoi les autres ne voient pas tout, sinon une invitation à ajouter ses photos. */
export function albumNote({ mine, shared, reach, offline, sending }: AlbumFacts): string | null {
  if (!shared) return null;
  if (reach === 'notOnline') return t('albums.detail.notOnline');
  if (reach === 'stays') return t('albums.detail.staysHere');
  if (sending.waiting > 0) return tn(offline ? 'albums.detail.sendingOffline' : 'albums.detail.sending', sending.waiting);
  if (sending.over > 0) return tn('albums.detail.overLimit', sending.over, { most: MOST_SHARED_PHOTOS });
  if (sending.refused > 0) return tn('albums.detail.refused', sending.refused);
  if (sending.videos > 0) return tn('albums.detail.videosStay', sending.videos);
  return mine ? null : t('albums.detail.contributeHint');
}

/** Jour de prise de vue, à l'heure du lieu du voyage : « samedi 9 janvier 2027 ». */
export function takenDayText(media: Pick<MediaItem, 'takenAt'>, trip: Pick<Trip, 'timezone'>): string {
  try {
    return formatDayLong(zonedDayOf(media.takenAt, trip.timezone));
  } catch {
    return '';
  }
}
