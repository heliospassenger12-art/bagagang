import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { canView } from '@/domain/permissions';
import type { Place } from '@/domain/places';
import { placeFromWish, placeIn } from '@/domain/sharedPlace';

/** Un lieu que ce téléphone n'a jamais chargé, mais que le gang m'a montré : dans la discussion, ou dans une envie que je vois. */
export function useGangPlace({ tripId, trip, me }: TripContext, placeId: string | undefined): Place | undefined {
  const messages = useRows('messages', (row) => row.tripId === tripId && !!placeId && placeIn(row)?.refId === placeId, [tripId, placeId]);
  const interests = useRows('tripInterests', (row) => row.tripId === tripId && !!placeId, [tripId, placeId]);
  return useMemo(() => {
    const sent = messages.map((message) => placeIn(message)?.place).find(Boolean);
    if (sent) return sent;
    for (const row of interests) {
      const wish = canView(row, me.id, trip) ? [...row.wishes, ...(row.maybes ?? [])].find((one) => one.placeId === placeId) : undefined;
      const place = wish && placeFromWish(wish);
      if (place) return place;
    }
    return undefined;
  }, [messages, interests, placeId, me.id, trip]);
}
