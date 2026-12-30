/**
 * « Mes trajets » : les transports que JE peux choisir de montrer au gang, et ceux que je montre déjà.
 *
 * Seulement les miens : un transport du programme que je vois et où je vais, ou un billet à moi. Le billet d'un autre,
 * même partagé avec le groupe, n'est pas mon trajet : lui seul décide de le montrer.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { VEHICLE_OF_EVENT } from './journey';
import type { PlanSource } from './journeyPlan';
import { journeyIn, myJourney } from './onTheWay';
import { canView } from './permissions';
import { isAttending } from './subgroups';
import { ticketsOfEvent } from './ticketLinks';
import { isTransportTicket, ticketTypeToPlanType } from './tickets';
import type { ChatMessage, ID, JourneyAttachment, PlanEvent, Subgroup, Ticket, Trip } from './types';

export interface MyTransport {
  /** L'événement s'il y en a un, sinon le billet, sinon le trajet montré sans billet. */
  id: ID;
  eventId: ID | null;
  ticketId: ID | null;
  /** Ce qu'on lit pour deviner les villes et les heures ; `null` : un trajet montré sans billet (la voiture). */
  source: PlanSource | null;
  /** Mon message qui le montre déjà. */
  shown: { id: ID; attachment: JourneyAttachment } | null;
}

export interface MyTransportsInput {
  events: readonly PlanEvent[];
  tickets: readonly Ticket[];
  messages: readonly ChatMessage[];
  trip: Trip;
  me: ID;
  subgroups: readonly Subgroup[];
  now: number;
}

const HOUR = 3_600_000;
/** Sans heure d'arrivée : le plus long des vols est posé. */
const LONGEST_MS = 20 * HOUR;
/** Un trajet s'efface de la carte trois heures après l'arrivée : au-delà, il n'y a plus rien à montrer. */
const AFTER_MS = 3 * HOUR;

function isAhead(startsAt: string, endsAt: string | null | undefined, now: number): boolean {
  const start = Date.parse(startsAt);
  const end = endsAt ? Date.parse(endsAt) : NaN;
  return (end > start ? end + AFTER_MS : start + LONGEST_MS) > now;
}

/** Un événement du programme, avec le code-barres de MON billet s'il est le sien (un aller-retour sur un billet : le code est celui de l'aller). */
export function sourceOfEvent(event: PlanEvent, ticket: Pick<Ticket, 'barcode' | 'ownerId' | 'planEventId'> | null | undefined, me: ID): PlanSource {
  const mine = ticket?.ownerId === me && (!ticket.planEventId || ticket.planEventId === event.id);
  return { ...event, barcode: mine ? (ticket.barcode?.value ?? null) : null };
}

/** Un billet daté, sans événement au programme. */
export function sourceOfTicket(ticket: Ticket, trip: Pick<Trip, 'timezone'>): PlanSource | null {
  if (!ticket.startsAt || !isTransportTicket(ticket)) return null;
  const { title, startsAt, timezone, location, reference, barcode } = ticket;
  return { type: ticketTypeToPlanType(ticket.type), title, startsAt, startTimezone: timezone ?? trip.timezone, location, reference, barcode: barcode?.value ?? null };
}

const startOf = ({ source, shown }: MyTransport): string => source?.startsAt ?? shown?.attachment.journey.departsAt ?? '';

/** Mes transports à venir ou en cours, du plus proche au plus lointain. */
export function myTransports({ events, tickets, messages, trip, me, subgroups, now }: MyTransportsInput): MyTransport[] {
  const mine = tickets.filter((ticket) => ticket.tripId === trip.id && ticket.ownerId === me && isTransportTicket(ticket));
  const found: MyTransport[] = [];
  const told = new Set<ID>();
  for (const event of events) {
    if (event.tripId !== trip.id || !VEHICLE_OF_EVENT[event.type] || !isAhead(event.startsAt, event.endsAt, now)) continue;
    if (!canView(event, me, trip) || !isAttending(event, me, trip, subgroups)) continue;
    const linked = ticketsOfEvent(event, mine);
    linked.forEach(({ id }) => told.add(id));
    const ticket = linked[0];
    found.push({ id: event.id, eventId: event.id, ticketId: ticket?.id ?? null, source: sourceOfEvent(event, ticket, me), shown: myJourney(messages, me, [event.id, event.ticketId]) });
  }
  for (const ticket of mine) {
    const source = told.has(ticket.id) ? null : sourceOfTicket(ticket, trip);
    if (!source || !isAhead(source.startsAt, null, now)) continue;
    found.push({ id: ticket.id, eventId: null, ticketId: ticket.id, source, shown: myJourney(messages, me, [ticket.id, ticket.planEventId]) });
  }
  const used = new Set(found.flatMap(({ shown }) => (shown ? [shown.id] : [])));
  for (const message of messages) {
    const attachment = journeyIn(message);
    if (!attachment || message.tripId !== trip.id || message.senderId !== me || used.has(message.id)) continue;
    found.push({ id: message.id, eventId: null, ticketId: null, source: null, shown: { id: message.id, attachment } });
  }
  return found.sort((a, b) => startOf(a).localeCompare(startOf(b)));
}
