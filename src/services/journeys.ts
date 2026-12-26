/**
 * « Qui est en route ? » : montrer SON trajet au gang, dire un retard, dire qu'on est arrivé, ne plus le montrer.
 *
 * Un trajet est un message du chat (donc chiffré comme lui) écrit par le voyageur, et par lui seul. Il ne porte que le
 * véhicule, deux villes, les heures et, si la personne le veut, le numéro du vol ou du train : jamais le billet, la place,
 * la référence, ni la position du téléphone. Le retirer du chat, c'est ne plus le montrer.
 */
import { db } from '@/data/db';
import { newEntity, newId } from '@/data/ids';
import { session } from '@/data/session';
import { followSource, journeyPhase, journeyText, readJourney, withArrival, withDelay, withoutDelay, type Journey, type JourneySource } from '@/domain/journey';
import { journeyIn, myJourney } from '@/domain/onTheWay';
import { isAttending, visibleSubgroups } from '@/domain/subgroups';
import type { ChatMessage, ID, JourneyAttachment, PlanEvent, Ticket, Trip } from '@/domain/types';

import { ServiceError } from './errors';
import { requireRow, requireTripMember } from './guards';

export interface ShareJourneyInput {
  journey: Journey;
  /** D'où il vient. Ni l'un ni l'autre : un trajet en voiture, sans billet. */
  eventId?: ID | null;
  ticketId?: ID | null;
}

const sourceOf = (row: PlanEvent | Ticket): JourneySource | null =>
  row.startsAt ? { startsAt: row.startsAt, endsAt: 'endsAt' in row ? row.endsAt : null } : null;

/**
 * On ne montre que SON trajet : le billet (ou l'événement) est à soi, ou tout le groupe le voit déjà et l'on y va.
 * Sinon, le montrer dirait à tous ce que quelqu'un n'a dit qu'à certains.
 */
function requireMine(row: PlanEvent | Ticket, trip: Trip, actorId: ID): void {
  if (row.tripId !== trip.id) throw new ServiceError('invalid', 'item of another trip');
  if (row.ownerId === actorId) return;
  if (row.visibility !== 'group') throw new ServiceError('forbidden', 'not your journey');
  const groups = visibleSubgroups(db.list('subgroups', (group) => group.tripId === trip.id), actorId);
  if ('startTimezone' in row && !isAttending(row, actorId, trip, groups)) throw new ServiceError('forbidden', 'not attending');
}

function requireShowable(value: Journey): Journey {
  const journey = readJourney(value);
  if (!journey || journeyPhase(journey, Date.now()) === 'over') throw new ServiceError('invalid', 'journey');
  return journey;
}

/** Montre un trajet au gang. Le même billet montré deux fois : le premier est corrigé, pas doublé. */
export async function shareJourney(tripId: ID, { journey: value, eventId, ticketId }: ShareJourneyInput, actorId: ID): Promise<ChatMessage> {
  const trip = requireTripMember(tripId, actorId);
  const event = eventId ? requireRow('planEvents', eventId) : null;
  const ticket = !event && ticketId ? requireRow('tickets', ticketId) : null;
  const row = event ?? ticket;
  if (row) requireMine(row, trip, actorId);
  const journey = requireShowable(value);
  const source = row && sourceOf(row);

  const known = row ? myJourney(db.list('messages', (message) => message.tripId === tripId), actorId, [row.id, row === event ? event?.ticketId : ticket?.planEventId]) : null;
  const attachment: JourneyAttachment = { type: 'journey', refId: row?.id ?? newId(), journey, ...(source ? { source } : null) };
  if (known) return write(known.id, attachment);
  return db.insert('messages', {
    ...newEntity(),
    tripId,
    senderId: actorId,
    kind: 'attachment',
    text: journeyText(journey),
    mediaFile: null,
    mediaThumbnailFile: null,
    mediaWidth: null,
    mediaHeight: null,
    durationMs: null,
    replyToId: null,
    reactions: {},
    readBy: [actorId],
    status: 'sent',
    attachment,
  });
}

function write(messageId: ID, attachment: JourneyAttachment): ChatMessage {
  const updated = db.update('messages', messageId, { attachment, text: journeyText(attachment.journey) });
  if (!updated) throw new ServiceError('not-found', `messages/${messageId}`);
  return updated;
}

/** Le voyageur seul change son trajet : personne ne le dit en retard, ni arrivé, à sa place. */
function requireMyJourney(messageId: ID, actorId: ID): JourneyAttachment {
  const message = requireRow('messages', messageId);
  const attachment = journeyIn(message);
  if (!attachment) throw new ServiceError('invalid', 'not a journey');
  if (message.senderId !== actorId) throw new ServiceError('forbidden', 'not your journey');
  requireTripMember(message.tripId, actorId);
  return attachment;
}

/** Corrige les villes, les heures ou le numéro d'un trajet déjà montré. */
export async function editJourney(messageId: ID, value: Journey, actorId: ID): Promise<ChatMessage> {
  const attachment = requireMyJourney(messageId, actorId);
  const row = db.get('planEvents', attachment.refId) ?? db.get('tickets', attachment.refId);
  const source = row && sourceOf(row);
  return write(messageId, { type: 'journey', refId: attachment.refId, journey: requireShowable(value), ...(source ? { source } : null) });
}

/** « J'ai du retard ». Zéro minute : finalement, il est à l'heure. */
export async function delayJourney(messageId: ID, minutes: number, actorId: ID): Promise<ChatMessage> {
  const attachment = requireMyJourney(messageId, actorId);
  if (!Number.isFinite(minutes) || minutes < 0) throw new ServiceError('invalid', 'delay');
  const now = Date.now();
  const { journey } = attachment;
  return write(messageId, { ...attachment, journey: requireShowable(minutes === 0 ? withoutDelay(journey, now) : withDelay(journey, minutes, now)) });
}

/** « Je suis bien arrivé ». */
export async function arriveJourney(messageId: ID, actorId: ID): Promise<ChatMessage> {
  const attachment = requireMyJourney(messageId, actorId);
  return write(messageId, { ...attachment, journey: withArrival(requireShowable(attachment.journey), Date.now()) });
}

/** Ne plus le montrer : le message disparaît chez tout le monde. */
export async function stopJourney(messageId: ID, actorId: ID): Promise<void> {
  requireMyJourney(messageId, actorId);
  db.remove('messages', messageId);
}

// ---------------------------------------------------------------------------
// Quand le billet ou l'événement change
// ---------------------------------------------------------------------------

/**
 * Remet mes trajets montrés à l'heure de leur événement (déplacé par moi ici, sur un autre téléphone, ou par la personne
 * qui l'a mis au programme). Un événement absent ne prouve rien (il n'est peut-être pas encore arrivé) : on ne retire rien.
 * Ne lève jamais d'erreur.
 */
export function syncJourneysForCurrentUser(): void {
  const me = session.get().currentUserId;
  if (!me) return;
  try {
    for (const message of db.list('messages', (one) => one.senderId === me && !!journeyIn(one))) {
      const attachment = journeyIn(message);
      const row = attachment && (db.get('planEvents', attachment.refId) ?? db.get('tickets', attachment.refId));
      const source = row && sourceOf(row);
      if (!attachment?.source || !source || journeyPhase(attachment.journey, Date.now()) === 'over') continue;
      const journey = followSource(attachment.journey, attachment.source, source);
      if (journey) write(message.id, { ...attachment, journey, source });
    }
  } catch (error) {
    console.warn('[trajets] mise à jour impossible', error);
  }
}

/** L'événement ou le billet disparaît : le trajet suit celui qui reste (`heirId`), sinon on ne le montre plus. */
export function releaseJourneys(goneId: ID, heirId: ID | null, actorId: ID): void {
  for (const message of db.list('messages', (one) => one.senderId === actorId && journeyIn(one)?.refId === goneId)) {
    const attachment = journeyIn(message);
    if (heirId && attachment) db.update('messages', message.id, { attachment: { ...attachment, refId: heirId } });
    else db.remove('messages', message.id);
  }
}
