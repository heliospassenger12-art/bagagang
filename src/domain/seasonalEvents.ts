/**
 * Activités ÉPHÉMÈRES : rendez-vous qui reviennent chaque année à une période donnée (fêtes, festivals,
 * marchés de Noël, grandes courses), par opposition aux lieux qu'on visite toute l'année.
 *
 * Ils viennent d'un relevé Wikipédia (`src/data/catalog/seasonalEvents.ts`, GÉNÉRÉ par
 * `docs/destinations/events.py`, citation de la période vérifiée mot pour mot). L'app ne connaît que leur
 * RÈGLE habituelle (« du 15 au 19 mars », « dernier lundi d'août », « mi-septembre ») : une édition peut
 * être déplacée ou annulée, donc l'écran dit TOUJOURS « à vérifier » et n'invente jamais une date.
 * Logique PURE, testée dans seasonalEvents.test.ts.
 */
import { addDays, isValidISODate, parseISODate } from './dates';
import { haversineMeters, type GeoPoint } from './itinerary';
import type { InterestTheme, ISODate } from './types';

/** Grandes familles : fête ou tradition, festival (musique, cinéma, arts), marché ou foire, sport, animation de saison. */
export type SeasonalKind = 'celebration' | 'festival' | 'market' | 'sport' | 'season';
export const SEASONAL_KINDS: readonly SeasonalKind[] = ['celebration', 'festival', 'market', 'sport', 'season'];

/** Tiers d'un mois, quand la source ne donne pas de jour : début (1-10), mi- (11-20), fin (21-fin). */
export type MonthPart = 'early' | 'mid' | 'late';
export interface UsualMoment {
  /** 1 à 12. */
  month: number;
  /** Absent : tout le mois. */
  part?: MonthPart;
}

export type SeasonalWindow =
  /** Mêmes jours chaque année, « MM-JJ » (peut passer le Nouvel An : 12-31 → 01-01). */
  | { type: 'dates'; from: string; until: string }
  /** Jours comptés depuis le dimanche de Pâques (Églises d'Occident) : -7 = dimanche des Rameaux. */
  | { type: 'easter'; from: number; until: number }
  /** Autour du n-ième jour de semaine d'un mois (`nth` -1 = le dernier ; `weekday` 0 = dimanche). */
  | { type: 'nth'; month: number; nth: number; weekday: number; from: number; until: number }
  /** Période habituelle SANS jour précis : les dates changent chaque année. */
  | { type: 'usual'; from: UsualMoment; until: UsualMoment };

export interface SeasonalEvent {
  /** `munich-oktoberfest`. */
  id: string;
  /** Ville du catalogue (`munich`), ou simple clé quand le rendez-vous a son point (`at`). */
  city: string;
  /** Où, hors des villes du catalogue (Amérique, 01/01/2027) : latitude, longitude. Se montre à moins de `EVENT_KM`. */
  at?: readonly [number, number];
  name: string;
  kind: SeasonalKind;
  themes: InterestTheme[];
  window: SeasonalWindow;
  /** Début de l'article Wikipédia (fr), CC BY-SA 4.0. */
  description: string;
  /** Article Wikipédia (fr) : source du texte et de la période, crédité à l'écran. */
  wikipedia: string;
  /** Une année sur deux seulement : années paires ou impaires. */
  years?: 'even' | 'odd';
  /** Compétition où le public peut aussi s'inscrire (marathon…) : à regarder OU à faire. */
  join?: boolean;
}

/** Une édition, d'après la règle habituelle. */
export interface Occurrence {
  start: ISODate;
  end: ISODate;
  /** `false` : période habituelle sans jour précis (« mi-septembre ») : les bornes sont larges. */
  exact: boolean;
}

export interface StayEvent {
  event: SeasonalEvent;
  occurrence: Occurrence;
}

const pad = (value: number) => String(value).padStart(2, '0');
const iso = (year: number, month: number, day: number): ISODate => `${year}-${pad(month)}-${pad(day)}`;
const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** Dimanche de Pâques du calendrier grégorien (calcul de Meeus, Jones et Butcher). */
export function easterSunday(year: number): ISODate {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(year, month, day);
}

/** Le n-ième jour de semaine d'un mois (`nth` -1 : le dernier), ou `null` s'il n'existe pas. */
export function nthWeekday(year: number, month: number, nth: number, weekday: number): ISODate | null {
  const last = daysIn(year, month);
  const days: number[] = [];
  for (let day = 1; day <= last; day += 1) {
    if (new Date(Date.UTC(year, month - 1, day)).getUTCDay() === weekday) days.push(day);
  }
  const day = nth === -1 ? days[days.length - 1] : days[nth - 1];
  return day ? iso(year, month, day) : null;
}

function fixedDay(year: number, monthDay: string): ISODate | null {
  const date = `${year}-${monthDay}`;
  if (isValidISODate(date)) return date;
  // 29 février d'une année ordinaire : la veille.
  return monthDay === '02-29' ? iso(year, 2, 28) : null;
}

const PART_START: Record<MonthPart, number> = { early: 1, mid: 11, late: 21 };

function momentStart(year: number, moment: UsualMoment): ISODate {
  return iso(year, moment.month, moment.part ? PART_START[moment.part] : 1);
}

function momentEnd(year: number, moment: UsualMoment): ISODate {
  const day = moment.part === 'early' ? 10 : moment.part === 'mid' ? 20 : daysIn(year, moment.month);
  return iso(year, moment.month, day);
}

/**
 * L'édition qui COMMENCE l'année donnée, d'après la règle habituelle ; `null` si le rendez-vous n'a pas
 * lieu cette année-là (une année sur deux) ou si sa règle est illisible.
 */
export function occurrenceIn(event: Pick<SeasonalEvent, 'window' | 'years'>, year: number): Occurrence | null {
  if (event.years && (year % 2 === 0) !== (event.years === 'even')) return null;
  const window = event.window;
  if (window.type === 'dates') {
    const start = fixedDay(year, window.from);
    const end = fixedDay(window.until < window.from ? year + 1 : year, window.until);
    return start && end ? { start, end, exact: true } : null;
  }
  if (window.type === 'easter') {
    const easter = easterSunday(year);
    return { start: addDays(easter, window.from), end: addDays(easter, Math.max(window.from, window.until)), exact: true };
  }
  if (window.type === 'nth') {
    const anchor = nthWeekday(year, window.month, window.nth, window.weekday);
    return anchor ? { start: addDays(anchor, window.from), end: addDays(anchor, Math.max(window.from, window.until)), exact: true } : null;
  }
  const { from, until } = window;
  if (!(from.month >= 1 && from.month <= 12 && until.month >= 1 && until.month <= 12)) return null;
  const wraps = until.month < from.month;
  const start = momentStart(year, from);
  const end = momentEnd(wraps ? year + 1 : year, until);
  return end >= start ? { start, end, exact: false } : null;
}

const overlaps = (occurrence: Occurrence, start: ISODate, end: ISODate) => occurrence.start <= end && occurrence.end >= start;

/**
 * Rendez-vous qui tombent pendant le séjour, dans l'ordre des dates. Avec `exact: false`, c'est seulement
 * « peut-être » : la période habituelle croise le séjour, mais les jours de l'édition ne sont pas connus.
 */
export function eventsDuringStay(events: readonly SeasonalEvent[], start: ISODate, end: ISODate): StayEvent[] {
  if (!isValidISODate(start) || !isValidISODate(end) || end < start) return [];
  const firstYear = parseISODate(start).getFullYear() - 1;
  const lastYear = parseISODate(end).getFullYear();
  const found: StayEvent[] = [];
  for (const event of events) {
    for (let year = firstYear; year <= lastYear; year += 1) {
      const occurrence = occurrenceIn(event, year);
      if (occurrence && overlaps(occurrence, start, end)) {
        found.push({ event, occurrence });
        break;
      }
    }
  }
  return found.sort((a, b) => a.occurrence.start.localeCompare(b.occurrence.start) || a.event.name.localeCompare(b.event.name, 'fr'));
}

/** La prochaine édition attendue (celle en cours comprise), d'après la règle habituelle. */
export function nextOccurrence(event: Pick<SeasonalEvent, 'window' | 'years'>, today: ISODate): Occurrence | null {
  if (!isValidISODate(today)) return null;
  const year = parseISODate(today).getFullYear();
  for (let candidate = year - 1; candidate <= year + 2; candidate += 1) {
    const occurrence = occurrenceIn(event, candidate);
    if (occurrence && occurrence.end >= today) return occurrence;
  }
  return null;
}

/** Une fête vaut le détour depuis les environs : Pasadena depuis Los Angeles, Marie-Galante depuis Pointe-à-Pitre. */
export const EVENT_KM = 40;

/** Les rendez-vous du lieu de séjour : ceux de sa ville du catalogue, et ceux dont le point est tout près. */
export function eventsNear(events: readonly SeasonalEvent[], cityKey: string | null | undefined, center: GeoPoint | null): SeasonalEvent[] {
  return events.filter((event) =>
    event.at ? center !== null && haversineMeters(center, { latitude: event.at[0], longitude: event.at[1] }) <= EVENT_KM * 1000 : Boolean(cityKey) && event.city === cityKey,
  );
}

/** Les rendez-vous donnés, dans l'ordre du calendrier à partir d'aujourd'hui. */
export function upcomingEvents(events: readonly SeasonalEvent[], today: ISODate): StayEvent[] {
  const found: StayEvent[] = [];
  for (const event of events) {
    const occurrence = nextOccurrence(event, today);
    if (occurrence) found.push({ event, occurrence });
  }
  return found.sort((a, b) => a.occurrence.start.localeCompare(b.occurrence.start) || a.event.name.localeCompare(b.event.name, 'fr'));
}

/**
 * Pour l'écran : ce qui tombe pendant le séjour d'abord (`during`), puis le reste de l'année (`later`).
 * Sans dates de séjour valides, tout est dans `later`.
 */
export function splitByStay(
  events: readonly SeasonalEvent[],
  stay: { start: ISODate; end: ISODate } | null,
  today: ISODate,
): { during: StayEvent[]; later: StayEvent[] } {
  const during = stay ? eventsDuringStay(events, stay.start, stay.end) : [];
  const taken = new Set(during.map((item) => item.event.id));
  const later = upcomingEvents(events.filter((event) => !taken.has(event.id)), today);
  return { during, later };
}
