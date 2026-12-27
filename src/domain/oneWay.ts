/**
 * Aller simple : un voyage dont on ne connaît QUE le départ (demande du propriétaire, 27/12). Fichier PUR.
 *
 * - `Trip.oneWay` : pas de retour prévu. L'app ne montre alors JAMAIS de date de fin ni de durée.
 * - `Trip.endDate` reste rempli : c'est la fin de la période À ORGANISER (agenda, valise, idées), pas un retour. Elle couvre
 *   une semaine, ou les nuits du road trip, et avance avec les jours pendant le voyage (`rollingTrip`).
 * - En ligne, aucune colonne de plus : `end_date` vaut `OPEN_END`, que tout le groupe relit comme « sans retour » (`sync.ts`).
 */
import { addDays, formatDateRange, ONE_WAY_LAST_DAY, todayISO } from './dates';
import { parseRoute } from './roadTrip';
import type { ISODate, Trip } from './types';

/** Date de fin envoyée quand il n'y a pas de retour prévu. */
export const OPEN_END: ISODate = '9999-12-31';
/** Jours à organiser, départ compris. */
const SPAN_DAYS = 7;

type Dates = Pick<Trip, 'startDate' | 'endDate' | 'oneWay'>;

/** Dernier jour à organiser d'un aller simple. */
export function oneWaySpanEnd(startDate: ISODate, destination: string): ISODate {
  const nights = parseRoute(destination).reduce((sum, stop) => sum + (stop.nights ?? 0), 0);
  return addDays(startDate, Math.max(SPAN_DAYS - 1, Math.min(nights, ONE_WAY_LAST_DAY)));
}

/** Pendant un aller simple, il reste toujours une semaine à organiser. Un voyage avec retour revient tel quel. */
export function rollingTrip<T extends Dates>(trip: T, today: ISODate = todayISO()): T {
  if (!trip.oneWay) return trip;
  const limit = addDays(trip.startDate, ONE_WAY_LAST_DAY);
  const ahead = addDays(today, SPAN_DAYS - 1);
  const wanted = ahead < limit ? ahead : limit;
  return wanted > trip.endDate ? { ...trip, endDate: wanted } : trip;
}

/** « 12–15 mai 2027 », ou « Dès le 12 mai 2027 » sans retour prévu. */
export function formatTripDates(trip: Dates): string {
  if (!trip.oneWay) return formatDateRange(trip.startDate, trip.endDate);
  const start = formatDateRange(trip.startDate, trip.startDate);
  return start && `Dès le ${start}`;
}

/** Fin à MONTRER quand il faut deux dates (générique d'un film) : le départ seul, sans retour prévu. */
export function shownEnd(trip: Dates): ISODate {
  return trip.oneWay ? trip.startDate : trip.endDate;
}
