import { useMemo } from 'react';

import type { TripContext } from '@/data/hooks';
import { nearbyFromCatalog } from '@/domain/tripCatalog';
import type { Place } from '@/domain/places';
import type { Nearby } from '@/domain/themeGroups';
import { useTripCatalogStore } from '@/services/tripCatalog';

import { useStayCatalog } from './useStayCatalog';

/**
 * Ce qu'il y a vraiment autour du séjour (15 km) : le catalogue téléchargé, plus la sélection de la ville (`places`).
 * `null` tant que tout n'est pas arrivé.
 */
export function useNearby(ctx: TripContext, places: readonly Place[]): Nearby | null {
  const { targets } = useStayCatalog(ctx, { auto: false });
  const catalog = useTripCatalogStore((state) => state.catalog);
  return useMemo(() => {
    const around = nearbyFromCatalog(catalog, targets);
    if (!around) return null;
    return {
      themes: new Set([...around.themes, ...places.flatMap((place) => place.themes)]),
      kinds: new Set([...around.kinds, ...places.map((place) => place.kind)]),
    };
  }, [catalog, targets, places]);
}
