/**
 * Brouillon de programme : à partir des envies du groupe, de la météo et de ce qui est déjà au
 * planning, l'app propose qui fait quoi, quel jour, à quelle heure. Logique PURE, testée dans
 * programDraft.test.ts. Rien n'entre au planning sans que quelqu'un le valide (`src/services/program.ts`).
 *
 * Règles :
 * - les envies les plus demandées passent en premier ;
 * - une envie « dehors » va le jour au meilleur temps, une envie « à l'abri » plutôt un jour de pluie ;
 * - les lieux proches sont regroupés le même jour (moins de trajets) ;
 * - matin 9 h 30 – 12 h 30, après-midi 14 h – 18 h 30, soirée 21 h – 23 h 30 (concerts, bars, spectacles) ;
 * - jamais sur un événement déjà prévu, jamais avant l'arrivée ni dans les 2 h avant le départ ;
 * - pas de journée à trois visites à côté d'une journée vide : on en décale une (`fillEmptyDays`) ;
 * - 30 min de battement entre deux activités ; les jours bien remplis sont évités (équilibre) ;
 * - déjeuner et dîner sont réservés (créneaux libres « à choisir ») : l'app n'invente aucun restaurant ;
 *   une envie « à table » (restaurant aimé, « Fruits de mer ») remplit un de ces repas, de préférence le
 *   dîner, un jour où l'on est déjà dans le quartier ;
 * - une envie qui ne trouve pas de place est rendue dans `leftOver`, jamais oubliée en silence ;
 * - les événements locaux choisis (concert, match…, `fixed`) ont une heure imposée : ils passent
 *   avant tout le reste ; l'envie qu'ils réalisent n'est plus placée ailleurs ; s'ils tombent sur un
 *   événement déjà prévu, ils sont rendus dans `clashes`.
 */
import { AGENDA_START_HOUR } from './dayAgenda';
import { isExcursion } from './excursion';
import { arrivalInstant, busyOf, TRANSPORT_BUFFER_MINUTES, type Busy, type SlotEvent } from './freeSlot';
import { haversineMeters, isTransport, type GeoPoint } from './itinerary';
import { slotInstant, slotOf } from './places';
import type { InterestProfile } from './interests';
import { ideaKey, isMealIdea } from './wishes';
import { addDays, diffDays } from './dates';
import { outdoorScore, type DayWeather } from './weather';
import type { ISODate, InterestTheme, TimeZone } from './types';

const MINUTE = 60_000;
/** Battement entre deux activités (trajet), en minutes. */
export const GAP_MINUTES = 30;
/** Pas d'activité dans les 2 h qui précèdent un transport de départ (le dernier jour). */
export const DEPARTURE_MARGIN_MINUTES = 120;
/** Durée par défaut d'une envie sans durée connue. */
export const DEFAULT_WISH_MINUTES = 120;

type Window = 'morning' | 'afternoon' | 'evening';
const WINDOWS: Record<Window, { start: number; end: number }> = {
  morning: { start: 9 * 60 + 30, end: 12 * 60 + 30 },
  afternoon: { start: 14 * 60, end: 18 * 60 + 30 },
  evening: { start: 21 * 60, end: 23 * 60 + 30 },
};
const MEALS = {
  lunch: { start: 12 * 60 + 30, end: 14 * 60 },
  dinner: { start: 19 * 60 + 30, end: 21 * 60 },
} as const;
export type MealKind = keyof typeof MEALS;

// Envies qui se font le soir (comparées sur `ideaKey`, mots entiers).
const EVENING_WORDS = ['concert', 'spectacle', 'cabaret', 'opera', 'theatre', 'bar', 'bars', 'cocktail', 'cocktails', 'boite', 'club', 'soiree', 'karaoke', 'casino', 'nuit'];

/** Envie à faire en soirée (concert, bar, spectacle…). */
export function isEveningWish(title: string): boolean {
  const key = ` ${ideaKey(title)} `;
  return EVENING_WORDS.some((word) => key.includes(` ${word} `));
}

export interface DraftWish {
  /** `place:<id>` ou `idea:<clé>`. */
  key: string;
  title: string;
  /** Nombre de personnes qui la veulent. */
  votes: number;
  /** Parmi elles, combien y tiennent absolument (incontournable). Placé en premier. */
  musts?: number;
  /** Personnes qui ont répondu « Pourquoi pas » : départage deux envies à égalité. */
  maybes?: number;
  outdoor: boolean | null;
  durationMin: number | null;
  point: GeoPoint | null;
  /** Se fait à table : remplit un déjeuner ou un dîner. */
  meal?: boolean;
  /** Moment conseillé (indication de l'IA) ; sinon deviné d'après le titre. */
  moment?: WishMoment;
}

export type WishMoment = 'morning' | 'afternoon' | 'evening';

const WINDOW_ORDER: Record<WishMoment, Window[]> = {
  morning: ['morning', 'afternoon'],
  afternoon: ['afternoon', 'morning'],
  evening: ['evening', 'afternoon'],
};

/** Événement local choisi (heure imposée, page officielle), voir src/domain/localEvents.ts. */
export interface FixedEvent {
  /** `event:<id>`. */
  key: string;
  title: string;
  startsAt: string;
  endsAt: string;
  venue: string;
  point: GeoPoint | null;
  url: string;
  /** L'envie qu'il réalise (elle n'est plus placée ailleurs), ou `null`. */
  wishKey: string | null;
}

export interface DraftInput {
  days: readonly ISODate[];
  timezone: TimeZone;
  /** Événements déjà au programme (ceux que la personne voit). */
  events: readonly SlotEvent[];
  weather: readonly DayWeather[];
  wishes: readonly DraftWish[];
  /** Réserver déjeuner et dîner (par défaut oui). */
  meals?: boolean;
  /** Événements locaux choisis, à heure fixe. */
  fixed?: readonly FixedEvent[];
  /**
   * Vrai premier jour du voyage. L'heure d'arrivée ne compte que si `days[0]` est ce jour-là
   * (pendant le voyage, on organise à partir de demain : plus d'arrivée à attendre).
   * Absent : `days[0]`.
   */
  tripStart?: ISODate;
}

export type DraftReason = 'niceWeather' | 'shelter' | 'nearby' | null;

export type DraftSlot =
  | { kind: 'wish'; day: ISODate; startsAt: string; endsAt: string; wish: DraftWish; reason: DraftReason }
  /** `wish` : l'envie « à table » qui remplit ce repas ; `null` : restaurant à choisir. */
  | { kind: 'meal'; day: ISODate; startsAt: string; endsAt: string; meal: MealKind; wish: DraftWish | null }
  | { kind: 'event'; day: ISODate; startsAt: string; endsAt: string; event: FixedEvent };

/** Un moment de la journée où rien n'est prévu : une case vide à remplir (ou à laisser libre). */
export interface FreeMoment {
  moment: WishMoment;
  startsAt: string;
  endsAt: string;
}

/** Un moment précis d'un jour : la case vide que la personne a touchée pour la remplir. */
export interface SlotTarget {
  day: ISODate;
  moment: WishMoment;
}

/** Début d'un moment de la journée (minutes depuis minuit) : 9 h 30, 14 h, 21 h. */
export function momentStartMinutes(moment: WishMoment): number {
  return WINDOWS[moment].start;
}

/** Un événement DÉJÀ au programme ce jour-là (l'écran retrouve son titre par `id`). */
export interface PlannedItem {
  id: string;
  startsAt: string;
  endsAt: string;
}

export interface DraftDay {
  day: ISODate;
  weather: DayWeather | null;
  slots: DraftSlot[];
  /** Ce qui est déjà au programme ce jour-là (hors hébergement et autres « fonds ») : montré, jamais reproposé. */
  planned: PlannedItem[];
  /** Matin, après-midi ou soir sans envie ni événement (jamais avant l'arrivée ni après le départ). */
  free: FreeMoment[];
}

export interface ProgramDraft {
  days: DraftDay[];
  /** Envies sans place (voyage trop court, journées déjà pleines). */
  leftOver: DraftWish[];
  /** Événements choisis qui tombent sur un événement déjà prévu (ou hors des jours organisés). */
  clashes: FixedEvent[];
}

interface DayState {
  day: ISODate;
  weather: DayWeather | null;
  busy: Busy[];
  notBefore: number | null;
  notAfter: number | null;
  slots: DraftSlot[];
  points: GeoPoint[];
  /** Événements déjà au programme, à leurs heures réelles (sans battement). */
  planned: readonly PlannedSpan[];
}

interface PlannedSpan extends PlannedItem {
  start: number;
  end: number;
  /** Excursion de plusieurs jours : montrée chaque jour qu'elle occupe. */
  everyDay: boolean;
}

/** Heures réelles d'un événement du programme, `null` s'il ne bloque rien (hébergement, date illisible). */
function plannedSpan(event: SlotEvent): PlannedSpan | null {
  const busy = busyOf(event);
  if (!busy) return null;
  const end = isTransport(event.type) ? busy.end - TRANSPORT_BUFFER_MINUTES * MINUTE : busy.end;
  return { id: event.id, startsAt: new Date(busy.start).toISOString(), endsAt: new Date(end).toISOString(), start: busy.start, end, everyDay: isExcursion(event) };
}

/** L'événement occupe-t-il une partie de ce jour, entre 6 h et minuit (un retour à 2 h du matin ne compte pas) ? */
function inWakingHours(item: PlannedSpan, day: ISODate, tz: TimeZone): boolean {
  return item.start < Date.parse(slotInstant(addDays(day, 1), 0, tz)) && Date.parse(slotInstant(day, AGENDA_START_HOUR * 60, tz)) < item.end;
}

function departureLimit(day: ISODate, lastDay: ISODate, tz: TimeZone, events: readonly SlotEvent[]): number | null {
  if (day !== lastDay) return null;
  let earliest: number | null = null;
  for (const event of events) {
    if (!isTransport(event.type) || slotOf(event.startsAt, tz).day !== day) continue;
    const start = Date.parse(event.startsAt);
    if (!Number.isNaN(start) && (earliest === null || start < earliest)) earliest = start;
  }
  return earliest === null ? null : earliest - DEPARTURE_MARGIN_MINUTES * MINUTE;
}

function isFree(state: DayState, start: number, end: number): boolean {
  if (state.notBefore !== null && start < state.notBefore) return false;
  if (state.notAfter !== null && end > state.notAfter) return false;
  return !state.busy.some((item) => start < item.end && item.start < end);
}

/** Premier début libre dans la plage `window` pour `minutes` minutes, ou `null`. */
function findStart(state: DayState, range: { start: number; end: number }, minutes: number, tz: TimeZone): number | null {
  for (let at = range.start; at + minutes <= range.end; at += 30) {
    const start = Date.parse(slotInstant(state.day, at, tz));
    if (Number.isNaN(start)) return null;
    if (isFree(state, start, start + minutes * MINUTE)) return start;
  }
  return null;
}

/**
 * Les moments de la journée restés vides : aucune envie ni événement n'y tombe, et une heure y est libre.
 * Un moment où quelque chose est DÉJÀ au programme n'est jamais « libre », même s'il y reste une heure.
 */
function freeMoments(state: DayState, tz: TimeZone): FreeMoment[] {
  const out: FreeMoment[] = [];
  for (const moment of Object.keys(WINDOWS) as Window[]) {
    const range = WINDOWS[moment];
    const start = Date.parse(slotInstant(state.day, range.start, tz));
    const end = Date.parse(slotInstant(state.day, range.end, tz));
    if (Number.isNaN(start) || Number.isNaN(end)) continue;
    const taken = state.slots.some((slot) => slot.kind !== 'meal' && Date.parse(slot.startsAt) < end && start < Date.parse(slot.endsAt));
    const planned = state.planned.some((item) => item.start < end && start < item.end);
    if (taken || planned || findStart(state, range, 60, tz) === null) continue;
    out.push({ moment, startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString() });
  }
  return out;
}

function centroid(points: readonly GeoPoint[]): GeoPoint | null {
  if (points.length === 0) return null;
  return {
    latitude: points.reduce((sum, point) => sum + point.latitude, 0) / points.length,
    longitude: points.reduce((sum, point) => sum + point.longitude, 0) / points.length,
  };
}

function dayScore(state: DayState, wish: DraftWish, index: number): number {
  let score = -state.slots.filter((slot) => slot.kind !== 'meal').length * 1.5 - index * 0.01;
  const weather = outdoorScore(state.weather);
  if (wish.outdoor === true) score += weather * 4;
  if (wish.outdoor === false) score += (3 - weather) * 1.5;
  const center = centroid(state.points);
  if (wish.point && center) {
    const km = haversineMeters(wish.point, center) / 1000;
    score += km <= 2 ? 4 : -Math.min(km, 10) * 0.4;
  }
  return score;
}

function reasonOf(state: DayState, wish: DraftWish): DraftReason {
  const weather = outdoorScore(state.weather);
  if (wish.outdoor === true && state.weather && weather >= 1.5) return 'niceWeather';
  if (wish.outdoor === false && state.weather && weather < 1.5) return 'shelter';
  const center = centroid(state.points);
  if (wish.point && center && haversineMeters(wish.point, center) <= 2000) return 'nearby';
  return null;
}

type WishSlot = Extract<DraftSlot, { kind: 'wish' }>;
const wishesOf = (state: DayState) => state.slots.filter((slot): slot is WishSlot => slot.kind === 'wish');

/**
 * Une journée sans rien alors qu'une autre a trois visites ou plus : on y déplace la plus éloignée des autres.
 * Jamais une envie « dehors » vers un temps nettement moins bon.
 */
function fillEmptyDays(states: readonly DayState[], tz: TimeZone): void {
  for (const empty of states) {
    const dayBounds = { start: Date.parse(slotInstant(empty.day, 0, tz)), end: Date.parse(slotInstant(addDays(empty.day, 1), 0, tz)) };
    const planned = empty.planned.some((item) => item.start < dayBounds.end && dayBounds.start < item.end);
    if (planned || empty.slots.some((slot) => slot.kind !== 'meal')) continue;
    const full = [...states].sort((a, b) => wishesOf(b).length - wishesOf(a).length)[0];
    const slots = wishesOf(full);
    if (slots.length < 3) return;
    const center = centroid(full.points);
    const away = ({ wish }: WishSlot) => (wish.point && center ? haversineMeters(wish.point, center) : 0);
    for (const slot of [...slots].sort((a, b) => away(b) - away(a) || b.startsAt.localeCompare(a.startsAt))) {
      const { wish } = slot;
      if (wish.outdoor === true && outdoorScore(empty.weather) < outdoorScore(full.weather) - 0.5) continue;
      const from = Date.parse(slot.startsAt);
      const length = Date.parse(slot.endsAt) - from;
      const moments = WINDOW_ORDER[wish.moment ?? (isEveningWish(wish.title) ? 'evening' : 'morning')];
      const start = moments.map((moment) => findStart(empty, WINDOWS[moment], length / MINUTE, tz)).find((at) => at !== null);
      if (start === undefined || start === null) continue;
      const gap = GAP_MINUTES * MINUTE;
      full.slots = full.slots.filter((item) => item !== slot);
      full.busy = full.busy.filter((item) => item.start !== from - gap || item.end !== from + length + gap);
      full.points = full.points.filter((point) => point !== wish.point);
      const reason = reasonOf(empty, wish);
      empty.slots.push({ ...slot, day: empty.day, startsAt: new Date(start).toISOString(), endsAt: new Date(start + length).toISOString(), reason });
      empty.busy.push({ start: start - gap, end: start + length + gap });
      if (wish.point) empty.points.push(wish.point);
      break;
    }
  }
}

/**
 * Jours à organiser : tout le voyage s'il n'a pas commencé ; pendant le voyage, à partir de
 * demain (la journée en cours est déjà entamée). Vide si le voyage est fini.
 */
export function draftDays(startDate: ISODate, endDate: ISODate, today: ISODate): ISODate[] {
  const first = today < startDate ? startDate : addDays(today, 1);
  const count = diffDays(first, endDate) + 1;
  return count > 0 ? Array.from({ length: Math.min(count, 60) }, (_, index) => addDays(first, index)) : [];
}

/** Brouillon de programme (voir les règles en tête du fichier). */
export function draftProgram(input: DraftInput): ProgramDraft {
  const { days, timezone: tz, events } = input;
  if (days.length === 0) return { days: [], leftOver: [...input.wishes], clashes: [...(input.fixed ?? [])] };
  const weatherOf = new Map(input.weather.map((item) => [item.day, item]));
  const busy = events.map(busyOf).filter((item): item is Busy => !!item);
  const planned = events.map(plannedSpan).filter((item): item is PlannedSpan => !!item);
  const first = days[0];
  const last = days[days.length - 1];
  const isStart = first === (input.tripStart ?? first);
  // Un seul jour à organiser : le même jour peut avoir l'aller ET le retour. Le premier transport est
  // l'arrivée (si c'est le début du voyage), le dernier le départ ; sinon le premier est le départ.
  let departureLeg: number | null = null;
  if (first === last) {
    const legs = events
      .filter((event) => isTransport(event.type) && slotOf(event.startsAt, tz).day === first)
      .map((event) => Date.parse(event.startsAt))
      .filter((start) => !Number.isNaN(start))
      .sort((a, b) => a - b);
    if (isStart ? legs.length >= 2 : legs.length >= 1) departureLeg = isStart ? legs[legs.length - 1] : legs[0];
  }
  const arrivalEvents =
    departureLeg === null
      ? events
      : events.filter((event) => !(isTransport(event.type) && Date.parse(event.startsAt) >= (departureLeg as number)));
  const arrival = isStart ? arrivalInstant({ startDate: first, endDate: last, timezone: tz }, arrivalEvents) : null;
  const lastLimit =
    first === last
      ? departureLeg === null
        ? null
        : departureLeg - DEPARTURE_MARGIN_MINUTES * MINUTE
      : departureLimit(last, last, tz, events);
  const states: DayState[] = days.map((day, index) => ({
    day,
    weather: weatherOf.get(day) ?? null,
    busy: [...busy],
    notBefore: index === 0 ? arrival : null,
    notAfter: day === last ? lastLimit : null,
    slots: [],
    points: [],
    planned,
  }));

  const occupy = (state: DayState, start: number, end: number, gap: boolean) => {
    const extra = gap ? GAP_MINUTES * MINUTE : 0;
    state.busy.push({ start: start - extra, end: end + extra });
  };

  // Événements choisis d'abord : leur heure ne se discute pas.
  const clashes: FixedEvent[] = [];
  const done = new Set<string>();
  const sortedFixed = [...(input.fixed ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  for (const event of sortedFixed) {
    const start = Date.parse(event.startsAt);
    const end = Date.parse(event.endsAt);
    const state = Number.isNaN(start) ? undefined : states.find((item) => item.day === slotOf(event.startsAt, tz).day);
    if (!state || Number.isNaN(end) || end <= start || !isFree({ ...state, notBefore: null, notAfter: null }, start, end)) {
      clashes.push(event);
      continue;
    }
    state.slots.push({ kind: 'event', day: state.day, startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), event });
    occupy(state, start, end, true);
    if (event.point) state.points.push(event.point);
    if (event.wishKey) done.add(event.wishKey);
  }

  // Repas ensuite : ils réservent leur créneau (s'il est libre).
  if (input.meals !== false) {
    for (const state of states) {
      for (const meal of Object.keys(MEALS) as MealKind[]) {
        const range = MEALS[meal];
        const start = Date.parse(slotInstant(state.day, range.start, tz));
        const end = Date.parse(slotInstant(state.day, range.end, tz));
        if (Number.isNaN(start) || Number.isNaN(end) || !isFree(state, start, end)) continue;
        state.slots.push({ kind: 'meal', day: state.day, startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), meal, wish: null });
        occupy(state, start, end, false);
      }
    }
  }

  const ordered = [...input.wishes].filter((wish) => !done.has(wish.key)).sort(
    (a, b) =>
      (b.musts ?? 0) - (a.musts ?? 0) || b.votes - a.votes || (b.maybes ?? 0) - (a.maybes ?? 0) || a.title.localeCompare(b.title, 'fr'),
  );
  const leftOver: DraftWish[] = [];
  for (const wish of ordered) {
    if (wish.meal) continue;
    const minutes = Math.min(Math.max(wish.durationMin ?? DEFAULT_WISH_MINUTES, 30), WINDOWS.afternoon.end - WINDOWS.afternoon.start);
    const windows: Window[] = WINDOW_ORDER[wish.moment ?? (isEveningWish(wish.title) ? 'evening' : 'morning')];
    let best: { state: DayState; start: number; score: number } | null = null;
    states.forEach((state, index) => {
      for (const window of windows) {
        const start = findStart(state, WINDOWS[window], minutes, tz);
        if (start === null) continue;
        const score = dayScore(state, wish, index);
        if (!best || score > best.score) best = { state, start, score };
        break;
      }
    });
    if (!best) {
      leftOver.push(wish);
      continue;
    }
    const { state, start } = best as { state: DayState; start: number };
    const end = start + minutes * MINUTE;
    state.slots.push({
      kind: 'wish',
      day: state.day,
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(end).toISOString(),
      wish,
      reason: reasonOf(state, wish),
    });
    occupy(state, start, end, true);
    if (wish.point) state.points.push(wish.point);
  }
  fillEmptyDays(states, tz);

  // Envies « à table » ensuite : un repas encore libre, le jour où l'on est dans le quartier, plutôt le soir.
  for (const wish of ordered) {
    if (!wish.meal) continue;
    let best: { slot: Extract<DraftSlot, { kind: 'meal' }>; score: number } | null = null;
    states.forEach((state, index) => {
      const center = centroid(state.points);
      const tableCount = state.slots.filter((slot) => slot.kind === 'meal' && slot.wish).length;
      for (const slot of state.slots) {
        if (slot.kind !== 'meal' || slot.wish) continue;
        let score = -tableCount * 2 - index * 0.01 + (slot.meal === 'dinner' ? 0.5 : 0);
        if (wish.point && center) score += haversineMeters(wish.point, center) <= 2000 ? 4 : 0;
        if (!best || score > best.score) best = { slot, score };
      }
    });
    if (!best) {
      leftOver.push(wish);
      continue;
    }
    (best as { slot: Extract<DraftSlot, { kind: 'meal' }> }).slot.wish = wish;
  }

  return {
    days: states.map((state) => ({
      day: state.day,
      weather: state.weather,
      slots: [...state.slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
      planned: planned
        .filter((item) => slotOf(item.startsAt, tz).day === state.day || (item.everyDay && inWakingHours(item, state.day, tz)))
        .map(({ id, startsAt, endsAt }) => ({ id, startsAt, endsAt }))
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
      free: freeMoments(state, tz),
    })),
    leftOver,
    clashes,
  };
}

const OUTDOOR_THEMES: readonly InterestTheme[] = ['nature', 'beaches', 'water', 'viewpoints', 'sport'];
const INDOOR_THEMES: readonly InterestTheme[] = ['museums', 'art', 'wellness', 'shopping'];

/** Ce que le catalogue sait d'un lieu (durée conseillée, thèmes), `null` pour un lieu inconnu. */
export type PlaceInfo = (
  placeId: string,
) => { durationMin: number | null; themes: readonly InterestTheme[]; kind?: string } | null;

/** Lieux où l'on va pour un repas (le marché ou le glacier restent des visites). */
const MEAL_PLACE_KINDS: readonly string[] = ['restaurant', 'pizzeria'];
/** Genres dont on sait s'ils se passent dehors, quels que soient leurs thèmes (un aquarium est à l'abri). */
// Sensations fortes : dehors, sauf l'escalade et le karting (salle ou plein air, la carte ne le dit pas : on ne tranche pas).
const OUTDOOR_KINDS: readonly string[] = [
  'themePark', 'waterPark', 'zoo', 'golf', 'miniGolf', 'sledRun',
  'zipLine', 'paragliding', 'skydiving', 'bungee', 'viaFerrata', 'adventurePark', 'playground', 'dogPark',
  'sleighRide', 'nordicSki', 'snowshoe', 'skiTour', 'iceSkating', 'snowPark',
];
const INDOOR_KINDS: readonly string[] = ['aquarium', 'bowling', 'escapeGame', 'arcade', 'cinema', 'theatre', 'opera', 'spa', 'themedShop', 'gym', 'skiShop', 'indoorPlay', 'library', 'artsCentre'];

/**
 * Envies à placer, vues par une personne : les siennes (même privées) et celles que les autres ont
 * partagées avec elle (`profilesForViewer`). Une envie compte autant de voix que de personnes qui
 * l'ont. Une envie dont le titre est déjà au programme (événement visible) n'est pas reproposée.
 */
export function collectDraftWishes(
  profiles: readonly InterestProfile[],
  plannedTitles: readonly string[],
  placeInfo: PlaceInfo,
): DraftWish[] {
  const planned = new Set(plannedTitles.map(ideaKey));
  const byKey = new Map<string, { wish: DraftWish; voters: Set<string>; musts: Set<string>; maybes: Set<string> }>();
  const add = (wish: DraftWish, userId: string) => {
    if (planned.has(ideaKey(wish.title))) return null;
    const entry = byKey.get(wish.key) ?? { wish, voters: new Set<string>(), musts: new Set<string>(), maybes: new Set<string>() };
    entry.voters.add(userId);
    byKey.set(wish.key, entry);
    return entry;
  };
  for (const profile of profiles) {
    for (const place of profile.wishes) {
      const info = placeInfo(place.placeId);
      const themes = info?.themes ?? [];
      const kind = info?.kind ?? '';
      const outdoor = OUTDOOR_KINDS.includes(kind)
        ? true
        : INDOOR_KINDS.includes(kind)
          ? false
          : themes.some((theme) => OUTDOOR_THEMES.includes(theme))
            ? true
            : themes.some((theme) => INDOOR_THEMES.includes(theme))
              ? false
              : null;
      add(
        {
          key: `place:${place.placeId}`,
          title: place.name,
          votes: 0,
          outdoor,
          durationMin: info?.durationMin ?? null,
          point: { latitude: place.latitude, longitude: place.longitude },
          meal: MEAL_PLACE_KINDS.includes(info?.kind ?? ''),
        },
        profile.userId,
      );
      if (place.must) byKey.get(`place:${place.placeId}`)?.musts.add(profile.userId);
    }
    for (const idea of profile.ideas ?? []) {
      add(
        {
          key: `idea:${idea.key}`,
          title: idea.title,
          votes: 0,
          outdoor: idea.outdoor,
          durationMin: null,
          point: null,
          meal: isMealIdea(idea.title),
        },
        profile.userId,
      );
    }
  }
  // « Pourquoi pas » : ne crée jamais une envie, départage seulement celles que quelqu'un veut.
  for (const profile of profiles) {
    for (const maybe of profile.maybes ?? []) {
      const entry = byKey.get(`place:${maybe.placeId}`);
      if (entry && !entry.voters.has(profile.userId)) entry.maybes.add(profile.userId);
    }
  }
  return Array.from(byKey.values()).map(({ wish, voters, musts, maybes }) => ({ ...wish, votes: voters.size, musts: musts.size, maybes: maybes.size }));
}
