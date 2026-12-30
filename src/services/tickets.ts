/**
 * Billets (PDF, image avec QR code, carte .pkpass) : toutes les écritures.
 * Un billet est privé par défaut. S'il a une date, il peut alimenter le
 * planning : un événement lié est créé avec le même réglage de partage, et
 * les rappels suivent.
 */
import { db } from '@/data/db';
import { newEntity } from '@/data/ids';
import { session } from '@/data/session';
import { utcToZonedParts } from '@/domain/dates';
import { atMidnight } from '@/domain/eventTime';
import { PRIVATE, normalizeShare, type ShareSettings } from '@/domain/permissions';
import { eventsLeavingWith, eventsOfTicket, livesByItself, missingLinks } from '@/domain/ticketLinks';
import { ticketTypeToPlanType } from '@/domain/tickets';
import type {
  ID,
  ISODateTime,
  PlanEvent,
  Ticket,
  TicketBarcode,
  TicketFileKind,
  TicketType,
  TimeZone,
} from '@/domain/types';

import { ServiceError } from './errors';
import { deleteFile } from './files';
import { applyShare, requireCanManage, requireRow, requireText, requireTripMember } from './guards';
import { releaseJourneys, syncJourneysForCurrentUser } from './journeys';
import { createPlanEvent, deletePlanEvent, setPlanEventShare, updatePlanEvent } from './planning';

export interface TicketInput {
  type: TicketType;
  title: string;
  /** Fichier déjà copié dans l'app (dossier `tickets`), chemin relatif. */
  file?: string | null;
  fileKind?: TicketFileKind | null;
  fileName?: string;
  barcode?: TicketBarcode | null;
  startsAt?: ISODateTime | null;
  timezone?: TimeZone | null;
  location?: string;
  reference?: string;
  seat?: string;
  passengerName?: string;
  notes?: string;
  /** Privé par défaut. */
  share?: ShareSettings;
}

function cleanInstant(value: ISODateTime | null | undefined): ISODateTime | null {
  if (!value) return null;
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) throw new ServiceError('invalid', 'startsAt');
  return new Date(ms).toISOString();
}

export async function createTicket(
  tripId: ID,
  input: TicketInput,
  actorId: ID,
  options: { addToPlanning?: boolean } = {},
): Promise<Ticket> {
  const trip = requireTripMember(tripId, actorId);
  const startsAt = cleanInstant(input.startsAt);
  const ticket: Ticket = {
    ...newEntity(),
    tripId,
    type: input.type,
    title: requireText(input.title, 'title'),
    file: input.file ?? null,
    fileKind: input.file ? (input.fileKind ?? null) : null,
    fileName: (input.fileName ?? '').trim(),
    barcode: input.barcode ?? null,
    startsAt,
    timezone: startsAt ? (input.timezone ?? trip.timezone) : null,
    location: (input.location ?? '').trim(),
    reference: (input.reference ?? '').trim(),
    seat: (input.seat ?? '').trim(),
    passengerName: (input.passengerName ?? '').trim(),
    notes: (input.notes ?? '').trim(),
    planEventId: null,
    ownerId: actorId,
    ...normalizeShare(input.share ?? PRIVATE, actorId, trip),
  };
  db.insert('tickets', ticket);
  if (options.addToPlanning && ticket.startsAt) {
    await addTicketToPlanning(ticket.id, actorId);
  }
  return db.get('tickets', ticket.id) ?? ticket;
}

/**
 * Crée dans le planning l'événement correspondant au billet (même titre, même
 * horaire, même partage) et relie les deux. Sans effet si c'est déjà fait.
 */
export async function addTicketToPlanning(ticketId: ID, actorId: ID): Promise<PlanEvent> {
  const ticket = requireRow('tickets', ticketId);
  requireCanManage(ticket, actorId);
  const existing = ticket.planEventId ? db.get('planEvents', ticket.planEventId) : undefined;
  if (existing) return existing;
  if (!ticket.startsAt) throw new ServiceError('invalid', 'ticket has no date');
  const trip = requireRow('trips', ticket.tripId);
  const startTimezone = ticket.timezone ?? trip.timezone;
  const event = await createPlanEvent(
    ticket.tripId,
    {
      type: ticketTypeToPlanType(ticket.type),
      title: ticket.title,
      startsAt: ticket.startsAt,
      startTimezone,
      // On ne sait que le jour : aucun rappel à minuit.
      ...(atMidnight(ticket.startsAt, startTimezone) ? { reminders: [] } : {}),
      location: ticket.location,
      reference: ticket.reference,
      ticketId: ticket.id,
      share: { visibility: ticket.visibility, sharedWith: ticket.sharedWith },
    },
    actorId,
  );
  db.update('tickets', ticketId, { planEventId: event.id });
  return event;
}

/**
 * Relie un billet à une étape DÉJÀ au programme (excursion saisie avant d'avoir le billet, ou réservation importée avec lui).
 * L'étape garde ses heures ; le billet prend son horaire, mais garde son partage (un billet privé ne devient jamais visible
 * parce que l'étape l'est). L'étape a déjà un billet (celui d'un autre voyageur) : elle le garde, et celui-ci garde son heure.
 */
export async function attachTicketToEvent(ticketId: ID, eventId: ID, actorId: ID): Promise<Ticket> {
  const ticket = requireRow('tickets', ticketId);
  const event = requireRow('planEvents', eventId);
  requireCanManage(ticket, actorId);
  requireCanManage(event, actorId);
  if (ticket.planEventId === eventId) return ticket;
  if (event.tripId !== ticket.tripId || ticket.planEventId) throw new ServiceError('invalid', 'ticket');
  const first = !event.ticketId || event.ticketId === ticketId;
  if (!event.ticketId) await updatePlanEvent(eventId, { ticketId }, actorId);
  return (
    db.update('tickets', ticketId, {
      planEventId: eventId,
      ...(first || !ticket.startsAt ? { startsAt: event.startsAt, timezone: event.startTimezone } : {}),
    }) ?? ticket
  );
}

/**
 * Réservations importées avant que l'étape et son document soient reliés : on les relie, sans rien demander. Au démarrage,
 * pour la personne qui tient ce téléphone et seulement pour ce qui est à elle. Ne lève jamais d'erreur.
 */
export function relinkMyTickets(): void {
  const me = session.get().currentUserId;
  if (!me) return;
  try {
    const { tickets, events } = missingLinks(db.list('planEvents'), db.list('tickets'), me);
    for (const { eventId, ticketId } of events) db.update('planEvents', eventId, { ticketId });
    for (const { ticketId, eventId } of tickets) {
      const event = db.get('planEvents', eventId);
      const dated = db.get('tickets', ticketId)?.startsAt;
      db.update('tickets', ticketId, { planEventId: eventId, ...(event && !dated ? { startsAt: event.startsAt, timezone: event.startTimezone } : {}) });
    }
  } catch (error) {
    console.warn('[billets] réservations non reliées', error);
  }
}

export async function updateTicket(
  ticketId: ID,
  patch: Partial<Omit<TicketInput, 'share'>>,
  actorId: ID,
): Promise<Ticket> {
  const ticket = requireRow('tickets', ticketId);
  requireCanManage(ticket, actorId);
  const trip = requireRow('trips', ticket.tripId);
  const next: Partial<Ticket> = {};
  if (patch.type !== undefined) next.type = patch.type;
  if (patch.title !== undefined) next.title = requireText(patch.title, 'title');
  if (patch.startsAt !== undefined) next.startsAt = cleanInstant(patch.startsAt);
  const startsAt = next.startsAt === undefined ? ticket.startsAt : next.startsAt;
  if (patch.timezone !== undefined || patch.startsAt !== undefined) {
    next.timezone = startsAt ? (patch.timezone ?? ticket.timezone ?? trip.timezone) : null;
  }
  if (patch.location !== undefined) next.location = patch.location.trim();
  if (patch.reference !== undefined) next.reference = patch.reference.trim();
  if (patch.seat !== undefined) next.seat = patch.seat.trim();
  if (patch.passengerName !== undefined) next.passengerName = patch.passengerName.trim();
  if (patch.notes !== undefined) next.notes = patch.notes.trim();
  if (patch.barcode !== undefined) next.barcode = patch.barcode;
  if (patch.fileName !== undefined) next.fileName = patch.fileName.trim();
  if (patch.file !== undefined && patch.file !== ticket.file) {
    next.file = patch.file;
    next.fileKind = patch.file ? (patch.fileKind ?? null) : null;
  }
  // L'événement lié du planning suit le billet, mais seulement pour ce qui vient de changer :
  // on ne remet pas par-dessus un horaire corrigé entre-temps dans le planning.
  // Il est mis à jour AVANT le billet : s'il est refusé, rien n'a changé.
  const event = ticket.planEventId ? db.get('planEvents', ticket.planEventId) : undefined;
  if (event && event.ownerId === actorId && startsAt) {
    const eventPatch: Parameters<typeof updatePlanEvent>[1] = {};
    // Une excursion reste une excursion et un logement un logement, quel que soit le type de leur billet.
    if (next.type !== undefined && next.type !== ticket.type && !livesByItself(event)) eventPatch.type = ticketTypeToPlanType(next.type);
    if (next.title !== undefined && next.title !== ticket.title) eventPatch.title = next.title;
    if (next.location !== undefined && next.location !== ticket.location) eventPatch.location = next.location;
    if (next.reference !== undefined && next.reference !== ticket.reference) eventPatch.reference = next.reference;
    if (next.timezone !== undefined && next.timezone !== ticket.timezone) {
      eventPatch.startTimezone = next.timezone ?? trip.timezone;
    }
    if (next.startsAt !== undefined && next.startsAt !== ticket.startsAt) {
      eventPatch.startsAt = startsAt;
      // Heure retirée : plus de rappel à minuit.
      if (atMidnight(startsAt, next.timezone ?? ticket.timezone ?? trip.timezone)) eventPatch.reminders = [];
      // L'heure de fin (arrivée) saisie dans le planning se décale d'autant : la durée est conservée.
      // Exception : si seul le fuseau a été corrigé (même heure affichée), l'arrivée reste l'instant saisi,
      // tant qu'elle ne se retrouve pas avant le nouveau départ.
      if (event.endsAt) {
        const onlyZoneFixed =
          !!ticket.startsAt &&
          !!ticket.timezone &&
          !!next.timezone &&
          next.timezone !== ticket.timezone &&
          sameWallTime(ticket.startsAt, ticket.timezone, startsAt, next.timezone);
        if (!onlyZoneFixed || Date.parse(event.endsAt) < Date.parse(startsAt)) {
          const shift = new Date(startsAt).getTime() - new Date(event.startsAt).getTime();
          eventPatch.endsAt = new Date(new Date(event.endsAt).getTime() + shift).toISOString();
        }
      }
    }
    if (Object.keys(eventPatch).length > 0) await updatePlanEvent(event.id, eventPatch, actorId);
  }

  const updated = db.update('tickets', ticketId, next) ?? ticket;
  if (!updated.startsAt) releaseJourneys(ticketId, null, actorId);
  else syncJourneysForCurrentUser();
  if (next.file !== undefined) await deleteFile(ticket.file);

  // Plus de date sur le billet : l'événement n'a plus de sens. Une excursion ou un logement, si : ils ont leurs propres jours.
  if (event && event.ownerId === actorId && !updated.startsAt) {
    if (livesByItself(event)) {
      await updatePlanEvent(event.id, { ticketId: null }, actorId);
      db.update('tickets', ticketId, { planEventId: null });
    } else await deletePlanEvent(event.id, actorId);
  }
  return db.get('tickets', ticketId) ?? updated;
}

/** Vrai si deux instants affichent la même date et la même heure, chacun dans son fuseau. */
function sameWallTime(isoA: ISODateTime, tzA: TimeZone, isoB: ISODateTime, tzB: TimeZone): boolean {
  const a = utcToZonedParts(isoA, tzA);
  const b = utcToZonedParts(isoB, tzB);
  return a.year === b.year && a.month === b.month && a.day === b.day && a.hour === b.hour && a.minute === b.minute;
}

/**
 * Passe le billet en privé, partagé au groupe ou à certains. Ses étapes du programme (l'aller, et le retour s'il tient sur le même
 * billet) prennent le même réglage : un billet redevenu privé ne laisse pas traîner un horaire visible de tous.
 */
export async function setTicketShare(ticketId: ID, share: ShareSettings, actorId: ID): Promise<Ticket> {
  const updated = applyShare('tickets', ticketId, share, actorId);
  // Une excursion ou un logement garde son propre partage ; et l'étape de deux voyageurs suit le billet qu'elle ouvre.
  const events = db.list('planEvents', (event) => event.ticketId === ticketId && event.ownerId === actorId && !livesByItself(event));
  for (const event of events) await setPlanEventShare(event.id, { visibility: updated.visibility, sharedWith: updated.sharedWith }, actorId);
  return updated;
}

/** Supprime le billet, son fichier et (par défaut) les étapes du programme qui en venaient. */
export async function deleteTicket(
  ticketId: ID,
  actorId: ID,
  options: { keepPlanEvent?: boolean } = {},
): Promise<void> {
  const ticket = requireRow('tickets', ticketId);
  requireCanManage(ticket, actorId);
  const others = db.list('tickets', (one) => one.tripId === ticket.tripId && one.id !== ticketId);
  const events = eventsOfTicket(ticket, db.list('planEvents', (event) => event.tripId === ticket.tripId));
  const leaving = new Set(options.keepPlanEvent ? [] : eventsLeavingWith(ticket, events, others).map((event) => event.id));
  db.remove('tickets', ticketId);
  await deleteFile(ticket.file);
  const kept = events.filter((event) => !leaving.has(event.id));
  releaseJourneys(ticketId, kept.find((event) => event.id === ticket.planEventId)?.id ?? null, actorId);
  // L'étape gardée ouvre le billet de l'autre voyageur, s'il y en a un.
  for (const event of kept) {
    if (event.ticketId === ticketId) db.update('planEvents', event.id, { ticketId: others.find((one) => one.planEventId === event.id)?.id ?? null });
  }
  for (const id of leaving) await deletePlanEvent(id, actorId);
}
