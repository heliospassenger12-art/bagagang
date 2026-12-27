/** « Maintenant / Ensuite » : ce que quelqu'un a de prévu à cet instant, puis juste après (aujourd'hui ou demain). */
import { addDays, zonedDayOf } from './dates';
import { isAttending } from './subgroups';
import type { ID, PlanEvent, Subgroup, Trip } from './types';

export interface TodayPlan {
  /** En cours : commencé, pas encore fini. */
  now: PlanEvent | null;
  /** Le prochain, aujourd'hui ou demain. */
  next: PlanEvent | null;
  /** Le prochain est demain, à l'heure de son lieu. */
  nextIsTomorrow: boolean;
}

/**
 * Seulement ce à quoi `userId` participe (donc ce que cette personne voit). Le logement n'y est pas : il dure tout le
 * séjour. Une étape sans heure de fin n'est jamais dite « en cours » : on ne sait pas quand elle finit.
 */
export function todayPlan(events: readonly PlanEvent[], userId: ID, trip: Pick<Trip, 'memberIds'>, subgroups: readonly Subgroup[], now: number): TodayPlan {
  const mine = events
    .filter((event) => event.type !== 'lodging' && isAttending(event, userId, trip, subgroups))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const running = mine.filter((event) => Date.parse(event.startsAt) <= now && !!event.endsAt && Date.parse(event.endsAt) > now);
  const coming = mine.find((event) => Date.parse(event.startsAt) > now) ?? null;
  if (!coming) return { now: running.at(-1) ?? null, next: null, nextIsTomorrow: false };
  const today = zonedDayOf(new Date(now).toISOString(), coming.startTimezone);
  const day = zonedDayOf(coming.startsAt, coming.startTimezone);
  const nextIsTomorrow = day === addDays(today, 1);
  return { now: running.at(-1) ?? null, next: day === today || nextIsTomorrow ? coming : null, nextIsTomorrow };
}
