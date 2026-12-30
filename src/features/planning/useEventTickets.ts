import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { canView } from '@/domain/permissions';
import { ticketsOfEvent } from '@/domain/ticketLinks';
import type { PlanEvent, Ticket } from '@/domain/types';

/** Les billets d'une étape que l'identité affichée peut voir ; `hidden` : l'étape en cite un autre, gardé privé. */
export function useEventTickets({ trip, me }: Pick<TripContext, 'trip' | 'me'>, event: PlanEvent): { tickets: Ticket[]; hidden: boolean } {
  const rows = useRows('tickets', (ticket) => ticket.id === event.ticketId || ticket.planEventId === event.id, [event.id, event.ticketId]);
  return useMemo(() => {
    const tickets = ticketsOfEvent(event, rows).filter((ticket) => canView(ticket, me.id, trip));
    return { tickets, hidden: rows.some((ticket) => ticket.id === event.ticketId) && !tickets.some((ticket) => ticket.id === event.ticketId) };
  }, [rows, event, me.id, trip]);
}
