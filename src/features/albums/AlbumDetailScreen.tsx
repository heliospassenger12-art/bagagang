import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useRow } from '@/data/db';
import { useTripContext } from '@/data/hooks';
import { canView } from '@/domain/permissions';
import { TripUnavailable } from '@/features/trip';
import { Screen } from '@/ui';

import { AlbumDetailContent } from './AlbumDetailContent';
import { firstParam } from './albumModel';
import { AlbumUnavailable } from './AlbumUnavailable';

/**
 * Détail d'un album. Ce composant vérifie seulement que l'album existe encore
 * ET que l'identité affichée a le droit de le voir ; sinon il montre un état
 * vide avec un bouton retour (album supprimé, repassé en privé…).
 */
export default function AlbumDetailScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ albumId?: string | string[] }>();
  const live = useRow('albums', firstParam(params.albumId));
  // Après « Supprimer l'album », l'écran se referme : pas de message « indisponible » pendant l'animation.
  const [closing, setClosing] = useState(false);

  if (!ctx) return <TripUnavailable />;

  const album = live && live.tripId === ctx.tripId && canView(live, ctx.me.id, ctx.trip) ? live : undefined;
  if (!album) return closing ? <Screen testID="album-closing" /> : <AlbumUnavailable tripId={ctx.tripId} />;

  return <AlbumDetailContent ctx={ctx} album={album} onClosing={() => setClosing(true)} />;
}
