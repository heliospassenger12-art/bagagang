/** Valeurs proposées à la création d'un événement ou d'une excursion. */
import { parseISODate, todayISO } from '@/domain/dates';
import { FIRST_SLOT_MINUTES, firstFreeSlot } from '@/domain/freeSlot';
import type { ISODate, PlanEvent, Trip } from '@/domain/types';

/**
 * Date proposée à la création : le premier créneau libre du programme (jamais pendant le vol
 * d'arrivée ni avant, voir `firstFreeSlot`), le jour demandé s'il y en a un, sinon dès le premier
 * jour du voyage (rien si le voyage est terminé et qu'aucun jour n'est demandé). L'heure est celle
 * du voyage, posée telle quelle dans le sélecteur (converti à l'enregistrement).
 */
export function defaultStart(trip: Trip, events: readonly PlanEvent[], day?: ISODate | null): Date | null {
  if (!day && trip.endDate < todayISO()) return null;
  const slot = firstFreeSlot({ trip, events, day: day || null });
  const date = parseISODate(slot?.day ?? (day || trip.startDate));
  if (Number.isNaN(date.getTime())) return null;
  const minutes = slot?.minutes ?? FIRST_SLOT_MINUTES;
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
}
