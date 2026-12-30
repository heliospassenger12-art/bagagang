/** « Maintenant / Ensuite » : ce que quelqu'un a de prévu à cet instant, puis juste après (aujourd'hui ou demain). */
import { addDays, zonedDayOf } from './dates';
import { eventDay, startTimeKnown } from './eventTime';
import { isAttending } from './subgroups';
import type { ID, PlanEvent, Subgroup, Trip } from './types';

export interface TodayPlan {
  /** En cours : commencé, pas encore fini. */
  now: PlanEvent | null;
  /** Le prochain, aujourd'hui ou demain. */
  next: PlanEvent | null;
  /** Le prochain est demain, à l'heure de son lieu. */
  nextIsTomorrow: boolean;
  /** Prévu aujourd'hui, sans qu'on en sache l'heure (un billet lu sans son horaire). */
  someTime: PlanEvent | null;
}

/**
 * Seulement ce à quoi `userId` participe (donc ce que cette personne voit). Le logement n'y est pas : il dure tout le
 * séjour. Une étape sans heure de fin n'est jamais dite « en cours » : on ne sait pas quand elle finit. Une étape sans
 * heure du tout ne commence pas « à minuit » : elle est dite à part, toute la journée.
 */
export function todayPlan(events: readonly PlanEvent[], userId: ID, trip: Pick<Trip, 'memberIds'>, subgroups: readonly Subgroup[], now: number): TodayPlan {
  const mine = events
    .filter((event) => event.type !== 'lodging' && isAttending(event, userId, trip, subgroups))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const dayNow = (event: PlanEvent) => zonedDayOf(new Date(now).toISOString(), event.startTimezone);
  const running = mine.filter((event) => startTimeKnown(event) && Date.parse(event.startsAt) <= now && !!event.endsAt && Date.parse(event.endsAt) > now);
  const plan = { now: running.at(-1) ?? null, someTime: mine.find((event) => !startTimeKnown(event) && eventDay(event) === dayNow(event)) ?? null };
  const coming = mine.find((event) => Date.parse(event.startsAt) > now) ?? null;
  if (!coming) return { ...plan, next: null, nextIsTomorrow: false };
  const nextIsTomorrow = eventDay(coming) === addDays(dayNow(coming), 1);
  return { ...plan, next: eventDay(coming) === dayNow(coming) || nextIsTomorrow ? coming : null, nextIsTomorrow };
}
