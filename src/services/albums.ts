/**
 * Albums photo / vidéo : toutes les écritures.
 *
 * Règles de confidentialité (les plus sensibles de l'app) :
 * - un album est privé par défaut ; seul son propriétaire change le partage ;
 * - un média n'a pas de visibilité propre : il suit celle de son album ;
 * - dans un album partagé, chacun peut ajouter ses médias ;
 * - retirer un média : son auteur ou le propriétaire de l'album ;
 * - DÉPLACER un média : son auteur seulement (personne ne peut faire
 *   « disparaître » la photo d'un autre dans un album qu'il ne voit pas) ;
 * - COPIER le média d'un autre : seulement vers un album que ne voient pas
 *   plus de personnes que l'album d'origine. Élargir le public de la photo
 *   de quelqu'un reste la décision de son auteur.
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import {
  PRIVATE,
  audienceOf,
  canManageMedia,
  canMoveMedia,
  canViewMedia,
  normalizeShare,
  type ShareSettings,
} from '@/domain/permissions';
import type { Album, CoverKey, ID, ISODateTime, MediaItem, MediaKind, Trip } from '@/domain/types';

import { ServiceError } from './errors';
import { deleteFile } from './files';
import {
  applyShare,
  requireCanContribute,
  requireCanManage,
  requireRow,
  requireText,
  requireTripMember,
} from './guards';

export interface AlbumInput {
  tripId: ID;
  name: string;
  description?: string;
  coverKey?: CoverKey;
  /** Privé par défaut. */
  share?: ShareSettings;
}

export async function createAlbum(input: AlbumInput, actorId: ID): Promise<Album> {
  const trip = requireTripMember(input.tripId, actorId);
  const album: Album = {
    ...newEntity(),
    tripId: input.tripId,
    name: requireText(input.name, 'name'),
    description: (input.description ?? '').trim(),
    coverMediaId: null,
    coverKey: input.coverKey ?? trip.coverKey,
    ownerId: actorId,
    ...normalizeShare(input.share ?? PRIVATE, actorId, trip),
  };
  return db.insert('albums', album);
}

export async function updateAlbum(
  albumId: ID,
  patch: { name?: string; description?: string; coverKey?: CoverKey; coverMediaId?: ID | null },
  actorId: ID,
): Promise<Album> {
  const album = requireRow('albums', albumId);
  requireCanManage(album, actorId);
  const next: Partial<Album> = {};
  if (patch.name !== undefined) next.name = requireText(patch.name, 'name');
  if (patch.description !== undefined) next.description = patch.description.trim();
  if (patch.coverKey !== undefined) next.coverKey = patch.coverKey;
  if (patch.coverMediaId !== undefined) {
    if (patch.coverMediaId !== null && db.get('media', patch.coverMediaId)?.albumId !== albumId) {
      throw new ServiceError('invalid', 'cover is not in this album');
    }
    next.coverMediaId = patch.coverMediaId;
  }
  return db.update('albums', albumId, next) ?? album;
}

/**
 * Passe l'album (et donc tous ses médias) en privé, partagé au groupe ou à certains.
 *
 * Deux garde-fous quand l'album contient des photos ou vidéos d'AUTRES personnes :
 * - on ne peut pas les montrer à quelqu'un de nouveau (`needs-author`) : sans cela, il suffirait de copier la
 *   photo de quelqu'un dans un album privé puis de partager cet album pour contourner la règle « seul l'auteur
 *   élargit le public ». Passer en « groupe » compte toujours comme un élargissement, car le groupe s'ouvre
 *   aussi aux participants ajoutés plus tard. Rendre l'album à l'auteur lui-même n'élargit rien ;
 * - on ne peut pas retirer du partage l'auteur d'une photo présente (`invalid`) : il perdrait l'accès à ses
 *   propres photos, sans aucun moyen de les récupérer.
 */
export async function setAlbumShare(albumId: ID, share: ShareSettings, actorId: ID): Promise<Album> {
  const album = requireRow('albums', albumId);
  requireCanManage(album, actorId);
  const trip = requireRow('trips', album.tripId);
  const next = normalizeShare(share, album.ownerId, trip);
  const before = new Set(audienceOf(album, trip));
  const after = new Set(audienceOf({ ...album, ...next }, trip));
  const othersMedia = db.list('media', (media) => media.albumId === albumId && media.authorId !== actorId);

  if (othersMedia.some((media) => before.has(media.authorId) && !after.has(media.authorId))) {
    throw new ServiceError('invalid', 'an author would lose access to their own media');
  }
  const added = Array.from(after).filter((id) => !before.has(id));
  const opensToGroup = next.visibility === 'group' && album.visibility !== 'group';
  if (othersMedia.some((media) => opensToGroup || added.some((id) => id !== media.authorId))) {
    throw new ServiceError('needs-author', 'album contains media of other authors');
  }
  return applyShare('albums', albumId, share, actorId);
}

/** Supprime les fichiers d'un média, sauf s'ils servent encore à une copie dans un autre album. */
async function deleteMediaFiles(media: MediaItem): Promise<void> {
  const others = db.list('media', (other) => other.id !== media.id);
  if (!others.some((other) => other.file === media.file)) await deleteFile(media.file);
  if (media.thumbnailFile && !others.some((other) => other.thumbnailFile === media.thumbnailFile)) {
    await deleteFile(media.thumbnailFile);
  }
}

export async function deleteAlbum(albumId: ID, actorId: ID): Promise<void> {
  const album = requireRow('albums', albumId);
  requireCanManage(album, actorId);
  const removed = db.removeWhere('media', (media) => media.albumId === albumId);
  db.remove('albums', albumId);
  for (const media of removed) await deleteMediaFiles(media);
}

/** Un média déjà copié dans l'app (voir `ImportedMedia` dans services/media.ts). */
export interface NewMediaInput {
  kind: MediaKind;
  file: string;
  thumbnailFile: string | null;
  width: number;
  height: number;
  durationMs: number | null;
  sizeBytes: number | null;
  takenAt: ISODateTime;
}

/** Ajoute des photos / vidéos à un album. L'auteur est la personne qui ajoute. */
export async function addMediaToAlbum(albumId: ID, items: readonly NewMediaInput[], actorId: ID): Promise<MediaItem[]> {
  const album = requireRow('albums', albumId);
  requireCanContribute(album, actorId);
  return items.map((item) =>
    db.insert('media', {
      ...newEntity(),
      tripId: album.tripId,
      albumId,
      kind: item.kind,
      file: item.file,
      thumbnailFile: item.thumbnailFile,
      width: item.width,
      height: item.height,
      durationMs: item.durationMs,
      sizeBytes: item.sizeBytes,
      authorId: actorId,
      takenAt: item.takenAt,
      favoriteBy: [],
    }),
  );
}

function clearCoverIfNeeded(albumId: ID, mediaId: ID): void {
  if (db.get('albums', albumId)?.coverMediaId === mediaId) db.update('albums', albumId, { coverMediaId: null });
}

/** Retire des médias : chacun doit être à moi, ou dans un album qui m'appartient. */
export async function deleteMedia(mediaIds: readonly ID[], actorId: ID): Promise<void> {
  const targets = mediaIds.map((id) => {
    const media = requireRow('media', id);
    if (!canManageMedia(media, db.get('albums', media.albumId), actorId)) {
      throw new ServiceError('forbidden', 'not your media');
    }
    return media;
  });
  for (const media of targets) {
    db.remove('media', media.id);
    clearCoverIfNeeded(media.albumId, media.id);
    await deleteMediaFiles(media);
  }
}

function requireTargetAlbum(targetAlbumId: ID, actorId: ID): { album: Album; trip: Trip } {
  const album = requireRow('albums', targetAlbumId);
  const trip = requireCanContribute(album, actorId);
  return { album, trip };
}

/**
 * Vrai si tous ceux qui voient `target` voient déjà `source` (le public ne s'élargit pas).
 * Un album « groupe » est toujours plus large qu'un album qui ne l'est pas : il s'ouvrira aussi
 * aux participants ajoutés plus tard.
 */
function audienceDoesNotGrow(source: Album, target: Album, trip: Trip): boolean {
  if (target.visibility === 'group' && source.visibility !== 'group') return false;
  const sourceAudience = new Set(audienceOf(source, trip));
  return audienceOf(target, trip).every((userId) => sourceAudience.has(userId));
}

/** Déplace MES médias vers un autre album du même voyage. */
export async function moveMedia(mediaIds: readonly ID[], targetAlbumId: ID, actorId: ID): Promise<MediaItem[]> {
  const { album: target } = requireTargetAlbum(targetAlbumId, actorId);
  const sources = mediaIds.map((id) => {
    const media = requireRow('media', id);
    if (media.tripId !== target.tripId) throw new ServiceError('invalid', 'another trip');
    if (!canMoveMedia(media, actorId)) throw new ServiceError('needs-author', 'only the author moves a media');
    return media;
  });
  return sources.map((media) => {
    if (media.albumId === targetAlbumId) return media;
    clearCoverIfNeeded(media.albumId, media.id);
    return db.update('media', media.id, { albumId: targetAlbumId }) ?? media;
  });
}

/**
 * Copie des médias vers un autre album du même voyage (le fichier n'est pas
 * dupliqué sur le téléphone). L'auteur d'origine est conservé.
 */
export async function copyMedia(mediaIds: readonly ID[], targetAlbumId: ID, actorId: ID): Promise<MediaItem[]> {
  const { album: target, trip } = requireTargetAlbum(targetAlbumId, actorId);
  const sources = mediaIds.map((id) => {
    const media = requireRow('media', id);
    const source = db.get('albums', media.albumId);
    if (media.tripId !== target.tripId) throw new ServiceError('invalid', 'another trip');
    if (!source || !canViewMedia(media, source, actorId, trip)) throw new ServiceError('forbidden', 'cannot view');
    if (media.authorId !== actorId && !audienceDoesNotGrow(source, target, trip)) {
      throw new ServiceError('needs-author', 'copy would show the media to more people');
    }
    return media;
  });
  return sources
    .filter((media) => media.albumId !== targetAlbumId)
    .map((media) => db.insert('media', { ...media, ...newEntity(), albumId: targetAlbumId, favoriteBy: [] }));
}

/** Ajoute ou retire un média de MES favoris (chacun a les siens). */
export async function toggleFavorite(mediaId: ID, actorId: ID): Promise<MediaItem> {
  const media = requireRow('media', mediaId);
  const album = db.get('albums', media.albumId);
  const trip = db.get('trips', media.tripId);
  if (!canViewMedia(media, album, actorId, trip)) throw new ServiceError('forbidden', 'cannot view');
  const favoriteBy = media.favoriteBy.includes(actorId)
    ? media.favoriteBy.filter((id) => id !== actorId)
    : [...media.favoriteBy, actorId];
  return db.update('media', mediaId, { favoriteBy }) ?? media;
}
