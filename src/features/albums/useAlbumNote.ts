import { useMemo } from 'react';
import { Platform } from 'react-native';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { useSyncState } from '@/data/syncState';
import { audienceOf } from '@/domain/permissions';
import { albumSending, photosOverLimit, type AlbumSending } from '@/domain/sharedFiles';
import { storagePathOf } from '@/domain/sync';
import type { Album, MediaItem } from '@/domain/types';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { useFilesReach } from '@/features/common/useSharedFiles';
import { isFleeting, isHere } from '@/services/files';
import { useIsOffline } from '@/services/network';

import { albumNote } from './albumText';

const NOTHING: AlbumSending = { waiting: 0, over: 0, refused: 0, videos: 0 };

/** La ligne sous les compteurs d'un album partagé : qui voit quoi, et ce qui n'est pas parti d'ici. `null` : rien à dire. */
export function useAlbumNote({ tripId, trip, me }: TripContext, album: Album, media: readonly MediaItem[]): string | null {
  const reach = useFilesReach(tripId);
  const offline = useIsOffline();
  const arrivals = useFilesArrival();
  const uploaded = useSyncState((state) => state.uploadedFiles);
  const refused = useSyncState((state) => state.refusedFiles);
  const tripMedia = useRows('media', (item) => item.tripId === tripId, [tripId]);
  const albums = useRows('albums', (item) => item.tripId === tripId, [tripId]);
  // Le téléphone envoie tout ; le site, seulement ce que quelqu'un d'autre voit.
  const counted = Platform.OS === 'web' && reach === 'gang' && audienceOf(album, trip).some((id) => id !== me.id);

  const sending = useMemo(() => {
    // Un fichier lu ou arrivé change la réponse de `isHere`.
    void arrivals;
    if (!counted) return NOTHING;
    const sent = new Set(uploaded);
    const stuck = new Set(refused);
    const path = (file: string) => storagePathOf(tripId, file);
    const view = { me: me.id, trip, albumOf: (id: string) => albums.find((item) => item.id === id) };
    return albumSending(media.filter((item) => item.authorId === me.id), {
      sent: (file) => sent.has(path(file)),
      refused: (file) => stuck.has(path(file)) || isFleeting(file),
      over: photosOverLimit(tripMedia, view),
      here: isHere,
    });
  }, [counted, arrivals, uploaded, refused, tripId, me.id, trip, albums, media, tripMedia]);

  return albumNote({ mine: album.ownerId === me.id, shared: album.visibility !== 'private', reach, offline, sending });
}
