/**
 * « Qui est en route ? » : qui voyage en ce moment, d'après les trajets montrés dans le chat du gang.
 *
 * Rien d'autre n'est lu : ni les billets, ni le programme, ni la position de qui que ce soit. Un trajet disparaît quand
 * son auteur retire son message, quitte le voyage, ou trois heures après l'arrivée.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { journeyPhase, journeyTimes, sameRide, type Journey, type JourneyPhase } from './journey';
import type { ChatMessage, ID, JourneyAttachment, Trip } from './types';

export interface SharedJourney {
  /** Le message qui le porte. */
  id: ID;
  userId: ID;
  attachment: JourneyAttachment;
  journey: Journey;
  phase: JourneyPhase;
}

type JourneyMessage = Pick<ChatMessage, 'id' | 'tripId' | 'senderId' | 'kind' | 'status' | 'updatedAt' | 'attachment'>;

/** Le trajet porté par un message, s'il en porte un. */
export function journeyIn(message: Pick<ChatMessage, 'kind' | 'attachment'> | null | undefined): JourneyAttachment | null {
  return message?.kind === 'attachment' && message.attachment?.type === 'journey' ? message.attachment : null;
}

const RANK: Record<JourneyPhase, number> = { moving: 0, due: 1, arrived: 2, soon: 3, planned: 4, over: 5 };

function byMoment(a: Pick<SharedJourney, 'journey' | 'phase'>, b: Pick<SharedJourney, 'journey' | 'phase'>): number {
  const rank = RANK[a.phase] - RANK[b.phase];
  if (rank !== 0) return rank;
  const [x, y] = [journeyTimes(a.journey), journeyTimes(b.journey)];
  return a.phase === 'soon' || a.phase === 'planned' ? x.start - y.start : x.end - y.end;
}

export interface JourneyViewer {
  trip: Pick<Trip, 'id' | 'memberIds'>;
  me: ID;
  /** Personnes que j'ai bloquées : je ne vois pas leurs trajets, comme je ne vois pas leurs messages. */
  blocked?: readonly ID[];
  now: number;
}

/** Les trajets que cette personne voit, en route d'abord. Un seul par personne et par billet : le dernier écrit. */
export function sharedJourneys(messages: readonly JourneyMessage[], { trip, me, blocked = [], now }: JourneyViewer): SharedJourney[] {
  const last = new Map<string, { message: JourneyMessage; attachment: JourneyAttachment }>();
  for (const message of messages) {
    const attachment = journeyIn(message);
    if (!attachment || message.tripId !== trip.id || !trip.memberIds.includes(message.senderId)) continue;
    if (message.senderId !== me && (message.status !== 'sent' || blocked.includes(message.senderId))) continue;
    const key = `${message.senderId}|${attachment.refId}`;
    const before = last.get(key);
    if (!before || before.message.updatedAt < message.updatedAt) last.set(key, { message, attachment });
  }
  return [...last.values()]
    .map(({ message, attachment }) => ({
      id: message.id,
      userId: message.senderId,
      attachment,
      journey: attachment.journey,
      phase: journeyPhase(attachment.journey, now),
    }))
    .filter(({ phase }) => phase !== 'over')
    .sort(byMoment);
}

/** Mon trajet déjà montré pour cet événement ou ce billet : l'un comme l'autre peut en être l'origine. */
export function myJourney(messages: readonly JourneyMessage[], me: ID, refIds: readonly (ID | null | undefined)[]): { id: ID; attachment: JourneyAttachment } | null {
  let found: JourneyMessage | null = null;
  for (const message of messages) {
    const attachment = journeyIn(message);
    if (!attachment || message.senderId !== me || !refIds.includes(attachment.refId)) continue;
    if (!found || found.updatedAt < message.updatedAt) found = message;
  }
  const attachment = journeyIn(found);
  return found && attachment ? { id: found.id, attachment } : null;
}

/** Un véhicule à l'écran, et ceux qui sont dedans. */
export interface Ride {
  /** Le trajet qui lui donne sa place : celui dont on a eu des nouvelles en dernier. */
  lead: SharedJourney;
  people: SharedJourney[];
}

const lastWord = ({ journey }: SharedJourney): number => Math.max(Date.parse(journey.delay?.at ?? '') || 0, Date.parse(journey.arrivedAt ?? '') || 0);

/** Même vol, même train : un seul véhicule. L'ordre reçu est gardé. */
export function ridesOf(journeys: readonly SharedJourney[]): Ride[] {
  const rides: Ride[] = [];
  for (const one of journeys) {
    const ride = rides.find(({ lead }) => sameRide(lead.journey, one.journey));
    if (!ride) rides.push({ lead: one, people: [one] });
    else {
      ride.people.push(one);
      if (lastWord(one) > lastWord(ride.lead)) ride.lead = one;
    }
  }
  return rides;
}

/** Ceux de la page du voyage : en route, tout juste arrivés, ou qui partent dans la journée. Les autres avant moi. */
export function ridesForToday(rides: readonly Ride[], me: ID): Ride[] {
  const onlyMe = (ride: Ride) => ride.people.every(({ userId }) => userId === me);
  return rides
    .filter(({ lead }) => lead.phase !== 'planned')
    .map((ride, index) => ({ ride, index }))
    .sort((a, b) => RANK[a.ride.lead.phase] - RANK[b.ride.lead.phase] || Number(onlyMe(a.ride)) - Number(onlyMe(b.ride)) || a.index - b.index)
    .map(({ ride }) => ride);
}
