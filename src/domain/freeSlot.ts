/**
 * Créneau proposé par défaut pour un nouvel événement (formulaire du planning, « Ajouter au
 * programme » de Découvrir). Logique PURE, testée dans freeSlot.test.ts.
 *
 * Règles :
 * - jamais AVANT l'arrivée : les transports du premier jour (et ceux qui partent avant le voyage)
 *   sont l'arrivée ; on propose au plus tôt une heure après qu'ils sont arrivés ;
 * - jamais pendant un autre événement du programme (vol, visite…), avec une heure de battement
 *   après un transport (sortir de l'aéroport, de la gare) ;
 * - un hébergement ou un événement très long (location de voiture) ne bloque rien : c'est un « fond » ; une excursion
 *   bloque toute sa durée, du rendez-vous au retour ;
 * - de 9 h à 22 h, par demi-heure, à l'heure du voyage ; premier jour qui a de la place ;
 * - road trip : seulement les jours où l'on est sur place (`days`), l'après-midi quand on arrive d'une autre ville.
 */
import { isTransport } from './itinerary';
import { slotInstant, slotOf, tripDayList } from './places';
import { isBackgroundEvent } from './subgroups';
import type { ISODate, PlanEvent, Trip } from './types';

/** Battement après un transport, en minutes. */
export const TRANSPORT_BUFFER_MINUTES = 60;
/** Première heure proposée (9 h). */
export const FIRST_SLOT_MINUTES = 9 * 60;
/** L'événement doit être fini à 22 h. */
export const LAST_SLOT_END_MINUTES = 22 * 60;
/** Le jour où l'on change de ville, on roule le matin : rien avant 14 h. */
export const TRAVEL_DAY_MINUTES = 14 * 60;
/** Pas entre deux heures essayées. */
export const SLOT_STEP_MINUTES = 30;

const DEFAULT_EVENT_MINUTES = 60;
const MINUTE = 60_000;

export type SlotEvent = Pick<PlanEvent, 'id' | 'type' | 'startsAt' | 'endsAt'> & { notes?: string };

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

/** Plage occupée par un événement (battement compris après un transport), `null` s'il ne bloque rien. */
export function busyOf(event: SlotEvent): Busy | null {
  const start = Date.parse(event.startsAt);
  if (Number.isNaN(start)) return null;
  const parsedEnd = event.endsAt ? Date.parse(event.endsAt) : Number.NaN;
  const end = Number.isNaN(parsedEnd) || parsedEnd <= start ? start + DEFAULT_EVENT_MINUTES * MINUTE : parsedEnd;
  // Un transport bloque toujours (même un long vol), avec un battement à l'arrivée.
  if (isTransport(event.type)) return { start, end: end + TRANSPORT_BUFFER_MINUTES * MINUTE };
  if (isBackgroundEvent(event)) return null;
  return { start, end };
}

/** Instant (ms) avant lequel on ne propose rien : fin des transports d'arrivée + battement. */
export function arrivalInstant(trip: FreeSlotInput['trip'], events: readonly SlotEvent[]): number | null {
  let latest: number | null = null;
  for (const event of events) {
    if (!isTransport(event.type)) continue;
    const start = Date.parse(event.startsAt);
    if (Number.isNaN(start) || slotOf(event.startsAt, trip.timezone).day > trip.startDate) continue;
    const busy = busyOf(event);
    if (busy && (latest === null || busy.end > latest)) latest = busy.end;
  }
  return latest;
}

/**
 * Premier créneau libre (voir les règles en tête du fichier). `null` si le voyage n'a aucun jour.
 * Si aucun créneau n'est libre, on propose quand même 9 h le jour demandé (ou le premier jour).
 */
export function firstFreeSlot({ trip, events, day, days: near = [], durationMin = DEFAULT_EVENT_MINUTES }: FreeSlotInput): FreeSlot | null {
  const every = (day ? [day] : tripDayList(trip.startDate, trip.endDate)).map((one): SlotDay => ({ day: one }));
  const days = !day && near.length > 0 ? near : every;
  if (days.length === 0) return null;
  const length = Math.max(SLOT_STEP_MINUTES, Math.round(durationMin)) * MINUTE;
  const busy = events.map(busyOf).filter((item): item is Busy => !!item);
  const notBefore = arrivalInstant(trip, events);
  for (const { day: candidateDay, from = FIRST_SLOT_MINUTES } of days) {
    for (let minutes = from; minutes * MINUTE + length <= LAST_SLOT_END_MINUTES * MINUTE; minutes += SLOT_STEP_MINUTES) {
      const start = Date.parse(slotInstant(candidateDay, minutes, trip.timezone));
      if (Number.isNaN(start)) break;
      const end = start + length;
      if (notBefore !== null && start < notBefore) continue;
      if (busy.some((item) => start < item.end && item.start < end)) continue;
      return { day: candidateDay, minutes };
    }
  }
  return { day: days[0].day, minutes: days[0].from ?? FIRST_SLOT_MINUTES };
}
