import { useMemo } from 'react';

import type { TripContext } from '@/data/hooks';
import { canPropose } from '@/domain/access';
import { isCompanionOnly } from '@/domain/companions';
import { isShopKind, normalizeSearch, type Place } from '@/domain/places';
import { isEverydayPlace, withoutFoodChains } from '@/domain/swipe';
import { kindFits, tripStyle } from '@/domain/themeGroups';
import { areaPlaces } from '@/domain/tripCatalog';
import { useStayCatalog } from '@/features/stay/useStayCatalog';
import { useNeedsAccess } from '@/services/companions';

import type { DiscoverData } from './useDiscoverData';
import { fitsStay } from './useShelves';

/**
 * Lieux de « Ça vous tente ? » : la sélection de la ville, complétée par le catalogue du séjour déjà sur ce
 * téléphone (sans lui, une petite ville n'aurait presque rien, et rien à manger). Les lieux
 * sans photo n'y sont que pour les thèmes qui n'ont rien d'autre (`iconOnly` de `swipeDeck`) : sans eux, « Vie nocturne »
 * ou « Plats typiques » ne donnaient rien et le paquet n'était fait que de parcs. En pleine nature, aucun lieu de ville (`kindFits`).
 * Jamais un resto de chaîne (`withoutFoodChains`), jamais une boutique, une épicerie de producteurs (`isEverydayPlace`) ni un loueur de skis : on les cherche, on n'en rêve pas.
 * Quelqu'un à mobilité réduite dans le gang : jamais un lieu qui se dit inaccessible en fauteuil.
 */
export function useSwipeCandidates(ctx: TripContext, places: readonly Place[], resort: DiscoverData['resort'] = null): Place[] {
  const { area } = useStayCatalog(ctx);
  const style = tripStyle(ctx.trip);
  const needsAccess = useNeedsAccess(ctx.tripId, ctx.me.id);
  return useMemo(() => {
    const names = new Set(places.map((place) => normalizeSearch(place.name)));
    const extra = withoutFoodChains(areaPlaces(area)).filter((place) => !isCompanionOnly(place.kind) && !isEverydayPlace(place) && !names.has(normalizeSearch(place.name)));
    return [...places, ...extra].filter((place) => kindFits(place.kind, style) && !isShopKind(place.kind) && fitsStay(place, resort) && (!needsAccess || canPropose(place)));
  }, [places, area, style, resort, needsAccess]);
}
