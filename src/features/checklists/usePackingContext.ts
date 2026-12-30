import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { useSession } from '@/data/session';
import { canView } from '@/domain/permissions';
import { prepKey } from '@/domain/prepThread';
import { isRoadTrip, stopNames } from '@/domain/roadTrip';
import { interestsOf } from '@/domain/interests';
import { packingContext, type PackingContext } from '@/domain/packingPlan';
import { withProfileThemes } from '@/domain/profile';
import { isTransportTicket } from '@/domain/tickets';
import type { PlanEventType } from '@/domain/types';
import { isHomeStay } from '@/features/planning/excursionDisplay';
import { useMyProgram } from '@/features/planning/useMyProgram';
import { useMyProfile } from '@/features/profile/useMyProfile';
import { knownStopPoint } from '@/features/roadtrip/routePoints';
import { useParty } from '@/services/companions';
import { useTripCountries } from '@/services/tripCountries';

const RIDES: readonly PlanEventType[] = ['flight', 'train', 'bus', 'boat'];

/**
 * Contexte de la valise sur mesure pour l'identité affichée : dates du voyage, étapes reconnues (pays, climat),
 * SES goûts du voyage (ou ceux de sa fiche, comme dans Découvrir), les étapes du planning
 * qu'elle voit et où elle va, le type du voyage et le nombre de personnes (« Qui vient ? »). Rien d'un autre
 * participant qui ne serait pas partagé. Sans billet (« On se débrouille ») ni logement à réserver (chez des proches),
 * les lignes qui en parlent s'en vont.
 */
export function usePackingContext(ctx: Pick<TripContext, 'tripId' | 'trip' | 'me'>): PackingContext | null {
  const { tripId, trip, me } = ctx;
  const storedRows = useRows('tripInterests', (row) => row.tripId === tripId && row.ownerId === me.id, [tripId, me.id]);
  const profile = useMyProfile(me.id);
  const events = useMyProgram(ctx);
  const tickets = useRows('tickets', (row) => row.tripId === tripId, [tripId]);
  const people = useParty(trip, me.id).total;
  const prep = useSession((state) => state.prepByKey?.[prepKey(tripId, me.id)]);
  const countries = useTripCountries(trip.destination);
  return useMemo(() => {
    const rows = withProfileThemes(storedRows, tripId, me.id, profile, profile?.updatedAt ?? trip.createdAt);
    const seen = tickets.filter((ticket) => canView(ticket, me.id, trip));
    const stays = events.filter((event) => event.type === 'lodging');
    return packingContext({
      startDate: trip.startDate,
      endDate: trip.endDate,
      countries,
      latitudes: stopNames(trip.destination).flatMap((name) => knownStopPoint(name)?.latitude ?? []),
      noTicket: (prep?.byCar === true || prep?.skipped.includes('tickets')) && !seen.some(isTransportTicket) && !events.some((event) => RIDES.includes(event.type)),
      noBooking: !seen.some((ticket) => ticket.type === 'hotel') && (stays.length > 0 ? stays.every((stay) => isHomeStay(stay)) : prep?.skipped.includes('lodging')),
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
  }, [storedRows, profile, events, tickets, trip, tripId, me.id, people, prep, countries]);
}
