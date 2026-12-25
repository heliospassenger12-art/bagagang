import { useCallback, useEffect, useState } from 'react';

import { TOP_ATLAS } from '@/data/catalog/tops/atlas';
import { loadTopRows } from '@/data/catalog/tops/load';
import { decodeTop, type TopKind, type TopPlace } from '@/domain/tops';

const decoded: Partial<Record<TopKind, readonly TopPlace[]>> = {};

export interface TopPlacesState {
  places: readonly TopPlace[] | null;
  /** Le fichier du genre n'a pas pu être lu (site sans réseau). */
  failed: boolean;
  retry: () => void;
}

/** Les lieux d'un genre : son fichier n'est lu qu'à la première ouverture (sur le site, il est téléchargé à ce moment-là). */
export function useTopPlaces(kind: TopKind): TopPlacesState {
  const [, setLoaded] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const places = decoded[kind] ?? null;
  useEffect(() => {
    if (decoded[kind]) return;
    let alive = true;
    loadTopRows(kind).then(
      (rows) => {
        decoded[kind] ??= rows.map((row) => decodeTop(row, TOP_ATLAS));
        if (alive) setLoaded((n) => n + 1);
      },
      () => {
        if (alive) setFailed(true);
      },
    );
    return () => {
      alive = false;
    };
  }, [kind, attempt]);
  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);
  return { places, failed: failed && !places, retry };
}
