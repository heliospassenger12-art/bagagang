/**
 * Lectures communes aux écrans des albums. Tout passe par les règles de
 * visibilité : un album privé d'un autre participant (et ses photos) ne sort
 * jamais de ces fonctions.
 */
import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { canContribute, canView, canViewMedia } from '@/domain/permissions';
import type { Album, ID, MediaItem } from '@/domain/types';

/** Albums du voyage que l'identité affichée a le droit de voir, les plus récents d'abord. */
export function useVisibleAlbums(ctx: TripContext): Album[] {
  const { tripId, trip, me } = ctx;
  const all = useRows('albums', (album) => album.tripId === tripId, [tripId]);
  return useMemo(
    () =>
      all
        .filter((album) => canView(album, me.id, trip))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.name.localeCompare(b.name)),
    [all, me.id, trip],
  );
}

/** Médias d'UN album (dans l'ordre de la base), seulement si l'album est visible. */
export function useAlbumMedia(ctx: TripContext, album: Album | undefined): MediaItem[] {
  const { trip, me } = ctx;
  const albumId: ID | undefined = album?.id;
  const rows = useRows('media', (media) => media.albumId === albumId, [albumId]);
  return useMemo(
    () => (album ? rows.filter((media) => canViewMedia(media, album, me.id, trip)) : []),
    [rows, album, me.id, trip],
  );
}

/** Albums où l'on peut déposer des médias (déplacer / copier), sans l'album de départ. */
export function useTargetAlbums(ctx: TripContext, sourceAlbumId: ID | undefined): Album[] {
  const albums = useVisibleAlbums(ctx);
  const { trip, me } = ctx;
  return useMemo(
    () => albums.filter((album) => album.id !== sourceAlbumId && canContribute(album, me.id, trip)),
    [albums, sourceAlbumId, me.id, trip],
  );
}
