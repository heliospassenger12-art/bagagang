/**
 * « Importer une réservation » à la création d'un voyage : enregistre d'un coup ce que la personne
 * a validé (logement ou trajet au planning, dépense, billets). Tout est PRIVÉ, sauf l'étape elle-même
 * (logement, activité, excursion) et le prix si la personne a répondu « Tout le gang » : ses trajets, ses
 * billets et ses documents restent à elle. Rien n'est envoyé hors du téléphone.
 */
import { db } from '@/data/db';
import { bookingCity } from '@/data/bookingTowns';
import { ALL_COUNTRIES, BOOKING_PLACES } from '@/data/destinations';
import { bookingInstants, isJourneyKind, stationCity, ticketTypeOfBooking, type BookingKind, type BookingOuting } from '@/domain/bookingImport';
import type { BookingLeg } from '@/domain/bookingLegs';
import { addDays, zonedDayOf } from '@/domain/dates';
import { destinationDefaults } from '@/domain/destinations';
import { eventDay } from '@/domain/eventTime';
import { EXCURSION_REMINDERS, writeExcursionNotes } from '@/domain/excursion';
import { PRIVATE, type ShareSettings } from '@/domain/permissions';
import { splitEqually } from '@/domain/splits';
import { ticketTypeToPlanType } from '@/domain/tickets';
import type { CurrencyCode, ExpenseCategory, ID, ISODate, PlanEvent, PlanEventType, Ticket, TimeZone } from '@/domain/types';

import { everyoneOf } from './accountPeople';
import { requireTripMember } from './guards';
import { createExpense } from './expenses';
import { deleteFile } from './files';
import { geocodeAddress } from './places';
import { createPlanEvent, updatePlanEvent } from './planning';
import { markRentalStay } from './rentalStays';
import { attachTicketToEvent, createTicket, type TicketInput } from './tickets';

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
    /** Trajet : gares et heure d'arrivée écrites sur le billet, à l'aller et au retour. */
    outbound?: BookingLeg;
    inbound?: BookingLeg;
    /** Excursion : ce qui se range dans les notes (la base n'a pas de colonnes pour cela), et ses notes libres. */
    outing?: BookingOuting;
    notes?: string;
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
  // La base en ligne n'a pas de type « excursion » : une activité, avec ses détails dans les notes.
  excursion: 'activity',
  other: 'other',
};

function categoryOf(kind: BookingKind): ExpenseCategory {
  if (kind === 'lodging') return 'lodging';
  if (kind === 'activity' || kind === 'excursion') return 'activities';
  if (kind === 'other') return 'other';
  return 'transport';
}

/**
 * Fuseau de la ville écrite dans une gare ou un aéroport (« Paris Orly » → heure de Paris), sinon celui du voyage. Sans
 * cela, un vol Paris → Lisbonne partirait à l'heure de Lisbonne, et son rappel sonnerait une heure trop tard.
 */
function zoneOfPlace(place: string | undefined, fallback: TimeZone): TimeZone {
  const city = place ? bookingCity(stationCity(place, BOOKING_PLACES), place) : null;
  return (city && destinationDefaults(city, ALL_COUNTRIES).timezone) ?? fallback;
}

function excursionNotes({ outing, notes }: NonNullable<BookingImportInput['event']>): string {
  return writeExcursionNotes({
    kind: outing?.kind ?? 'other',
    provider: outing?.provider ?? '',
    startTime: outing?.startTime ?? null,
    bring: outing?.bring ?? [],
    notes: notes ?? '',
  });
}

/** Mes étapes de la même sorte, le même jour, au même voyage ; à la même heure d'abord. */
function sameDeparture({ tripId, type, startsAt }: Ticket, day: ISODate | null, actorId: ID): PlanEvent[] {
  const sameTime = (event: PlanEvent) => Number(event.startsAt === startsAt);
  return db
    .list('planEvents', (event) => event.tripId === tripId && event.ownerId === actorId && event.type === ticketTypeToPlanType(type) && eventDay(event) === day)
    .sort((a, b) => sameTime(b) - sameTime(a));
}

/**
 * Chaque élément est ajouté indépendamment : si l'un échoue, les autres sont gardés et `failed` le compte.
 * Le fichier d'un billet qui n'a pas pu être créé est effacé (il ne servirait plus à rien).
 * `share` : pour l'étape seulement, et jamais pour un trajet (voir en tête du fichier).
 */
export async function importBooking(tripId: ID, input: BookingImportInput, actorId: ID, share: ShareSettings = PRIVATE): Promise<BookingImportResult> {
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
  const journey = Boolean(event && isJourneyKind(event.kind));
  const roundTrip = Boolean(event && event.returnTitle && journey && event.endDate);
  const addEvent = async (title: string, when: Parameters<typeof bookingInstants>[0], leg?: BookingLeg): Promise<ID | null> => {
    if (!event) return null;
    const startTimezone = zoneOfPlace(leg?.from, trip.timezone);
    const endTimezone = zoneOfPlace(leg?.to, trip.timezone);
    // Trajet : l'arrivée est écrite à l'heure de la ville où l'on arrive, parfois le lendemain. Sans heure de départ, on ne la place pas.
    const arrival =
      leg && when.startDate
        ? { endDate: leg.arrival && when.startTime ? addDays(when.startDate, leg.arrivalDays) : null, endTime: leg.arrival }
        : {};
    const instants = bookingInstants({ ...when, ...arrival }, startTimezone, endTimezone);
    if (!instants) return null;
    const created = await attempt(() =>
      createPlanEvent(
        tripId,
        {
          type: EVENT_TYPE[event.kind],
          title,
          startsAt: instants.startsAt,
          startTimezone,
          endsAt: instants.endsAt,
          endTimezone: instants.endsAt ? endTimezone : null,
          location: leg?.from || event.address,
          endLocation: leg?.to ?? '',
          reference: event.reference,
          ...(event.kind === 'excursion' ? { notes: excursionNotes(event), reminders: EXCURSION_REMINDERS.map((reminder) => ({ ...reminder })) } : {}),
          // Sans heure écrite dans le mail : pas de rappel à une heure qu'on aurait inventée.
          ...(instants.timed ? {} : { reminders: [] }),
          share: journey ? PRIVATE : share,
        },
        actorId,
      ),
    );
    // Une réservation est une location : hors de France, son adresse pourra être cherchée.
    if (created?.type === 'lodging') markRentalStay(created.id, actorId);
    return created?.id ?? null;
  };
  if (event && roundTrip) {
    result.eventId = await addEvent(event.title, { startDate: event.startDate, endDate: null, startTime: event.startTime, endTime: null }, event.outbound);
    result.returnEventId = await addEvent(event.returnTitle!, { startDate: event.endDate, endDate: null, startTime: event.endTime, endTime: null }, event.inbound);
  } else if (event) {
    result.eventId = await addEvent(event.title, event, journey ? event.outbound : undefined);
  }

  const expense = input.expense;
  // « Tout le gang » : le prix se partage aussi, entre tous ceux que les comptes connaissent.
  const common = share.visibility === 'group';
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
          shares: common ? splitEqually(expense.amountMinor, everyoneOf(trip)) : [],
          category: categoryOf(event?.kind ?? expense.kind ?? 'other'),
          date: expense.date,
          isPrivate: !common,
        },
        actorId,
      ),
    );
    result.expenseId = created?.id ?? null;
  }

  const documents: { ticket: Ticket; day: ISODate | null }[] = [];
  for (const { day, time, planned, ...fields } of input.tickets) {
    // Jour ET heure lus dans le document (texte d'un PDF) : le billet est daté, à l'heure de sa gare, sinon à celle du voyage.
    const zone = zoneOfPlace(fields.type === 'flight' || fields.type === 'train' || fields.type === 'bus' || fields.type === 'boat' ? fields.location : undefined, trip.timezone);
    const read = !fields.startsAt && day && time ? bookingInstants({ startDate: day, endDate: null, startTime: time, endTime: null }, zone) : null;
    const ticket: TicketInput = read ? { ...fields, startsAt: read.startsAt, timezone: zone } : fields;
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
    if (created && covered && !created.planEventId) documents.push({ ticket: created, day: ticketDay ?? day ?? null });
  }

  // Chaque document s'ouvre depuis son étape : celle de son jour, sinon l'aller ou le logement.
  const steps = [result.eventId, result.returnEventId].flatMap((id) => (id ? (db.get('planEvents', id) ?? []) : []));
  for (const { ticket, day } of documents) {
    // Étape déjà enregistrée avec un autre document (le billet d'un second voyageur pour le même départ).
    const known = steps.length ? steps : sameDeparture(ticket, day, actorId);
    const step = known.find((one) => eventDay(one) === day) ?? known[0];
    if (step) await attempt(() => attachTicketToEvent(ticket.id, step.id, actorId));
  }
  // L'aller-retour sur un seul billet : le retour l'ouvre aussi.
  const back = result.returnEventId ? db.get('planEvents', result.returnEventId) : undefined;
  if (back && !back.ticketId && documents.length) await attempt(() => updatePlanEvent(back.id, { ticketId: documents[0].ticket.id }, actorId));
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
