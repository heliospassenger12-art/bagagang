/**
 * Brouillon de programme : à partir des envies du groupe, de la météo et de ce qui est déjà au
 * planning, l'app propose qui fait quoi, quel jour, à quelle heure. Logique PURE, testée dans
 * programDraft.test.ts. Rien n'entre au planning sans que quelqu'un le valide (`src/services/program.ts`).
 *
 * Règles :
 * - les envies les plus demandées passent en premier ;
 * - une envie « dehors » va le jour au meilleur temps, une envie « à l'abri » plutôt un jour de pluie ;
 * - les lieux proches sont regroupés le même jour, dans un ordre qui évite les allers-retours, en partant de l'endroit où
 *   l'on dort (`src/domain/stayDays.ts`) ; un quartier trop riche déborde sur un autre jour ;
 * - matin 9 h 30 – 12 h 30, après-midi 14 h – 18 h 30, soirée 21 h – 23 h 30 (concerts, bars, spectacles) ;
 * - jamais quand le lieu est fermé ; sans horaires connus, un musée ou un monument commence à 16 h au plus tard (`mayStartAt`) ;
 * - jamais sur un événement déjà prévu, jamais avant l'arrivée ni dans les 2 h avant le départ. L'arrivée est celle du billet ou du
 *   trajet dit au gang (« Mon trajet ») ; les visites attendent que plus de la moitié du gang soit là, les cases vides non. Sans
 *   billet (`travelDays`) : les visites du premier jour commencent à 14 h, le dernier jour finit avec l'après-midi ;
 * - le train d'un autre ne prend pas mon temps, et ne s'affiche pas : il ne fait que décaler les visites ;
 * - une journée à trois visites ou plus se partage avec une journée plus calme, si cela n'éloigne pas trop ;
 * - 30 min de battement entre deux activités, ou le temps du trajet s'il est plus long ; les jours bien remplis sont évités (équilibre) ;
 * - déjeuner et dîner sont réservés (créneaux libres « à choisir ») : l'app n'invente aucun restaurant ;
 *   une envie « à table » (restaurant aimé, « Fruits de mer ») remplit un de ces repas, de préférence le
 *   dîner, là où il fait faire le moins de détour ;
 * - une envie qui ne trouve pas de place est rendue dans `leftOver`, jamais oubliée en silence ;
 * - les événements locaux choisis (concert, match…, `fixed`) ont une heure imposée : ils passent
 *   avant tout le reste ; l'envie qu'ils réalisent n'est plus placée ailleurs ; s'ils tombent sur un
 *   événement déjà prévu, ils sont rendus dans `clashes`.
 */
import { AGENDA_START_HOUR } from './dayAgenda';
import { isExcursion } from './excursion';
import { busyOf, endSaid, onSite, shownSpan, startSaid, TRAVEL_DAY_MINUTES, type Busy, type SlotEvent } from './freeSlot';
import { haversineMeters, type GeoPoint } from './itinerary';
import { slotInstant, slotOf } from './places';
import type { InterestProfile } from './interests';
import { ideaKey, isMealIdea } from './wishes';
import { addDays, diffDays } from './dates';
import { travelMinutes } from './rides';
import { arrangeStay, outOfReach, type StayDay, type StayItem } from './stayDays';
import { outdoorScore, type DayWeather } from './weather';
import type { ID, ISODate, InterestTheme, TimeZone } from './types';
import { mayStartAt } from './visitHours';

const MINUTE = 60_000;
/** Battement entre deux activités (trajet), en minutes. */
export const GAP_MINUTES = 30;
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
  /** Moment conseillé (indication de l'IA) ; sinon deviné d'après le genre et le titre. */
  moment?: WishMoment;
  /** Genre du lieu (« cafe », « museum »…), quand on le connaît. */
  kind?: string;
  /** Ses horaires, tels qu'OpenStreetMap les écrit. */
  hours?: string;
}

export type WishMoment = 'morning' | 'afternoon' | 'evening';

const WINDOW_ORDER: Record<WishMoment, Window[]> = {
  morning: ['morning', 'afternoon'],
  afternoon: ['afternoon', 'morning'],
  evening: ['evening', 'afternoon'],
};

/** Genres qui ont leur heure : un bar le soir, un marché le matin, une glace l'après-midi. */
const KIND_MOMENTS: Readonly<Record<string, WishMoment>> = { bar: 'evening', theatre: 'evening', opera: 'evening', gelateria: 'afternoon', market: 'morning' };

function momentsOf(wish: DraftWish): Window[] {
  return WINDOW_ORDER[wish.moment ?? KIND_MOMENTS[wish.kind ?? ''] ?? (isEveningWish(wish.title) ? 'evening' : 'morning')];
}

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
  /** Événements déjà au programme (ceux que la personne voit) et ses propres trajets : ils prennent son temps. */
  events: readonly SlotEvent[];
  /** Trajets des AUTRES (`othersLegs`) : on attend le gang pour visiter. */
  others?: readonly GangLeg[];
  /** Combien l'on est dans le gang : ceux dont on ne sait rien sont là comme prévu. */
  people?: number;
  /** Le premier jour est celui de l'arrivée, le dernier celui du retour, même quand aucun billet ne le dit. */
  travelDays?: { first: boolean; last: boolean };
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
  /** Où l'on dort (ou le centre de l'étape) chaque jour : d'où partent et où reviennent les journées. */
  bases?: Readonly<Record<ISODate, GeoPoint | null>>;
  /** Où se passe un événement déjà au programme : on y arrive à `from`, on en repart de `to`. */
  plannedPoints?: Readonly<Record<string, { from: GeoPoint; to: GeoPoint }>>;
}

/** Le trajet de quelqu'un d'autre. */
export interface GangLeg extends SlotEvent {
  who: ID;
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

/** Un moment précis d'un jour : la case vide (ou le repas à choisir) que la personne a touchée pour la remplir. */
export interface SlotTarget {
  day: ISODate;
  moment: WishMoment | MealKind;
}

/** Début d'un moment de la journée (minutes depuis minuit) : 9 h 30, 14 h, 21 h ; 12 h 30 et 19 h 30 pour les repas. */
export function momentStartMinutes(moment: SlotTarget['moment']): number {
  return { ...WINDOWS, ...MEALS }[moment].start;
}

/** Un événement DÉJÀ au programme ce jour-là (l'écran retrouve son titre par `id`). */
export interface PlannedItem {
  id: string;
  startsAt: string;
  endsAt: string;
  /** L'heure de fin n'est écrite nulle part : la place prise est estimée, l'écran ne dit que le début. */
  open?: boolean;
  /** On ne connaît que le jour (« Heure à préciser »). */
  untimed?: boolean;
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
  /** Les visites : quand le gang est là. */
  notBefore: number | null;
  notAfter: number | null;
  /** Les cases vides et les repas : dès que MOI, j'y suis. */
  mine: { from: number | null; until: number | null };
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

/** Heures d'un événement du programme telles qu'on les montre, `null` s'il ne bloque rien (hébergement, date illisible). */
function plannedSpan(event: SlotEvent): PlannedSpan | null {
  const span = shownSpan(event);
  return (
    span && {
      id: event.id,
      startsAt: new Date(span.start).toISOString(),
      endsAt: new Date(span.end).toISOString(),
      ...span,
      everyDay: isExcursion(event),
      ...(startSaid(event) ? (endSaid(event) ? null : { open: true }) : { untimed: true }),
    }
  );
}

/** L'événement occupe-t-il une partie de ce jour, entre 6 h et minuit (un retour à 2 h du matin ne compte pas) ? */
function inWakingHours(item: PlannedSpan, day: ISODate, tz: TimeZone): boolean {
  return item.start < Date.parse(slotInstant(addDays(day, 1), 0, tz)) && Date.parse(slotInstant(day, AGENDA_START_HOUR * 60, tz)) < item.end;
}

const ORDER = { arrival: 1, departure: -1 } as const;

/**
 * L'heure où PLUS de la moitié du gang est là (à deux, il faut les deux), ou la dernière où plus de la moitié y est encore. Une heure
 * par personne qu'on connaît ; les autres suivent `usual`. `null` : personne n'a rien dit, et rien n'est prévu.
 */
function mostOfGang(way: keyof typeof ORDER, known: readonly (number | null)[], people: number, usual: number | null): number | null {
  const said = known.filter((at): at is number => at !== null);
  if (said.length === 0) return usual;
  const all = [...said, ...Array.from({ length: Math.max(0, people - said.length) }, () => usual ?? -Infinity * ORDER[way])].sort((a, b) => (a - b) * ORDER[way]);
  const at = all[Math.floor(all.length / 2)];
  return Number.isFinite(at) ? at : null;
}

/** Les trajets rangés par personne. */
function byPerson(legs: readonly GangLeg[]): GangLeg[][] {
  const all = new Map<ID, GangLeg[]>();
  for (const leg of legs) all.set(leg.who, [...(all.get(leg.who) ?? []), leg]);
  return [...all.values()];
}

function isFree(state: DayState, start: number, end: number): boolean {
  if (state.notBefore !== null && start < state.notBefore) return false;
  if (state.notAfter !== null && end > state.notAfter) return false;
  return !state.busy.some((item) => start < item.end && item.start < end);
}

/** Premier début libre dans la plage `window` pour `minutes` minutes, ou `null`. */
function findStart(state: DayState, range: { start: number; end: number }, minutes: number, tz: TimeZone, open: (at: number) => boolean = () => true): number | null {
  for (let at = range.start; at + minutes <= range.end; at += 30) {
    const start = Date.parse(slotInstant(state.day, at, tz));
    if (Number.isNaN(start)) return null;
    if (isFree(state, start, start + minutes * MINUTE) && open(start)) return start;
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
    if (taken || planned || findStart({ ...state, notBefore: state.mine.from, notAfter: state.mine.until }, range, 60, tz) === null) continue;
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

/** Ouvert à cet instant, d'après ses horaires ou son genre (le même instant est demandé des milliers de fois). */
function openingOf(wish: DraftWish, tz: TimeZone): (at: number) => boolean {
  const known = new Map<number, boolean>();
  return (at) => {
    const seen = known.get(at);
    if (seen !== undefined) return seen;
    const { day, minutes } = slotOf(new Date(at).toISOString(), tz);
    const open = mayStartAt(wish, day, minutes, minutesOf(wish));
    known.set(at, open);
    return open;
  };
}

type Stay = StayItem & { wish: DraftWish };

const WEATHER_UNKNOWN = 1;

/** Le premier rangement (les plus demandées d'abord) devient un vrai parcours : voir `stayDays.ts`. */
function arrange(states: readonly DayState[], ranked: readonly DraftWish[], leftOver: DraftWish[], input: DraftInput): void {
  const tz = input.timezone;
  const rank = new Map(ranked.map((wish, index) => [wish.key, index]));
  const itemOf = (wish: DraftWish): Stay => ({
    key: wish.key, wish, rank: rank.get(wish.key) ?? 0, point: wish.point, minutes: minutesOf(wish), outdoor: wish.outdoor, kind: wish.kind ?? null, moments: momentsOf(wish), open: openingOf(wish, tz),
  });
  const span = (day: ISODate, range: { start: number; end: number }) => ({ start: Date.parse(slotInstant(day, range.start, tz)), end: Date.parse(slotInstant(day, range.end, tz)) });
  const days = states.map((state): StayDay => {
    const midnight = span(state.day, { start: 0, end: 24 * 60 });
    const places = input.plannedPoints ?? {};
    return {
      windows: { morning: span(state.day, WINDOWS.morning), afternoon: span(state.day, WINDOWS.afternoon), evening: span(state.day, WINDOWS.evening) },
      busy: state.busy.filter((item) => item.start < midnight.end && midnight.start < item.end),
      notBefore: state.notBefore,
      notAfter: state.notAfter,
      anchors: [
        ...state.planned.flatMap((item) => (places[item.id] && slotOf(item.startsAt, tz).day === state.day ? [{ start: item.start, ...places[item.id] }] : [])),
        ...state.slots.flatMap((slot) => (slot.kind === 'event' && slot.event.point ? [{ start: Date.parse(slot.startsAt), from: slot.event.point, to: slot.event.point }] : [])),
      ],
      base: input.bases?.[state.day] ?? null,
      weather: state.weather ? outdoorScore(state.weather) : WEATHER_UNKNOWN,
    };
  });
  const first = states.map((state) =>
    state.slots
      .filter((slot): slot is Extract<DraftSlot, { kind: 'wish' }> => slot.kind === 'wish')
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map((slot) => itemOf(slot.wish)),
  );
  const { days: arranged, left } = arrangeStay(days, first, leftOver.map(itemOf));
  leftOver.splice(0, leftOver.length, ...left.map((item) => item.wish));
  states.forEach((state, index) => {
    state.slots = state.slots.filter((slot) => slot.kind !== 'wish');
    state.points = days[index].anchors.map((anchor) => anchor.to);
    for (const { item, start } of arranged[index]) {
      const { wish } = item;
      const end = start + item.minutes * MINUTE;
      state.slots.push({ kind: 'wish', day: state.day, startsAt: new Date(start).toISOString(), endsAt: new Date(end).toISOString(), wish, reason: reasonOf(state, wish) });
      state.busy.push({ start: start - GAP_MINUTES * MINUTE, end: end + GAP_MINUTES * MINUTE });
      if (wish.point) state.points.push(wish.point);
    }
  });
}

const minutesOf = (wish: DraftWish) => Math.min(Math.max(wish.durationMin ?? DEFAULT_WISH_MINUTES, 30), WINDOWS.afternoon.end - WINDOWS.afternoon.start);

/** Minutes de détour pour manger là, entre ce que l'on fait juste avant et juste après. */
function mealDetour(state: DayState, slot: DraftSlot, point: GeoPoint, base: GeoPoint | null, plannedPoints: DraftInput['plannedPoints'] = {}): number {
  const stops = [
    ...state.slots.flatMap((item) => {
      const at = item === slot ? null : item.kind === 'event' ? item.event.point : (item.wish?.point ?? null);
      return at ? [{ startsAt: item.startsAt, from: at, to: at }] : [];
    }),
    ...state.planned.flatMap((item) => (plannedPoints[item.id] ? [{ startsAt: item.startsAt, ...plannedPoints[item.id] }] : [])),
  ]
    .filter((item) => Math.abs(Date.parse(item.startsAt) - Date.parse(slot.startsAt)) < 14 * 60 * MINUTE)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const before = stops.filter((item) => item.startsAt <= slot.startsAt).pop()?.to ?? base;
  const after = stops.find((item) => item.startsAt > slot.startsAt)?.from ?? base;
  if (!before || !after) return before || after ? travelMinutes((before ?? after) as GeoPoint, point) : 0;
  return travelMinutes(before, point) + travelMinutes(point, after) - travelMinutes(before, after);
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
  const { days, timezone: tz, events, others = [] } = input;
  if (days.length === 0) return { days: [], leftOver: [...input.wishes], clashes: [...(input.fixed ?? [])] };
  const weatherOf = new Map(input.weather.map((item) => [item.day, item]));
  const busy = events.map(busyOf).filter((item): item is Busy => !!item);
  const planned = events.map(plannedSpan).filter((item): item is PlannedSpan => !!item);
  const first = days[0];
  const last = days[days.length - 1];
  const trip = { startDate: first, endDate: last, timezone: tz };
  // Pendant le voyage, on organise la suite : plus d'arrivée à attendre.
  const begun = first !== (input.tripStart ?? first);
  const mine = onSite(trip, events, begun);
  const { first: arriving, last: leaving } = first === last ? { first: false, last: false } : { first: !begun && input.travelDays?.first, last: input.travelDays?.last };
  // Sans billet de retour, ni dîner ni soirée le jour où l'on rentre ; sans billet d'aller, pas de visite avant 14 h.
  const usual = {
    from: arriving ? Date.parse(slotInstant(first, TRAVEL_DAY_MINUTES, tz)) : null,
    until: leaving ? Date.parse(slotInstant(last, WINDOWS.afternoon.end, tz)) : null,
  };
  const until = mine.until ?? usual.until;
  // À plusieurs, on ne visite pas à deux pendant que les trois autres sont dans le train.
  const gang = byPerson(others).map((legs) => onSite(trip, legs, begun));
  const people = Math.max(input.people ?? 1, gang.length + 1);
  const gangFrom = mostOfGang('arrival', [mine.from, ...gang.map(({ from }) => from)], people, usual.from);
  const gangUntil = mostOfGang('departure', [mine.until, ...gang.map((one) => one.until)], people, usual.until);
  const latestOf = (a: number | null, b: number | null) => (a === null || b === null ? (a ?? b) : Math.max(a, b));
  const soonestOf = (a: number | null, b: number | null) => (a === null || b === null ? (a ?? b) : Math.min(a, b));
  const states: DayState[] = days.map((day, index) => ({
    day,
    weather: weatherOf.get(day) ?? null,
    busy: [...busy],
    notBefore: index === 0 ? latestOf(mine.from, gangFrom) : null,
    notAfter: day === last ? soonestOf(until, gangUntil) : null,
    mine: { from: index === 0 ? mine.from : null, until: day === last ? until : null },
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
        if (Number.isNaN(start) || Number.isNaN(end) || !isFree({ ...state, notBefore: state.mine.from, notAfter: state.mine.until }, start, end)) continue;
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
  const taken = states.map((state) => [...state.busy]);
  for (const wish of ordered) {
    if (wish.meal) continue;
    const minutes = minutesOf(wish);
    const windows = momentsOf(wish);
    const open = openingOf(wish, tz);
    let best: { state: DayState; start: number; score: number } | null = null;
    states.forEach((state, index) => {
      for (const window of windows) {
        const start = findStart(state, WINDOWS[window], minutes, tz, open);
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
  // Les heures prises par ce premier rangement sont rendues : il va être refait.
  states.forEach((state, index) => (state.busy = taken[index]));
  arrange(states, ordered, leftOver, input);

  // Envies « à table » ensuite : un repas encore libre, là où il fait faire le moins de détour, plutôt le soir.
  const bases = days.map((day) => input.bases?.[day] ?? null);
  for (const wish of ordered) {
    if (!wish.meal) continue;
    const open = openingOf(wish, tz);
    let best: { slot: Extract<DraftSlot, { kind: 'meal' }>; score: number } | null = null;
    states.forEach((state, index) => {
      if (outOfReach(bases, index, wish.point)) return;
      const tableCount = state.slots.filter((slot) => slot.kind === 'meal' && slot.wish).length;
      for (const slot of state.slots) {
        if (slot.kind !== 'meal' || slot.wish) continue;
        // Une table à plusieurs attend aussi le gang.
        if (Date.parse(slot.startsAt) < (state.notBefore ?? -Infinity) || Date.parse(slot.endsAt) > (state.notAfter ?? Infinity)) continue;
        if (!open(Date.parse(slot.startsAt))) continue;
        let score = -tableCount * 2 - index * 0.01 + (slot.meal === 'dinner' ? 0.5 : 0);
        if (wish.point) score -= mealDetour(state, slot, wish.point, bases[index], input.plannedPoints) / 8;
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
        .map(({ id, startsAt, endsAt, open, untimed }) => ({ id, startsAt, endsAt, open, untimed }))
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
) => { durationMin: number | null; themes: readonly InterestTheme[]; kind?: string; hours?: string } | null;

/** Lieux où l'on va pour un repas (le marché ou le glacier restent des visites). */
const MEAL_PLACE_KINDS: readonly string[] = ['restaurant', 'pizzeria', 'streetFood'];
/** Genres dont on sait s'ils se passent dehors, quels que soient leurs thèmes (un aquarium est à l'abri). */
// Sensations fortes : dehors, sauf l'escalade et le karting (salle ou plein air, la carte ne le dit pas : on ne tranche pas).
const OUTDOOR_KINDS: readonly string[] = [
  'themePark', 'waterPark', 'zoo', 'golf', 'miniGolf', 'sledRun',
  'zipLine', 'paragliding', 'skydiving', 'bungee', 'viaFerrata', 'adventurePark', 'playground', 'dogPark',
  'sleighRide', 'nordicSki', 'snowshoe', 'skiTour', 'iceSkating', 'snowPark',
];
export const INDOOR_KINDS: readonly string[] = ['aquarium', 'bowling', 'escapeGame', 'arcade', 'cinema', 'theatre', 'opera', 'spa', 'themedShop', 'gym', 'skiShop', 'indoorPlay', 'library', 'artsCentre', 'localShop'];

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
          ...(info?.kind ? { kind: info.kind } : {}),
          ...(info?.hours ? { hours: info.hours } : {}),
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
