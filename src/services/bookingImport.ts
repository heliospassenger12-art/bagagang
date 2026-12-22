/**
 * « Importer une réservation » à la création d'un voyage : enregistre d'un coup ce que la personne
 * a validé (logement ou trajet au planning, dépense, billets). Tout est PRIVÉ, comme ce que l'on crée
 * soi-même : la personne le partagera au groupe quand elle voudra. Rien n'est envoyé hors du téléphone.
 */
import { bookingInstants, ticketTypeOfBooking, type BookingKind } from '@/domain/bookingImport';
import { zonedDayOf } from '@/domain/dates';
import type { CurrencyCode, ExpenseCategory, ID, ISODate, PlanEventType } from '@/domain/types';

import { requireTripMember } from './guards';
import { createExpense } from './expenses';
import { deleteFile } from './files';
import { geocodeAddress } from './places';
import { createPlanEvent, updatePlanEvent } from './planning';
import { createTicket, type TicketInput } from './tickets';

/** Billet de l'import, avec le jour et l'heure LUS dans le document quand il y en a (heure du lieu). */
export interface ImportTicketInput extends TicketInput {
  day?: ISODate | null;
  time?: string | null;
  /** Sa réservation est déjà au planning (autre document du même voyage) : pas de second événement. */
  planned?: boolean;
}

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
    /**
     * Trajet aller-retour (vol, train, bus, bateau, voiture avec deux dates) : titre du retour.
     * Il devient alors DEUX événements (aller à la date de début, retour à la date de fin).
     */
    returnTitle?: string;
  } | null;
  /** Prix payé : dépense perso (privée), hors comptes du groupe tant qu'on ne la partage pas. */
  expense: { title: string; amountMinor: number; currency: CurrencyCode; date: ISODate; kind?: BookingKind } | null;
  /** Billets déjà copiés dans l'app (dossier `tickets`). */
  tickets: ImportTicketInput[];
}

export interface BookingImportResult {
  eventId: ID | null;
  /** Événement du retour, pour un trajet aller-retour. */
  returnEventId: ID | null;
  expenseId: ID | null;
  ticketIds: ID[];
  /** Nombre d'éléments qui n'ont pas pu être ajoutés (le reste l'a été). */
  failed: number;
}

const EVENT_TYPE: Record<BookingKind, PlanEventType> = {
  lodging: 'lodging',
  flight: 'flight',
  train: 'train',
  bus: 'bus',
  boat: 'boat',
  car: 'car',
  activity: 'activity',
  other: 'other',
};

function categoryOf(kind: BookingKind): ExpenseCategory {
  if (kind === 'lodging') return 'lodging';
  if (kind === 'activity') return 'activities';
  if (kind === 'other') return 'other';
  return 'transport';
}

/**
 * Chaque élément est ajouté indépendamment : si l'un échoue, les autres sont gardés et `failed` le compte.
 * Le fichier d'un billet qui n'a pas pu être créé est effacé (il ne servirait plus à rien).
 */
export async function importBooking(tripId: ID, input: BookingImportInput, actorId: ID): Promise<BookingImportResult> {
  const trip = requireTripMember(tripId, actorId);
  const result: BookingImportResult = { eventId: null, returnEventId: null, expenseId: null, ticketIds: [], failed: 0 };
  const attempt = async <T>(step: () => Promise<T>): Promise<T | null> => {
    try {
      return await step();
    } catch (error) {
      console.warn('[import] élément non ajouté', error);
      result.failed += 1;
      return null;
    }
  };

  const event = input.event;
  const roundTrip = Boolean(event && event.returnTitle && event.kind !== 'lodging' && event.kind !== 'activity' && event.kind !== 'other' && event.endDate);
  const addEvent = async (title: string, when: Parameters<typeof bookingInstants>[0]): Promise<ID | null> => {
    const instants = event ? bookingInstants(when, trip.timezone) : null;
    if (!event || !instants) return null;
    const created = await attempt(() =>
      createPlanEvent(
        tripId,
        {
          type: EVENT_TYPE[event.kind],
          title,
          startsAt: instants.startsAt,
          startTimezone: trip.timezone,
          endsAt: instants.endsAt,
          endTimezone: instants.endsAt ? trip.timezone : null,
          location: event.address,
          reference: event.reference,
          // Sans heure écrite dans le mail : pas de rappel à une heure qu'on aurait inventée.
          ...(instants.timed ? {} : { reminders: [] }),
        },
        actorId,
      ),
    );
    return created?.id ?? null;
  };
  if (event && roundTrip) {
    result.eventId = await addEvent(event.title, { startDate: event.startDate, endDate: null, startTime: event.startTime, endTime: null });
    result.returnEventId = await addEvent(event.returnTitle!, {
      startDate: event.endDate,
      endDate: null,
      startTime: event.endTime,
      endTime: null,
    });
  } else if (event) {
    result.eventId = await addEvent(event.title, event);
  }

  const expense = input.expense;
  if (expense) {
    const created = await attempt(() =>
      createExpense(
        tripId,
        {
          title: expense.title,
          amountMinor: expense.amountMinor,
          currency: expense.currency,
          paidBy: actorId,
          splitMode: 'equal',
          shares: [],
          category: categoryOf(event?.kind ?? expense.kind ?? 'other'),
          date: expense.date,
          isPrivate: true,
        },
        actorId,
      ),
    );
    result.expenseId = created?.id ?? null;
  }

  for (const { day, time, planned, ...fields } of input.tickets) {
    // Jour ET heure lus dans le document (texte d'un PDF) : le billet est daté, à l'heure du lieu du voyage.
    const read =
      !fields.startsAt && day && time ? bookingInstants({ startDate: day, endDate: null, startTime: time, endTime: null }, trip.timezone) : null;
    const ticket: TicketInput = read ? { ...fields, startsAt: read.startsAt, timezone: trip.timezone } : fields;
    // Un billet daté va au planning, sauf si la réservation importée y est déjà pour lui
    // (même sorte, même jour : c'est le même logement ou le même trajet, pas un second événement).
    const ticketDay = ticket.startsAt ? zonedDayOf(ticket.startsAt, ticket.timezone ?? trip.timezone) : null;
    const covered = planned || Boolean(
      event &&
        ticketDay &&
        ticketTypeOfBooking(event.kind) === ticket.type &&
        ((result.eventId && ticketDay === event.startDate) || (result.returnEventId && ticketDay === event.endDate)),
    );
    const created = await attempt(() => createTicket(tripId, ticket, actorId, { addToPlanning: Boolean(ticket.startsAt) && !covered }));
    if (created) result.ticketIds.push(created.id);
    else if (ticket.file) await deleteFile(ticket.file);
  }
  return result;
}

/**
 * Place l'événement importé sur la carte d'après son adresse (même recherche que « Placer sur la carte »,
 * faite par le téléphone). Sans réseau ou sans résultat : rien ne change, on placera à la main.
 * Renvoie `true` si l'étape a été placée.
 */
export async function placeImportedEvent(eventId: ID, address: string, actorId: ID): Promise<boolean> {
  if (!address.trim()) return false;
  const point = await geocodeAddress(address);
  if (!point) return false;
  try {
    await updatePlanEvent(eventId, { latitude: point.latitude, longitude: point.longitude }, actorId);
    return true;
  } catch (error) {
    console.warn('[import] étape non placée', error);
    return false;
  }
}
