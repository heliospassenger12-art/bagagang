import { useMemo } from 'react';

import type { TripContext } from '@/data/hooks';
import { isCompanionOnly } from '@/domain/companions';
import { normalizeSearch, type Place } from '@/domain/places';
import { kindFits, tripStyle } from '@/domain/themeGroups';
import { areaPlaces } from '@/domain/tripCatalog';
import { useStayCatalog } from '@/features/stay/useStayCatalog';

/**
 * Lieux de « Ça vous tente ? » : la sélection de la ville, complétée par le catalogue du séjour déjà sur ce
 * téléphone (sans lui, une petite ville n'aurait presque rien, et rien à manger). De ce dernier, seulement les lieux
 * qui annoncent une photo : une carte se regarde. En pleine nature, aucun lieu de ville (`kindFits`).
 */
export function useSwipeCandidates(ctx: TripContext, places: readonly Place[]): Place[] {
  const { area } = useStayCatalog(ctx);
  const style = tripStyle(ctx.trip);
  return useMemo(() => {
    const names = new Set(places.map((place) => normalizeSearch(place.name)));
    const extra = areaPlaces(area).filter((place) => (place.commonsFile || place.wikidata) && !isCompanionOnly(place.kind) && !names.has(normalizeSearch(place.name)));
    return [...places, ...extra].filter((place) => kindFits(place.kind, style));
  }, [places, area, style]);
}
