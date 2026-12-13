/**
 * Planning (vols, trains, hébergements, activités…) : toutes les écritures.
 * Un événement est privé par défaut ; seul son propriétaire le modifie, le
 * supprime ou change son partage. Chaque écriture relance la synchronisation
 * des rappels (notifications locales).
 */
import { db } from '@/data/db';
import { newEntity, newId } from '@/data/ids';
import { PRIVATE, normalizeShare, type ShareSettings } from '@/domain/permissions';
import { defaultReminders } from '@/domain/reminders';
import type { ID, ISODateTime, PlanEvent, PlanEventType, Reminder, Ticket, TimeZone } from '@/domain/types';

import { ServiceError } from './errors';
import { applyShare, requireCanManage, requireRow, requireText, requireTripMember } from './guards';
import { syncRemindersForCurrentUser } from './reminderSync';

export interface PlanEventInput {
  type: PlanEventType;
  title: string;
  /** Instant UTC du début (voir `pickerDateToUtc` dans src/domain/dates). */
  startsAt: ISODateTime;
  /** Fuseau du lieu de départ : c'est dans ce fuseau que l'heure est affichée. */
  startTimezone: TimeZone;
  endsAt?: ISODateTime | null;
  endTimezone?: TimeZone | null;
  location?: string;
  endLocation?: string;
  /** N° de vol, de train ou de réservation. */
  reference?: string;
  notes?: string;
  ticketId?: ID | null;
  /** Rappels (minutes avant + libellé). Absent = rappels conseillés pour ce type d'événement. */
  reminders?: { offsetMinutes: number; label: string }[];
  /** Privé par défaut. */
  share?: ShareSettings;
}

function validInstant(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

/** Nettoie les rappels : pas de doublon de délai, délais positifs, du plus lointain au plus proche. */
function buildReminders(list: { offsetMinutes: number; label: string }[], previous: Reminder[] = []): Reminder[] {
  const byOffset = new Map<number, Reminder>();
  for (const entry of list) {
    const offsetMinutes = Math.max(0, Math.round(entry.offsetMinutes));
    if (!Number.isFinite(offsetMinutes) || byOffset.has(offsetMinutes)) continue;
    // On garde l'identifiant d'un rappel inchangé : sa notification n'est pas reprogrammée pour rien.
    const existing = previous.find((reminder) => reminder.offsetMinutes === offsetMinutes);
    byOffset.set(offsetMinutes, {
      id: existing?.id ?? newId(),
      offsetMinutes,
      label: entry.label.trim() || 'Rappel',
    });
  }
  return Array.from(byOffset.values()).sort((a, b) => b.offsetMinutes - a.offsetMinutes);
}

function checkDates(startsAt: string, endsAt: string | null | undefined): void {
  if (!validInstant(startsAt)) throw new ServiceError('invalid', 'startsAt');
  if (endsAt && (!validInstant(endsAt) || Date.parse(endsAt) < Date.parse(startsAt))) {
    throw new ServiceError('invalid', 'endsAt');
  }
}

export async function createPlanEvent(tripId: ID, input: PlanEventInput, actorId: ID): Promise<PlanEvent> {
  const trip = requireTripMember(tripId, actorId);
  checkDates(input.startsAt, input.endsAt);
  const event: PlanEvent = {
    ...newEntity(),
    tripId,
    type: input.type,
    title: requireText(input.title, 'title'),
    startsAt: new Date(input.startsAt).toISOString(),
    startTimezone: input.startTimezone,
    endsAt: input.endsAt ? new Date(input.endsAt).toISOString() : null,
    endTimezone: input.endsAt ? (input.endTimezone ?? input.startTimezone) : null,
    location: (input.location ?? '').trim(),
    endLocation: (input.endLocation ?? '').trim(),
    reference: (input.reference ?? '').trim(),
    notes: (input.notes ?? '').trim(),
    ticketId: input.ticketId ?? null,
    reminders: buildReminders(input.reminders ?? defaultReminders(input.type)),
    ownerId: actorId,
    ...normalizeShare(input.share ?? PRIVATE, actorId, trip),
  };
  db.insert('planEvents', event);
  void syncRemindersForCurrentUser();
  return event;
}

export async function updatePlanEvent(
  eventId: ID,
  patch: Partial<Omit<PlanEventInput, 'share'>>,
  actorId: ID,
): Promise<PlanEvent> {
  const event = requireRow('planEvents', eventId);
  requireCanManage(event, actorId);
  const startsAt = patch.startsAt ?? event.startsAt;
  const endsAt = patch.endsAt === undefined ? event.endsAt : patch.endsAt;
  checkDates(startsAt, endsAt);
  const next: Partial<PlanEvent> = {
    startsAt: new Date(startsAt).toISOString(),
    endsAt: endsAt ? new Date(endsAt).toISOString() : null,
  };
  if (patch.type !== undefined) next.type = patch.type;
  if (patch.title !== undefined) next.title = requireText(patch.title, 'title');
  if (patch.startTimezone !== undefined) next.startTimezone = patch.startTimezone;
  next.endTimezone = endsAt
    ? (patch.endTimezone ?? event.endTimezone ?? patch.startTimezone ?? event.startTimezone)
    : null;
  if (patch.location !== undefined) next.location = patch.location.trim();
  if (patch.endLocation !== undefined) next.endLocation = patch.endLocation.trim();
  if (patch.reference !== undefined) next.reference = patch.reference.trim();
  if (patch.notes !== undefined) next.notes = patch.notes.trim();
  if (patch.ticketId !== undefined) next.ticketId = patch.ticketId;
  if (patch.reminders !== undefined) next.reminders = buildReminders(patch.reminders, event.reminders);
  const updated = db.update('planEvents', eventId, next) ?? event;

  // Le billet lié suit l'événement (titre, horaire, lieu, référence) : sans cela le billet
  // afficherait encore l'ancien horaire après une correction faite dans le planning.
  const ticket = updated.ticketId ? db.get('tickets', updated.ticketId) : undefined;
  if (ticket && ticket.ownerId === actorId && ticket.planEventId === eventId) {
    const mirror: Partial<Ticket> = {};
    if (patch.title !== undefined) mirror.title = updated.title;
    if (patch.startsAt !== undefined) mirror.startsAt = updated.startsAt;
    if (patch.startTimezone !== undefined) mirror.timezone = updated.startTimezone;
    if (patch.location !== undefined) mirror.location = updated.location;
    if (patch.reference !== undefined) mirror.reference = updated.reference;
    if (Object.keys(mirror).length > 0) db.update('tickets', ticket.id, mirror);
  }

  void syncRemindersForCurrentUser();
  return updated;
}

/** Passe l'événement en privé, partagé au groupe ou à certains participants. */
export async function setPlanEventShare(eventId: ID, share: ShareSettings, actorId: ID): Promise<PlanEvent> {
  const updated = applyShare('planEvents', eventId, share, actorId);
  void syncRemindersForCurrentUser();
  return updated;
}

export async function deletePlanEvent(eventId: ID, actorId: ID): Promise<void> {
  const event = requireRow('planEvents', eventId);
  requireCanManage(event, actorId);
  db.remove('planEvents', eventId);
  // Le billet d'origine, s'il existe, n'est pas supprimé : on retire seulement le lien.
  db.list('tickets', (ticket) => ticket.planEventId === eventId).forEach((ticket) =>
    db.update('tickets', ticket.id, { planEventId: null }),
  );
  void syncRemindersForCurrentUser();
}
