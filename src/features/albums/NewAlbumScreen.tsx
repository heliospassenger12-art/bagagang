import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';

import { AlbumForm } from './AlbumForm';

/** Création d'un album (privé par défaut). */
export default function NewAlbumScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <AlbumForm ctx={ctx} />;
}
