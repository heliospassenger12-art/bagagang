import { useEffect, useState } from 'react';

import { loadGlobeWorld } from '@/data/globe';
import type { GlobeWorldData } from '@/domain/globe';

let known: GlobeWorldData | null = null;

/** Les contours des pays ; `null` le temps qu'ils arrivent (la mer et les épingles sont déjà là). */
export function useGlobeWorld(): GlobeWorldData | null {
  const [world, setWorld] = useState(known);
  useEffect(() => {
    if (world) return undefined;
    let here = true;
    loadGlobeWorld()
      .then((read) => {
        known = read;
        if (here) setWorld(read);
      })
      .catch(() => undefined);
    return () => {
      here = false;
    };
  }, [world]);
  return world;
}
