/** Valeurs proposées à la création d'un événement ou d'une excursion. */
import { parseISODate, todayISO, toISODate } from '@/domain/dates';
import { FIRST_SLOT_MINUTES, firstFreeSlot, type SlotEvent } from '@/domain/freeSlot';
import type { ISODate, Trip } from '@/domain/types';
import { lastPickedDate } from '@/ui';

/**
 * Date proposée à la création : le jour demandé, sinon la dernière date choisie dans ce voyage (jamais un jour déjà passé tant qu'il
 * dure), sinon le premier créneau libre (jamais pendant un trajet ni avant l'arrivée, voir `firstFreeSlot`). Rien si le voyage est
 * terminé et qu'aucun jour n'est demandé. `events` : ce qui prend mon temps (`useMyTime`). L'heure est celle du voyage, posée telle
 * quelle dans le sélecteur (convertie à l'enregistrement).
 */
export function defaultStart(trip: Trip, events: readonly SlotEvent[], asked?: ISODate | null, now = Date.now()): Date | null {
  const today = todayISO(new Date(now), trip.timezone);
  const over = trip.endDate < today;
  const last = lastPickedDate(trip.id);
  const lastDay = last ? toISODate(last) : null;
  const kept = lastDay && lastDay >= trip.startDate && lastDay <= trip.endDate && (over || lastDay >= today) ? lastDay : null;
  const day = asked || kept;
  if (!day && over) return null;
  const slot = firstFreeSlot({ trip, events, day: day || null, now });
  const date = parseISODate(slot?.day ?? (day || trip.startDate));
  if (Number.isNaN(date.getTime())) return null;
  const minutes = slot?.minutes ?? FIRST_SLOT_MINUTES;
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
}
