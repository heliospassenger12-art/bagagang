import { useLocalSearchParams } from 'expo-router';

import { useRow } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { canManage, canView } from '@/domain/permissions';
import { TripUnavailable } from '@/features/trip';

import { AlbumForm } from './AlbumForm';
import { firstParam } from './albumModel';
import { AlbumUnavailable } from './AlbumUnavailable';

/** Modification d'un album : réservée à son propriétaire. */
export default function EditAlbumScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ albumId?: string | string[] }>();
  const album = useRow('albums', firstParam(params.albumId));

  if (!ctx) return <TripUnavailable />;
  // Album supprimé, caché, ou identité qui n'en est pas propriétaire : pas de formulaire.
  if (!album || album.tripId !== ctx.tripId || !canView(album, ctx.me.id, ctx.trip) || !canManage(album, ctx.me.id)) {
    return <AlbumUnavailable tripId={ctx.tripId} />;
  }
  // `key` : si l'identité change, le formulaire repart des valeurs de l'album.
  return <AlbumForm key={`${album.id}-${ctx.me.id}`} ctx={ctx} album={album} />;
}
