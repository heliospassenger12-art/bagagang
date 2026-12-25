/** Valeurs proposées à la création d'un événement ou d'une excursion. */
import { parseISODate, todayISO, toISODate } from '@/domain/dates';
import { FIRST_SLOT_MINUTES, firstFreeSlot } from '@/domain/freeSlot';
import type { ISODate, PlanEvent, Trip } from '@/domain/types';
import { lastPickedDate } from '@/ui';

/**
 * Date proposée à la création : le jour demandé, sinon la dernière date choisie dans ce voyage, sinon le premier créneau libre du programme (jamais pendant le vol
 * d'arrivée ni avant, voir `firstFreeSlot`), le jour demandé s'il y en a un, sinon dès le premier
 * jour du voyage (rien si le voyage est terminé et qu'aucun jour n'est demandé). L'heure est celle
 * du voyage, posée telle quelle dans le sélecteur (converti à l'enregistrement).
 */
export function defaultStart(trip: Trip, events: readonly PlanEvent[], asked?: ISODate | null): Date | null {
  const last = lastPickedDate(trip.id);
  const lastDay = last ? toISODate(last) : null;
  const day = asked || (lastDay && lastDay >= trip.startDate && lastDay <= trip.endDate ? lastDay : null);
  if (!day && trip.endDate < todayISO()) return null;
  const slot = firstFreeSlot({ trip, events, day: day || null });
  const date = parseISODate(slot?.day ?? (day || trip.startDate));
  if (Number.isNaN(date.getTime())) return null;
  const minutes = slot?.minutes ?? FIRST_SLOT_MINUTES;
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
}
