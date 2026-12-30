/**
 * Un billet (le document, son code, sa place) et l'étape du programme qu'il concerne (le train, les nuits d'hôtel) sont deux
 * lignes reliées dans les deux sens : `event.ticketId` est le billet que l'étape ouvre, `ticket.planEventId` l'étape du billet.
 *
 * - Un aller-retour tient souvent sur UN document : ses deux étapes citent le même billet, qui cite l'aller.
 * - Deux voyageurs ont chacun leur billet pour le même train : les deux citent l'étape, qui n'en cite qu'un.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { zonedDayOf } from './dates';
import { eventDay } from './eventTime';
import { isExcursion } from './excursion';
import { ticketTypeToPlanType } from './tickets';
import type { ID, PlanEvent, Ticket } from './types';

/** Les billets d'une étape ; celui qu'elle ouvre d'abord. */
export function ticketsOfEvent<T extends Pick<Ticket, 'id' | 'planEventId'>>(event: Pick<PlanEvent, 'id' | 'ticketId'>, tickets: readonly T[]): T[] {
  return tickets
    .filter((ticket) => ticket.id === event.ticketId || ticket.planEventId === event.id)
    .sort((a, b) => Number(b.id === event.ticketId) - Number(a.id === event.ticketId));
}

/** Les étapes d'un billet, dans l'ordre du voyage. */
export function eventsOfTicket<E extends Pick<PlanEvent, 'id' | 'ticketId' | 'startsAt'>>(ticket: Pick<Ticket, 'id' | 'planEventId'>, events: readonly E[]): E[] {
  return events
    .filter((event) => event.ticketId === ticket.id || event.id === ticket.planEventId)
    .sort((a, b) => (a.startsAt < b.startsAt ? -1 : a.startsAt > b.startsAt ? 1 : 0));
}

/**
 * Une excursion et un logement existent sans leur billet : il ne les transforme pas, ne les partage pas, ne les supprime pas.
 * Un train ou un concert, lui, vient de son billet et le suit.
 */
export function livesByItself(event: Pick<PlanEvent, 'type' | 'notes'>): boolean {
  return event.type === 'lodging' || isExcursion(event);
}

/** Les étapes qui n'auraient plus de sens sans ce billet : ni une excursion, ni un logement, ni le train d'un autre voyageur. */
export function eventsLeavingWith(ticket: Ticket, events: readonly PlanEvent[], tickets: readonly Ticket[]): PlanEvent[] {
  return eventsOfTicket(ticket, events).filter(
    (event) => event.ownerId === ticket.ownerId && !livesByItself(event) && !tickets.some((other) => other.id !== ticket.id && other.planEventId === event.id),
  );
}

export interface MissingLinks {
  /** Billets à relier à leur étape. */
  tickets: { ticketId: ID; eventId: ID }[];
  /** Étapes à relier au billet qu'elles doivent ouvrir. */
  events: { eventId: ID; ticketId: ID }[];
}

/** Un import enregistre l'étape et ses billets l'un derrière l'autre. */
const CREATED_TOGETHER_MS = 60_000;
const referenceOf = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, '').toUpperCase();

/**
 * Réservations importées avant que l'étape et son document soient reliés (31/12) : MES billets et MES étapes qui parlent de la même
 * réservation, c'est-à-dire de la même sorte, avec la même référence, ou enregistrés ensemble pour le même jour. Dans le doute, rien.
 */
export function missingLinks(events: readonly PlanEvent[], tickets: readonly Ticket[], userId: ID): MissingLinks {
  const links: MissingLinks = { tickets: [], events: [] };
  const cited = new Set(events.map((event) => event.ticketId));
  const free = events.filter((event) => event.ownerId === userId && !event.ticketId);
  const loose = tickets.filter((ticket) => ticket.ownerId === userId && !ticket.planEventId && !cited.has(ticket.id));
  if (!free.length || !loose.length) return links;

  const dayOf = (ticket: Ticket, event: PlanEvent) => (ticket.startsAt ? zonedDayOf(ticket.startsAt, ticket.timezone ?? event.startTimezone) : null);
  const same = (ticket: Ticket, event: PlanEvent) => {
    if (event.tripId !== ticket.tripId || event.type !== ticketTypeToPlanType(ticket.type)) return false;
    const [mine, its] = [referenceOf(ticket.reference), referenceOf(event.reference)];
    if (mine && its) return mine === its;
    const day = dayOf(ticket, event);
    return Math.abs(Date.parse(ticket.createdAt) - Date.parse(event.createdAt)) <= CREATED_TOGETHER_MS && (day === null || day === eventDay(event));
  };

  const taken = new Set<ID>();
  const cite = (event: PlanEvent, ticket: Ticket) => {
    if (taken.has(event.id)) return;
    taken.add(event.id);
    links.events.push({ eventId: event.id, ticketId: ticket.id });
  };
  const left = new Map<ID, PlanEvent[]>();
  for (const ticket of loose) {
    const found = eventsInOrder(free.filter((event) => same(ticket, event)));
    if (!found.length) continue;
    left.set(ticket.id, found);
    // Un billet daté va à l'étape de son jour ; sans date, à la première.
    const event = found.find((one) => eventDay(one) === dayOf(ticket, one)) ?? found[0];
    links.tickets.push({ ticketId: ticket.id, eventId: event.id });
    cite(event, ticket);
  }
  // L'aller-retour sur un seul document : le retour l'ouvre aussi.
  for (const ticket of loose) left.get(ticket.id)?.forEach((event) => cite(event, ticket));
  return links;
}

function eventsInOrder(events: PlanEvent[]): PlanEvent[] {
  return events.sort((a, b) => (a.startsAt < b.startsAt ? -1 : a.startsAt > b.startsAt ? 1 : 0));
}
