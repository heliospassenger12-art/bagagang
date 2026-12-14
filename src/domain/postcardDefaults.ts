/**
 * Photos posées PAR DÉFAUT sur une nouvelle carte postale, pour qu'elle ne soit pas « impersonnelle ».
 *
 * Logique PURE. On ne choisit QUE des photos que la personne peut utiliser sans rien demander à
 * personne : ses propres photos, rangées dans des albums du voyage qu'elle voit, et que
 * `canBroadcastMedia` autorise sans accord d'un auteur. Une photo d'un autre participant n'est
 * jamais choisie d'office (il faudrait son accord) ; une vidéo non plus.
 *
 * Ordre : d'abord les photos choisies comme couverture d'un album (la « vraie » image du voyage),
 * puis ses favoris, puis les plus récentes.
 */
import { firstEmptySlot, setSlotPhoto } from './postcardEdit';
import type { PostcardDesign, PostcardPhoto } from './postcards';
import { canBroadcastMedia } from './permissions';
import type { Album, ID, MediaItem, Trip } from './types';

export interface DefaultPhotoRows {
  albums: readonly Album[];
  media: readonly MediaItem[];
}

function time(iso: string | null | undefined): number {
  const value = iso ? Date.parse(iso) : Number.NaN;
  return Number.isNaN(value) ? 0 : value;
}

/** Vrai si la photo peut aller sur la carte de `viewerId` sans demander l'accord de quiconque. */
export function isDefaultPhotoCandidate(
  media: MediaItem,
  album: Album | undefined,
  viewerId: ID,
  trip: Pick<Trip, 'id' | 'memberIds'>,
): boolean {
  if (media.tripId !== trip.id || media.kind !== 'photo' || !media.file) return false;
  if (media.authorId !== viewerId) return false;
  const decision = canBroadcastMedia(media, album, viewerId, trip);
  return decision.allowed && !decision.needsAuthorConsent;
}

/**
 * Identifiants des photos à proposer d'office (au plus `limit`), dans l'ordre de préférence.
 * Liste vide : la carte reste comme avant, sans photo.
 */
export function defaultPostcardPhotoIds(
  rows: DefaultPhotoRows,
  viewerId: ID | null | undefined,
  trip: Pick<Trip, 'id' | 'memberIds'> | null | undefined,
  limit: number,
): ID[] {
  if (!viewerId || !trip || !(limit > 0)) return [];
  const albumsById = new Map(rows.albums.map((album) => [album.id, album] as const));
  const covers = new Set(rows.albums.map((album) => album.coverMediaId).filter((id): id is ID => !!id));
  const rank = (media: MediaItem) => (covers.has(media.id) ? 0 : media.favoriteBy.includes(viewerId) ? 1 : 2);
  return rows.media
    .filter((media) => isDefaultPhotoCandidate(media, albumsById.get(media.albumId), viewerId, trip))
    .sort((a, b) => rank(a) - rank(b) || time(b.takenAt) - time(a.takenAt) || a.id.localeCompare(b.id))
    .slice(0, Math.floor(limit))
    .map((media) => media.id);
}

/**
 * Remplit les emplacements VISIBLES encore vides avec les photos données, dans l'ordre.
 * Les emplacements déjà garnis ne sont pas touchés ; une photo déjà sur la carte n'est pas
 * posée une deuxième fois ; les photos en trop sont ignorées.
 */
export function fillEmptySlots(design: PostcardDesign, photos: readonly PostcardPhoto[]): PostcardDesign {
  let next = design;
  const present = new Set(design.front.photos.map((slot) => slot.photo?.file).filter((file): file is string => !!file));
  for (const photo of photos) {
    if (present.has(photo.file)) continue;
    present.add(photo.file);
    const slot = firstEmptySlot(next);
    if (slot < 0) break;
    next = setSlotPhoto(next, slot, photo);
  }
  return next;
}
