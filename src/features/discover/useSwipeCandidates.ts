import { useMemo } from 'react';

import type { TripContext } from '@/data/hooks';
import { isCompanionOnly } from '@/domain/companions';
import { normalizeSearch, type Place } from '@/domain/places';
import { withoutFoodChains } from '@/domain/swipe';
import { kindFits, tripStyle } from '@/domain/themeGroups';
import { areaPlaces } from '@/domain/tripCatalog';
import { useStayCatalog } from '@/features/stay/useStayCatalog';

/**
 * Lieux de « Ça vous tente ? » : la sélection de la ville, complétée par le catalogue du séjour déjà sur ce
 * téléphone (sans lui, une petite ville n'aurait presque rien, et rien à manger). Les lieux
 * sans photo n'y sont que pour les thèmes qui n'ont rien d'autre (`iconOnly` de `swipeDeck`) : sans eux, « Vie nocturne »
 * ou « Plats typiques » ne donnaient rien et le paquet n'était fait que de parcs. En pleine nature, aucun lieu de ville (`kindFits`).
 * Jamais un resto de chaîne (`withoutFoodChains`).
 */
export function useSwipeCandidates(ctx: TripContext, places: readonly Place[]): Place[] {
  const { area } = useStayCatalog(ctx);
  const style = tripStyle(ctx.trip);
  return useMemo(() => {
    const names = new Set(places.map((place) => normalizeSearch(place.name)));
    const extra = withoutFoodChains(areaPlaces(area)).filter((place) => !isCompanionOnly(place.kind) && !names.has(normalizeSearch(place.name)));
    return [...places, ...extra].filter((place) => kindFits(place.kind, style));
  }, [places, area, style]);
}
