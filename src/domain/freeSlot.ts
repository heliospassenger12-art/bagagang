/**
 * Créneau proposé par défaut pour un nouvel événement (formulaire du planning, « Ajouter au
 * programme » de Découvrir). Logique PURE, testée dans freeSlot.test.ts.
 *
 * Règles :
 * - jamais AVANT l'arrivée : les transports du premier jour (et ceux qui partent avant le voyage)
 *   sont l'arrivée ; on propose au plus tôt une heure après qu'ils sont arrivés ;
 * - jamais pendant un autre événement du programme (vol, visite…), avec une heure de battement
 *   après un transport (sortir de l'aéroport, de la gare). Sans heure d'arrivée, un transport dure le temps habituel d'un tel
 *   trajet (jamais affiché) ; sans aucune heure, il prend sa journée : on ne sait pas quand on sera là ;
 * - jamais dans le passé pendant le voyage (`now`), ni après le départ du dernier jour ;
 * - à une heure où l'on va dans ce genre d'endroit, quand on le connaît (`startsOn`, voir `visitHours.ts`) ;
 * - un hébergement, une voiture louée pour plusieurs jours ou un événement très long ne bloque rien : c'est un « fond » ; une
 *   excursion bloque toute sa durée, du rendez-vous au retour ;
 * - de 9 h à 22 h, par demi-heure, à l'heure du voyage ; premier jour qui a de la place ;
 * - road trip : seulement les jours où l'on est sur place (`days`), l'après-midi quand on arrive d'une autre ville.
 */
import { addDays, zonedDayOf } from './dates';
import { startTimeKnown } from './eventTime';
import { endPointOf, isTransport, startPointOf } from './itinerary';
import { kmBetween, usualMinutes, VEHICLE_OF_EVENT } from './journey';
import { slotInstant, slotOf, tripDayList } from './places';
import { BACKGROUND_HOURS, isBackgroundEvent } from './subgroups';
import type { ISODate, PlanEvent, TimeZone, Trip } from './types';

/** Battement après un transport, en minutes. */
export const TRANSPORT_BUFFER_MINUTES = 60;
/** Première heure proposée (9 h). */
export const FIRST_SLOT_MINUTES = 9 * 60;
/** L'événement doit être fini à 22 h. */
export const LAST_SLOT_END_MINUTES = 22 * 60;
/** Le jour où l'on change de ville (ou le jour de l'arrivée, sans billet), on roule le matin : rien avant 14 h. */
export const TRAVEL_DAY_MINUTES = 14 * 60;
/** Pas d'activité dans les 2 h qui précèdent le départ, le dernier jour. */
export const DEPARTURE_MARGIN_MINUTES = 120;
/** Pas entre deux heures essayées. */
export const SLOT_STEP_MINUTES = 30;

const DEFAULT_EVENT_MINUTES = 60;
/** Transport dont on ne sait ni l'arrivée ni la distance : trois heures, comme partout (`eventEnd`). */
const OPEN_TRANSPORT_MINUTES = 180;
const MINUTE = 60_000;
/** Dernière heure qu'on propose quand la journée est finie. */
const LAST_START_MINUTES = 23 * 60 + 30;

export type SlotEvent = Pick<PlanEvent, 'id' | 'type' | 'startsAt' | 'endsAt'> &
  Partial<Pick<PlanEvent, 'notes' | 'startTimezone' | 'reminders' | 'latitude' | 'longitude' | 'endLatitude' | 'endLongitude'>>;

/** On peut commencer entre ces deux heures, comprises (minutes depuis minuit). */
export interface StartRange {
  from: number;
  to: number;
}

/** Un jour où l'on peut y aller, et à partir de quelle heure (9 h d'office). */
export interface SlotDay {
  day: ISODate;
  from?: number;
}

export interface FreeSlotInput {
  trip: Pick<Trip, 'startDate' | 'endDate' | 'timezone'>;
  /** Événements du programme de la personne (ceux qu'elle voit ET où elle va). */
  events: readonly SlotEvent[];
  /** Jour imposé (choisi dans l'itinéraire) ; sinon le premier jour du voyage qui a de la place. */
  day?: ISODate | null;
  /** Les seuls jours où l'on est à cet endroit (`daysNearPlace`) ; vide ou absent : tous ceux du voyage. */
  days?: readonly SlotDay[];
  /** Durée de l'événement à placer, en minutes (60 par défaut). */
  durationMin?: number;
  /** Les heures où l'on y va ce jour-là, la meilleure d'abord (`visitStarts`) ; vide : fermé. Absent : toute la journée. */
  startsOn?: (day: ISODate) => readonly StartRange[];
  /** L'heure qu'il est : tant que le voyage dure, ni jour ni heure déjà passés (sauf un jour demandé). */
  now?: number;
}

export interface FreeSlot {
  day: ISODate;
  /** Minutes depuis minuit, à l'heure du voyage. */
  minutes: number;
}

export interface Busy {
  start: number;
  end: number;
}

/** Heure de début connue ? Sans fuseau (un trajet dit au gang), elle l'est toujours. */
export function startSaid({ startsAt, startTimezone, reminders = [] }: SlotEvent): boolean {
  return !startTimezone || startTimeKnown({ startsAt, startTimezone, reminders });
}

const endOf = (event: SlotEvent): number => (event.endsAt ? Date.parse(event.endsAt) : Number.NaN);

/** Un vrai trajet. Une voiture gardée plus de douze heures est une location : elle ne prend pas la journée. */
function isLeg(event: SlotEvent): boolean {
  return isTransport(event.type) && !(event.type === 'car' && endOf(event) - Date.parse(event.startsAt) > BACKGROUND_HOURS * 60 * MINUTE);
}

/** L'heure d'arrivée est écrite quelque part ; sinon elle se calcule, et ne s'affiche pas. */
export const endSaid = (event: SlotEvent): boolean => endOf(event) > Date.parse(event.startsAt);

/** Durée d'un transport dont on ne sait pas l'arrivée, d'après ses deux points. Sert à ne rien proposer pendant : jamais affichée. */
function transportMinutes(event: SlotEvent): number {
  const vehicle = VEHICLE_OF_EVENT[event.type];
  const from = startPointOf(event);
  const to = endPointOf(event);
  return vehicle && from && to ? usualMinutes(vehicle, kmBetween(from, to)) : OPEN_TRANSPORT_MINUTES;
}

/** Plage occupée par un événement (battement compris après un transport), `null` s'il ne bloque rien. */
export function busyOf(event: SlotEvent): Busy | null {
  const start = Date.parse(event.startsAt);
  if (Number.isNaN(start)) return null;
  const said = endSaid(event);
  // Un transport bloque toujours (même un long vol), avec un battement à l'arrivée.
  if (isLeg(event)) {
    if (!startSaid(event)) return { start, end: Math.max(said ? endOf(event) : start, endOfDay(event.startsAt, event.startTimezone!)) };
    return { start, end: (said ? endOf(event) : start + transportMinutes(event) * MINUTE) + TRANSPORT_BUFFER_MINUTES * MINUTE };
  }
  if (isBackgroundEvent(event)) return null;
  return { start, end: said ? endOf(event) : start + DEFAULT_EVENT_MINUTES * MINUTE };
}

/** Place d'un événement sur une journée : sans battement, une heure quand on ne sait pas. */
export function shownSpan(event: SlotEvent): Busy | null {
  const busy = busyOf(event);
  if (!busy || !isLeg(event)) return busy;
  return { start: busy.start, end: startSaid(event) ? busy.end - TRANSPORT_BUFFER_MINUTES * MINUTE : busy.start + DEFAULT_EVENT_MINUTES * MINUTE };
}

/** Ce que je fais déjà pendant `event`. Un trajet compte même sans heure d'arrivée écrite ; un hôtel, une heure inconnue, jamais. */
export function meanwhile<T extends SlotEvent>(event: SlotEvent, others: readonly T[]): T[] {
  const spanOf = (one: SlotEvent) => (startSaid(one) ? shownSpan(one) : null);
  const span = spanOf(event);
  if (!span) return [];
  return others.filter((other) => {
    const taken = other.id === event.id ? null : spanOf(other);
    return !!taken && span.start < taken.end && taken.start < span.end;
  });
}

function endOfDay(iso: string, tz: TimeZone): number {
  return Date.parse(slotInstant(addDays(zonedDayOf(iso, tz), 1), 0, tz));
}

/** Instant (ms) avant lequel on ne propose rien : fin des transports d'arrivée + battement. */
export function arrivalInstant(trip: FreeSlotInput['trip'], events: readonly SlotEvent[]): number | null {
  let latest: number | null = null;
  for (const event of events) {
    if (!isLeg(event)) continue;
    const start = Date.parse(event.startsAt);
    if (Number.isNaN(start) || slotOf(event.startsAt, trip.timezone).day > trip.startDate) continue;
    const busy = busyOf(event);
    if (busy && (latest === null || busy.end > latest)) latest = busy.end;
  }
  return latest;
}

/** Les départs de ce jour-là, du premier au dernier. */
function departures(day: ISODate, tz: TimeZone, events: readonly SlotEvent[]): number[] {
  return events
    .filter((event) => isLeg(event) && slotOf(event.startsAt, tz).day === day)
    .map((event) => Date.parse(event.startsAt))
    .filter((start) => !Number.isNaN(start))
    .sort((a, b) => a - b);
}

/**
 * Quand on est sur place (ms) : une heure après l'arrivée, jusqu'à deux heures avant le premier départ du dernier jour ; `null` : on
 * ne sait pas. Un seul jour : le premier transport amène, le dernier ramène. `begun` : l'arrivée est derrière nous, on organise la suite.
 */
export function onSite(trip: FreeSlotInput['trip'], events: readonly SlotEvent[], begun = false): { from: number | null; until: number | null } {
  const leaving = departures(trip.endDate, trip.timezone, events);
  const oneDay = trip.startDate === trip.endDate;
  const back = !oneDay || begun ? leaving[0] : leaving.length > 1 ? leaving[leaving.length - 1] : undefined;
  const arriving = oneDay && back !== undefined ? events.filter((event) => !isLeg(event) || Date.parse(event.startsAt) < back) : events;
  return { from: begun ? null : arrivalInstant(trip, arriving), until: back === undefined ? null : back - DEPARTURE_MARGIN_MINUTES * MINUTE };
}

const stepsBetween = (from: number, to: number): number[] => {
  const first = Math.ceil(from / SLOT_STEP_MINUTES) * SLOT_STEP_MINUTES;
  return to < first ? [] : Array.from({ length: Math.floor((to - first) / SLOT_STEP_MINUTES) + 1 }, (_, index) => first + index * SLOT_STEP_MINUTES);
};

/** L'heure de la case touchée (« mardi matin »), ramenée à la plus proche où l'on va dans ce genre d'endroit. Fermé ce jour-là : inchangée. */
export function askedStart(minutes: number, ranges: readonly StartRange[]): number {
  const possible = ranges.flatMap(({ from, to }) => stepsBetween(from, to));
  return possible.length === 0 ? minutes : possible.reduce((best, one) => (Math.abs(one - minutes) < Math.abs(best - minutes) ? one : best));
}

/** Les jours et les heures qu'on peut encore choisir : tant que le voyage dure, rien de déjà passé. Tout est passé : on range ses souvenirs. */
export function stillAhead(days: readonly ISODate[], minutes: readonly number[], now: number, tz: TimeZone): { days: readonly ISODate[]; slotsOn: (day: ISODate) => readonly number[] } {
  const clock = slotOf(new Date(now).toISOString(), tz);
  const left = minutes.filter((one) => one >= clock.minutes);
  const ahead = days.filter((day) => day > clock.day || (day === clock.day && left.length > 0));
  return ahead.length === 0 ? { days, slotsOn: () => minutes } : { days: ahead, slotsOn: (day) => (day === clock.day ? left : minutes) };
}

/**
 * Premier créneau libre (voir les règles en tête du fichier). `null` si le voyage n'a aucun jour. Si rien n'est libre, on propose
 * quand même la première heure possible : l'écran dit alors ce qui tombe en même temps.
 */
export function firstFreeSlot({ trip, events, day, days: near = [], durationMin = DEFAULT_EVENT_MINUTES, startsOn, now }: FreeSlotInput): FreeSlot | null {
  const tz = trip.timezone;
  const every = (day ? [day] : tripDayList(trip.startDate, trip.endDate)).map((one): SlotDay => ({ day: one }));
  // Voyage fini : on range ses souvenirs, tous les jours se valent. Un jour passé demandé reste le jour demandé.
  const clock = now === undefined ? null : slotOf(new Date(now).toISOString(), tz);
  const today = clock && clock.day <= trip.endDate && !(day && day < clock.day) ? clock : null;
  const ahead = (list: readonly SlotDay[]) => (today ? list.filter((one) => one.day >= today.day) : [...list]);
  const days = [!day && near.length > 0 ? ahead(near) : [], ahead(every), every].find((list) => list.length > 0);
  if (!days) return null;

  const length = Math.max(SLOT_STEP_MINUTES, Math.round(durationMin)) * MINUTE;
  const busy = events.map(busyOf).filter((item): item is Busy => !!item);
  const { from: arrival, until: leaving } = onSite(trip, events);
  const soonest = Math.max(arrival ?? -Infinity, today && now !== undefined ? now : -Infinity);
  const latest = leaving ?? Infinity;
  const startAt = (slot: FreeSlot) => Date.parse(slotInstant(slot.day, slot.minutes, tz));

  const starts = days.flatMap(({ day: one, from }): FreeSlot[] => {
    // Le jour de l'arrivée, sans billet : on ne visite pas à 10 h du matin (sauf si l'on y est déjà).
    const travelling = !!startsOn && one === trip.startDate && one < trip.endDate && arrival === null && today?.day !== one;
    const least = Math.max(from ?? 0, travelling ? TRAVEL_DAY_MINUTES : 0);
    const ranges = startsOn ? startsOn(one) : [{ from: FIRST_SLOT_MINUTES, to: LAST_SLOT_END_MINUTES - length / MINUTE }];
    return ranges.flatMap((range) => stepsBetween(Math.max(range.from, least), range.to).map((minutes) => ({ day: one, minutes })));
  });
  const possible = starts.filter((slot) => startAt(slot) >= soonest && startAt(slot) + length <= latest);
  const free = possible.find((slot) => !busy.some((item) => startAt(slot) < item.end && item.start < startAt(slot) + length));
  if (free ?? possible[0]) return free ?? possible[0];
  // Ce soir, tout est fermé : la prochaine demi-heure plutôt qu'une heure passée.
  if (today && days[0].day === today.day) return { day: today.day, minutes: Math.min(stepsBetween(today.minutes, 24 * 60)[0] ?? LAST_START_MINUTES, LAST_START_MINUTES) };
  return { day: days[0].day, minutes: days[0].from ?? FIRST_SLOT_MINUTES };
}
