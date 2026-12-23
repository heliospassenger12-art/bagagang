import { useMemo } from 'react';

import type { TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { rankPlaces } from '@/domain/places';
import { swipeDeck, swipeKey } from '@/domain/swipe';
import { knownPlacePhoto } from '@/services/placePhotos';

import type { DiscoverData } from './useDiscoverData';

/** Nombre d'idées qui attendent dans « Ça vous tente ? » : le même paquet que `SwipeScreen`. */
export function useSwipeCount({ tripId, me }: TripContext, { places, profiles, myRow }: DiscoverData): number {
  const skipped = useSession((state) => state.skippedPlacesByKey?.[swipeKey(tripId, me.id)]);
  return useMemo(
    () =>
      swipeDeck(rankPlaces(places, { profiles }), {
        wishedIds: [...(myRow?.wishes ?? []), ...(myRow?.maybes ?? [])].map((wish) => wish.placeId),
        skippedIds: skipped ?? [],
        hasPhoto: (entry) => !!knownPlacePhoto(entry.place),
      }).length,
    [places, profiles, myRow, skipped],
  );
}
