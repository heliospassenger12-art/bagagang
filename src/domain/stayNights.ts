/**
 * Où dort-on chaque nuit du voyage ? L'étape « Logement » n'est faite que lorsque TOUTES les nuits ont un toit (essai du
 * 30/12 : trois nuits réservées sur neuf cochaient l'étape). Fonctions PURES, testées dans stayNights.test.ts.
 */
import { addDays, diffDays, zonedDayOf } from './dates';
import { eventDay } from './eventTime';
import { isTransport } from './itinerary';
import type { ISODate, PlanEvent, Trip } from './types';

type Night = Pick<PlanEvent, 'type' | 'startsAt' | 'startTimezone' | 'endsAt' | 'endTimezone'>;

/**
 * Nuits du voyage sans toit, désignées par leur soir. Un trajet de nuit (train couchettes, long vol, croisière) en est un.
 * Aller simple : on ne sait pas combien de nuits, rien ne manque.
 */
export function nightsLeft(trip: Pick<Trip, 'startDate' | 'endDate' | 'oneWay'>, events: readonly Night[]): ISODate[] {
  if (trip.oneWay) return [];
  const covered = events
    .filter((event) => event.endsAt && (event.type === 'lodging' || isTransport(event.type)))
    .map((event) => ({ from: eventDay(event), to: zonedDayOf(event.endsAt!, event.endTimezone ?? event.startTimezone) }));
  return Array.from({ length: Math.max(0, diffDays(trip.startDate, trip.endDate)) }, (_, index) => addDays(trip.startDate, index)).filter(
    (night) => !covered.some(({ from, to }) => from <= night && night < to),
  );
}

/** La première suite de nuits sans toit : arrivée ce soir-là, départ le matin d'après la dernière. */
export function firstGap(nights: readonly ISODate[]): { from: ISODate; to: ISODate } | null {
  const [from] = nights;
  if (!from) return null;
  let to = addDays(from, 1);
  while (nights.includes(to)) to = addDays(to, 1);
  return { from, to };
}

/** Où l'on dort le soir de ce jour-là : le dernier arrivé l'emporte (on change d'hôtel). Un logement sans date de départ dure jusqu'au suivant. */
export function stayOn<T extends Night>(events: readonly T[], day: ISODate): T | null {
  return (
    events
      .filter((event) => event.type === 'lodging' && eventDay(event) <= day && (!event.endsAt || day < zonedDayOf(event.endsAt, event.endTimezone ?? event.startTimezone)))
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .at(-1) ?? null
  );
}
