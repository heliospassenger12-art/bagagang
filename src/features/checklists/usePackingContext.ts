import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { isRoadTrip } from '@/domain/roadTrip';
import { interestsOf } from '@/domain/interests';
import { packingContext, type PackingContext } from '@/domain/packingPlan';
import { withProfileThemes } from '@/domain/profile';
import { useMyProgram } from '@/features/planning/useMyProgram';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { useParty } from '@/services/companions';
import { useDestination } from '@/services/towns';

/**
 * Contexte de la valise sur mesure pour l'identité affichée : dates du voyage, pays reconnu,
 * SES goûts du voyage (ou ceux de sa fiche, comme dans Découvrir), les étapes du planning
 * qu'elle voit et où elle va, le type du voyage et le nombre de personnes (« Qui vient ? »). Rien d'un autre
 * participant qui ne serait pas partagé.
 */
export function usePackingContext(ctx: Pick<TripContext, 'tripId' | 'trip' | 'me'>): PackingContext | null {
  const { tripId, trip, me } = ctx;
  const storedRows = useRows('tripInterests', (row) => row.tripId === tripId && row.ownerId === me.id, [tripId, me.id]);
  const profile = useMyProfile(me.id);
  const events = useMyProgram(ctx);
  const tickets = useRows('tickets', (row) => row.tripId === tripId, [tripId]);
  const people = useParty(trip, me.id).total;
  const countryCode = useDestination(trip.destination)?.country ?? null;
  return useMemo(() => {
    const rows = withProfileThemes(storedRows, tripId, me.id, profile, profile?.updatedAt ?? trip.createdAt);
    return packingContext({
      startDate: trip.startDate,
      endDate: trip.endDate,
      countryCode,
      themes: interestsOf(rows, tripId, me.id)?.themes ?? [],
      tripType: trip.type,
      roadTrip: isRoadTrip(trip.destination),
      people,
      // Spectacle : billet « concert » ou événement Ticketmaster / Live Nation ajouté par « Organiser ».
      events: events.map((event) => ({
        type: event.type,
        title: event.title,
        show:
          tickets.some((ticket) => ticket.id === event.ticketId && ticket.type === 'concert') ||
          /ticketmaster\.|livenation\./i.test(event.notes),
      })),
    });
  }, [storedRows, profile, events, tickets, trip, tripId, me.id, people, countryCode]);
}
