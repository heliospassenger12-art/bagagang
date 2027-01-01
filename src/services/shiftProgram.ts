/**
 * Les dates du voyage changent : proposer de décaler le programme d'autant. Une réservation (billet, trajet, référence écrite) garde SA
 * date : le changer ici ne la changerait pas chez la compagnie. Chaque étape garde son heure, à l'heure du lieu.
 */
import { db } from '@/data/db';
import { addDays, diffDays, utcToZonedParts, zonedDayOf, zonedWallTimeToUtc } from '@/domain/dates';
import { isTransport } from '@/domain/itinerary';
import { canReschedule } from '@/domain/stepVoices';
import type { ID, ISODate, ISODateTime, PlanEvent, TimeZone, Trip } from '@/domain/types';

import { updatePlanEvent } from './planning';
import { carriesVoices, movePlanEvent } from './stepVoices';

const isBooked = (event: PlanEvent): boolean => event.ticketId !== null || event.reference.trim() !== '' || isTransport(event.type);

export interface ProgramShift {
  days: number;
  /** Les étapes qui suivent le voyage. */
  steps: ID[];
  /** Les réservations, qui gardent leur date. */
  booked: number;
}

/** Ce qui suivrait, `null` s'il n'y a rien à proposer. Les étapes déjà passées ne bougent pas. */
export function programShift(before: Pick<Trip, 'id' | 'startDate'>, startDate: ISODate, actorId: ID, now = Date.now()): ProgramShift | null {
  const trip = db.get('trips', before.id);
  const days = diffDays(before.startDate, startDate);
  if (!trip || days === 0) return null;
  const mine = db.list('planEvents', (event) => event.tripId === trip.id && Date.parse(event.startsAt) > now && canReschedule(event, actorId, trip) && (event.ownerId === actorId || carriesVoices(trip.id)));
  const steps = mine.filter((event) => !isBooked(event)).map((event) => event.id);
  return steps.length > 0 ? { days, steps, booked: mine.length - steps.length } : null;
}

export function shifted(iso: ISODateTime, tz: TimeZone, days: number): ISODateTime {
  const { hour, minute } = utcToZonedParts(iso, tz);
  const [year, month, day] = addDays(zonedDayOf(iso, tz), days).split('-').map(Number);
  return zonedWallTimeToUtc({ year: year!, month: month!, day: day!, hour, minute }, tz);
}

/** Décale, étape par étape : une qui échoue ne retient pas les autres. Renvoie combien ont suivi. */
export async function shiftProgram(shift: ProgramShift, actorId: ID): Promise<number> {
  let moved = 0;
  for (const id of shift.steps) {
    const event = db.get('planEvents', id);
    if (!event) continue;
    const startsAt = shifted(event.startsAt, event.startTimezone, shift.days);
    try {
      if (event.ownerId === actorId) await updatePlanEvent(id, { startsAt, endsAt: event.endsAt && shifted(event.endsAt, event.endTimezone ?? event.startTimezone, shift.days) }, actorId);
      else await movePlanEvent(id, startsAt, actorId);
      moved += 1;
    } catch (error) {
      console.warn('[programme] étape non décalée', error);
    }
  }
  return moved;
}
