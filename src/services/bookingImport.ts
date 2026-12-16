/**
 * « Importer une réservation » à la création d'un voyage : enregistre d'un coup ce que la personne
 * a validé (logement ou trajet au planning, dépense, billets). Tout est PRIVÉ, comme ce que l'on crée
 * soi-même : la personne le partagera au groupe quand elle voudra. Rien n'est envoyé hors du téléphone.
 */
import { bookingInstants, type BookingKind } from '@/domain/bookingImport';
import type { CurrencyCode, ExpenseCategory, ID, ISODate, PlanEventType } from '@/domain/types';

import { requireTripMember } from './guards';
import { createExpense } from './expenses';
import { createPlanEvent } from './planning';
import { createTicket, type TicketInput } from './tickets';

export interface BookingImportInput {
  /** Logement ou trajet à mettre au planning (`null` : rien). */
  event: {
    kind: BookingKind;
    title: string;
    startDate: ISODate | null;
    endDate: ISODate | null;
    startTime: string | null;
    endTime: string | null;
    address: string;
    reference: string;
  } | null;
  /** Prix payé : dépense perso (privée), hors comptes du groupe tant qu'on ne la partage pas. */
  expense: { title: string; amountMinor: number; currency: CurrencyCode; date: ISODate } | null;
  /** Billets déjà copiés dans l'app (dossier `tickets`). */
  tickets: TicketInput[];
}

export interface BookingImportResult {
  eventId: ID | null;
  expenseId: ID | null;
  ticketIds: ID[];
}

const EVENT_TYPE: Record<BookingKind, PlanEventType> = {
  lodging: 'lodging',
  flight: 'flight',
  train: 'train',
  bus: 'bus',
  boat: 'boat',
  car: 'car',
  other: 'other',
};

function categoryOf(kind: BookingKind): ExpenseCategory {
  if (kind === 'lodging') return 'lodging';
  if (kind === 'other') return 'other';
  return 'transport';
}

export async function importBooking(tripId: ID, input: BookingImportInput, actorId: ID): Promise<BookingImportResult> {
  const trip = requireTripMember(tripId, actorId);
  const result: BookingImportResult = { eventId: null, expenseId: null, ticketIds: [] };

  const instants = input.event ? bookingInstants(input.event, trip.timezone) : null;
  if (input.event && instants) {
    const event = await createPlanEvent(
      tripId,
      {
        type: EVENT_TYPE[input.event.kind],
        title: input.event.title,
        startsAt: instants.startsAt,
        startTimezone: trip.timezone,
        endsAt: instants.endsAt,
        endTimezone: instants.endsAt ? trip.timezone : null,
        location: input.event.address,
        reference: input.event.reference,
        // Sans heure écrite dans le mail : pas de rappel à une heure qu'on aurait inventée.
        ...(instants.timed ? {} : { reminders: [] }),
      },
      actorId,
    );
    result.eventId = event.id;
  }

  if (input.expense) {
    const expense = await createExpense(
      tripId,
      {
        title: input.expense.title,
        amountMinor: input.expense.amountMinor,
        currency: input.expense.currency,
        paidBy: actorId,
        splitMode: 'equal',
        shares: [],
        category: categoryOf(input.event?.kind ?? 'other'),
        date: input.expense.date,
        isPrivate: true,
      },
      actorId,
    );
    result.expenseId = expense.id;
  }

  for (const ticket of input.tickets) {
    const created = await createTicket(tripId, ticket, actorId, { addToPlanning: Boolean(ticket.startsAt) });
    result.ticketIds.push(created.id);
  }
  return result;
}
