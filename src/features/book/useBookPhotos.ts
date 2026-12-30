import { useEffect, useMemo, useState } from 'react';

import type { BookPhoto } from '@/domain/tripBook';
import type { ID } from '@/domain/types';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { localUri } from '@/services/files';

/**
 * Où est chaque photo sur l'appareil. Une photo absente (restée sur le téléphone d'un autre) est retirée AVANT la mise
 * en page : le livre n'a jamais de cadre vide. Elle y entre dès que son fichier arrive.
 */
export function useBookPhotos(photos: readonly BookPhoto[]): { here: BookPhoto[]; uris: ReadonlyMap<ID, string>; missing: number; ready: boolean } {
  const [found, setFound] = useState<ReadonlyMap<ID, string | null>>(new Map());
  const arrivals = useFilesArrival();
  // Jamais cherchées, ou absentes la dernière fois.
  const wanted = photos.filter((photo) => !found.get(photo.id));
  const key = wanted.map((photo) => photo.id).join();

  useEffect(() => {
    if (wanted.length === 0) return undefined;
    let alive = true;
    void Promise.all(wanted.map(async (photo) => [photo.id, await localUri(photo.file).catch(() => null)] as const)).then((pairs) => {
      if (alive) setFound((before) => (pairs.some(([id, uri]) => before.get(id) !== uri) ? new Map([...before, ...pairs]) : before));
    });
    return () => {
      alive = false;
    };
    // `key` résume `wanted`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, arrivals]);

  return useMemo(() => {
    const here = photos.filter((photo) => found.get(photo.id));
    return {
      here,
      uris: new Map(here.map((photo) => [photo.id, found.get(photo.id)!])),
      missing: photos.filter((photo) => found.get(photo.id) === null).length,
      ready: photos.every((photo) => found.has(photo.id)),
    };
  }, [photos, found]);
}
