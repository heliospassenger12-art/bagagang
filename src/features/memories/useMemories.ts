import { useMemo } from 'react';

import { useTable } from '@/data/db';
import { buildMemories, type TripMemories } from '@/domain/memories';
import type { ID } from '@/domain/types';

/**
 * Les souvenirs de l'identité affichée, rangés par voyage (du plus récent au plus ancien).
 * Les tables sont lues en entier, puis `buildMemories` applique les règles privé / partagé :
 * rien d'un élément privé d'un autre participant ne sort de ce hook.
 */
export function useMemories(viewerId: ID | null | undefined): TripMemories[] {
  const trips = useTable('trips');
  const albums = useTable('albums');
  const media = useTable('media');
  const postcards = useTable('postcards');
  const montages = useTable('montages');
  return useMemo(
    () =>
      buildMemories(
        {
          trips: Object.values(trips),
          albums: Object.values(albums),
          media: Object.values(media),
          postcards: Object.values(postcards),
          montages: Object.values(montages),
        },
        viewerId,
      ),
    [trips, albums, media, postcards, montages, viewerId],
  );
}
