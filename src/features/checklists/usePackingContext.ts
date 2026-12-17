import { useMemo } from 'react';

import { DESTINATIONS } from '@/data/destinations';
import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { findDestination } from '@/domain/destinations';
import { interestsOf } from '@/domain/interests';
import { packingContext, type PackingContext } from '@/domain/packingPlan';
import { withProfileThemes } from '@/domain/profile';
import { useMyProgram } from '@/features/planning/useMyProgram';
import { useMyProfile } from '@/features/profile/useMyProfile';

/**
 * Contexte de la valise sur mesure pour l'identité affichée : dates du voyage, pays reconnu,
 * SES goûts du voyage (ou ceux de sa fiche, comme dans Découvrir) et les étapes du planning
 * qu'elle voit et où elle va. Rien d'un autre participant qui ne serait pas partagé.
 */
export function usePackingContext(ctx: Pick<TripContext, 'tripId' | 'trip' | 'me'>): PackingContext | null {
  const { tripId, trip, me } = ctx;
  const storedRows = useRows('tripInterests', (row) => row.tripId === tripId && row.ownerId === me.id, [tripId, me.id]);
  const profile = useMyProfile(me.id);
  const events = useMyProgram(ctx);
  return useMemo(() => {
    const rows = withProfileThemes(storedRows, tripId, me.id, profile, profile?.updatedAt ?? trip.createdAt);
    return packingContext({
      startDate: trip.startDate,
      endDate: trip.endDate,
      countryCode: findDestination(trip.destination, DESTINATIONS)?.country ?? null,
      themes: interestsOf(rows, tripId, me.id)?.themes ?? [],
      events,
    });
  }, [storedRows, profile, events, trip, tripId, me.id]);
}
