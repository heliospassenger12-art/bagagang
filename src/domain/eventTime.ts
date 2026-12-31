/**
 * L'heure d'une étape du programme, quand on ne la connaît pas. La base n'a pas de case « heure inconnue » : une
 * réservation ou un billet dont on ne sait que le JOUR est rangé à 0 h, SANS rappel. Partout, une telle étape dure sa
 * journée entière (jamais « passée » le matin même) et n'affiche jamais « 00:00 ». Fonctions PURES.
 */
import { addDays, zonedDayOf } from './dates';
import { isTransport } from './itinerary';
import { slotInstant, slotOf } from './places';
import type { ISODate, ISODateTime, PlanEvent, TimeZone } from './types';

type StartTime = Pick<PlanEvent, 'startsAt' | 'startTimezone' | 'reminders'>;
export type EventSpan = StartTime & Pick<PlanEvent, 'type' | 'endsAt' | 'endTimezone'>;

const HOUR = 3_600_000;
/** Sans heure de fin, une étape compte pour une heure, un trajet pour trois (on est encore à bord). Sert à ranger, jamais à afficher. */
const OPEN_HOURS = 1;
const OPEN_JOURNEY_HOURS = 3;

/** 0 h pile, à l'heure du lieu. */
export function atMidnight(iso: ISODateTime, tz: TimeZone): boolean {
  return slotOf(iso, tz).minutes === 0;
}

/** Heure de début connue : autre que minuit, ou minuit avec un rappel (un vrai départ à minuit). */
export function startTimeKnown(event: StartTime): boolean {
  return !atMidnight(event.startsAt, event.startTimezone) || event.reminders.length > 0;
}

/**
 * Chez soi ou chez des proches : un logement créé sans rappel ni billet, à une heure posée par l'app (jamais 0 h, qui dit
 * une réservation importée sans heure d'arrivée). Ni heures ni rappels à l'écran : on n'y fait pas de « check-in ».
 */
export function isHomeStay(event: StartTime & Pick<PlanEvent, 'type' | 'ticketId'>): boolean {
  return event.type === 'lodging' && event.reminders.length === 0 && !event.ticketId && startTimeKnown(event);
}

/** Heure de fin connue. On ne quitte pas un logement « à minuit », et une étape sans heure de début n'en a pas à la fin : seul le jour compte alors. */
export function endTimeKnown(event: EventSpan): boolean {
  if (!event.endsAt) return false;
  return !atMidnight(event.endsAt, event.endTimezone ?? event.startTimezone) || (event.type !== 'lodging' && startTimeKnown(event));
}

/** Fin du jour (0 h le lendemain), à l'heure du lieu. */
function endOfDay(iso: ISODateTime, tz: TimeZone): number {
  return Date.parse(slotInstant(addDays(zonedDayOf(iso, tz), 1), 0, tz));
}

/** Instant (en millisecondes) où l'étape est finie : sa fin, le soir du jour dont on ne sait pas l'heure, ou un moment après son début. */
export function eventEnd(event: EventSpan): number {
  const start = Date.parse(event.startsAt);
  if (Number.isNaN(start)) return Number.NaN;
  const end = event.endsAt ? Date.parse(event.endsAt) : Number.NaN;
  if (!Number.isNaN(end)) return endTimeKnown(event) ? end : endOfDay(event.endsAt!, event.endTimezone ?? event.startTimezone);
  if (!startTimeKnown(event)) return endOfDay(event.startsAt, event.startTimezone);
  return start + (isTransport(event.type) ? OPEN_JOURNEY_HOURS : OPEN_HOURS) * HOUR;
}

/** Jour du début, à l'heure du lieu. */
export function eventDay(event: Pick<PlanEvent, 'startsAt' | 'startTimezone'>): ISODate {
  return zonedDayOf(event.startsAt, event.startTimezone);
}
