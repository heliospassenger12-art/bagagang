/**
 * Horaires d'OpenStreetMap (« Mo-Sa 08:30-19:30; Su off ») rendus lisibles.
 *
 * On TRADUIT les abréviations, mot pour mot ; on n'interprète rien : ni « ouvert maintenant », ni
 * jour férié deviné. Ce qui n'est pas reconnu reste tel qu'OpenStreetMap l'écrit. DEUX exceptions, quand c'est écrit sans
 * ambiguïté : `closedOn` dit qu'un lieu est fermé TOUTE la journée (chaque semaine, ou à cette date : « Dec 25 off »), et `openingOn`
 * donne ses heures ce jour-là, pour proposer un moment où il est ouvert (jamais affichées comme une promesse). Logique PURE.
 */
import type { ISODate } from './types';

export type OsmDay = 'Mo' | 'Tu' | 'We' | 'Th' | 'Fr' | 'Sa' | 'Su';

export interface HoursWords {
  days: Readonly<Record<OsmDay, string>>;
  /** Douze mois, de janvier à décembre. */
  months: readonly string[];
  /** « Mo-Su » */
  everyDay: string;
  /** « PH » (public holidays) */
  holidays: string;
  /** « SH » (school holidays) */
  schoolHolidays: string;
  /** « off », « closed » */
  closed: string;
  /** « 24/7 » */
  always: string;
  sunrise: string;
  sunset: string;
}

const DAY = 'Mo|Tu|We|Th|Fr|Sa|Su';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** « Mo-Sa 08:30-19:30; Su off » → « lun–sam 08:30–19:30 · dim fermé ». Texte vide : chaîne vide. */
export function readableOsmHours(text: string | null | undefined, words: HoursWords): string {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (clean === '') return '';
  const day = (code: string) => words.days[code as OsmDay] ?? code;
  return clean
    .replace(/\b24\/7\b/g, words.always)
    .replace(/\bMo\s*-\s*Su\b/g, words.everyDay)
    .replace(new RegExp(`\\b(${DAY})\\s*-\\s*(${DAY})\\b`, 'g'), (_all, from: string, to: string) => `${day(from)}–${day(to)}`)
    .replace(new RegExp(`\\b(${DAY})\\b`, 'g'), (code: string) => day(code))
    .replace(new RegExp(`\\b(${MONTHS.join('|')})\\b`, 'g'), (code: string) => words.months[MONTHS.indexOf(code)] ?? code)
    .replace(/\bPH\b/g, words.holidays)
    .replace(/\bSH\b/g, words.schoolHolidays)
    .replace(/\b(off|closed)\b/g, words.closed)
    .replace(/\bsunrise\b/g, words.sunrise)
    .replace(/\bsunset\b/g, words.sunset)
    .replace(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/g, '$1–$2')
    .replace(/\s*;\s*/g, ' · ')
    .replace(/\s*,\s*/g, ', ')
    .trim();
}

/** Longueur gardée par lieu. */
const CUT = 120;
const WEEK: readonly OsmDay[] = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const DAYS = `(?:${DAY})(?:\\s*-\\s*(?:${DAY}))?(?:\\s*,\\s*(?:${DAY})(?:\\s*-\\s*(?:${DAY}))?)*`;
const SPAN = '\\d{1,2}:\\d{2}\\s*(?:-\\s*\\d{1,2}:\\d{2}\\+?|\\+)';
/** Une règle simple : des jours, puis des heures ou « off ». Tout le reste (mois, semaines, « sur rendez-vous »…) est un doute. */
const PLAIN_RULE = new RegExp(`^(${DAYS})\\s*:?\\s*(off|closed|${SPAN}(?:\\s*,\\s*${SPAN})*)$`);
/** Des heures seules, en tête : tous les jours (« 10:00-18:00; Tu off »). Après une règle à jours, on ne sait pas de qui elles parlent. */
const EVERY_DAY_RULE = new RegExp(`^(?:24/7|${SPAN}(?:\\s*,\\s*${SPAN})*)$`);
/** Une virgule suivie d'un jour, après une heure, ouvre une autre règle : « Tu-Sa 11:45-13:30, Su 12:00-15:00 ». */
const NEXT_RULE = new RegExp(`(\\d|off|closed)\\s*,\\s*(?=${DAY})`, 'g');

/** « Su,PH off » : fermé aussi les jours fériés, ce qui n'ouvre aucun jour de la semaine. `PH off` seul ne dit donc rien. */
function withoutHolidays(rule: string): string {
  if (!/\b[PS]H\b/.test(rule) || !/\b(?:off|closed)$/.test(rule)) return rule;
  const kept = rule.replace(/\s*,?\s*\b[PS]H\b/g, '').replace(/^[\s,:]+/, '');
  return /^(?:off|closed)$/.test(kept) ? '' : kept;
}

function daysOf(text: string): OsmDay[] {
  return text.split(',').flatMap((part) => {
    const [from, to = from] = part.split('-').map((code) => WEEK.indexOf(code.trim() as OsmDay)) as [number, number?];
    // « Fr-Mo » passe par le dimanche.
    return Array.from({ length: ((to - from + 7) % 7) + 1 }, (_, index) => WEEK[(from + index) % 7]!);
  });
}

/** Ouvert de `start` à `end`, en minutes depuis minuit (`end` dépasse 24 h quand il ferme après minuit). */
export interface OpenSpan {
  start: number;
  end: number;
}

const MIDNIGHT = 24 * 60;

function spansOf(text: string): OpenSpan[] {
  if (text === '24/7') return [{ start: 0, end: MIDNIGHT }];
  return [...text.matchAll(/(\d{1,2}):(\d{2})\s*(?:-\s*(\d{1,2}):(\d{2}))?/g)].map(([, hour, minute, endHour, endMinute]) => {
    const start = Number(hour) * 60 + Number(minute);
    // « 19:00+ » : ouvert le soir, on ne sait pas jusqu'à quand.
    const end = endHour === undefined ? MIDNIGHT : Number(endHour) * 60 + Number(endMinute);
    return { start, end: end <= start ? end + MIDNIGHT : end };
  });
}

/** Fermé du premier au dernier jour, compris. */
export interface ClosedDates {
  from: ISODate;
  to: ISODate;
}

const MONTH = MONTHS.join('|');
/** « 2026 Dec 24 », « 2025 Sep 01-2027 Oct 01 », « Dec 24-26 », « Nov-Mar », « 2025 Jan-Sep » : une date ou deux, l'année au besoin. */
const DATES = new RegExp(`^(20\\d\\d)?\\s*(?:(${MONTH})(?: (\\d{1,2}))?)?(?:\\s*-\\s*(20\\d\\d)?\\s*(${MONTH})?\\s*(\\d{1,2})?)?$`);
const CLOSED_RULE = /^(.*?)\s*:?\s*\b(?:off|closed)(?:\s*"[^"]*"?)?$/;

const iso = (year: number, month: number, day: number): ISODate => {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(Math.min(day, last)).padStart(2, '0')}`;
};

/** Les dates d'une règle, lues pour `year` quand elle n'en écrit pas (« Nov-Mar » commence cette année-là). `null` : autre chose qu'une date. */
function datesOf(text: string, year: number): (ClosedDates & { yearly: boolean }) | null {
  const found = DATES.exec(text.trim());
  if (!found || text.trim() === '') return null;
  const [, year1, month1, day1, year2, month2, day2] = found;
  if (!year1 && !month1) return null;
  const month = (name: string | undefined) => (name ? MONTHS.indexOf(name) + 1 : 0);
  const ranged = text.includes('-');
  const start = Number(year1 ?? year);
  const from = iso(start, month(month1) || 1, Number(day1 ?? 1));
  // « Dec 24-26 » : le même mois ; « Dec 25 » : un seul jour ; « Dec » : le mois entier.
  const endMonth = month(month2) || (year2 && !day2 ? 12 : month(month1) || 12);
  const endDay = Number((ranged ? day2 : day1) ?? 31);
  const to = iso(Number(year2 ?? start), endMonth, endDay);
  return { from, to: to < from && !year2 ? iso(start + 1, endMonth, endDay) : to, yearly: !year1 };
}

const rulesOf = (hours: string | null | undefined): string[] => (hours ?? '').replace(/\s+/g, ' ').replace(NEXT_RULE, '$1;').split(';').map((rule) => rule.trim()).filter(Boolean);

/** « Jan 01,May 01,Dec 25 off » → ses dates ; `null` : cette règle ne ferme pas à des dates. Les jours fériés de la même liste ne sont pas devinés. */
function closingDates(rule: string, year: number): (ClosedDates & { yearly: boolean })[] | null {
  const left = CLOSED_RULE.exec(rule)?.[1];
  if (!left) return null;
  const dates = left.split(',').filter((part) => !/^\s*[PS]H\s*$/.test(part)).map((part) => datesOf(part, year));
  return dates.length > 0 && dates.every((one) => one !== null) ? dates : null;
}

/** Les règles sans les fermetures à date de la fin, et ces fermetures. Suivie d'une règle qui ouvre, une fermeture n'est plus sûre. */
function withoutDates(hours: string | null | undefined, year: number): { rules: string[]; dates: (ClosedDates & { yearly: boolean })[] } {
  const rules = rulesOf(hours);
  // Coupé en route : le dernier morceau peut être incomplet.
  const whole = (hours ?? '').length < CUT || CLOSED_RULE.test(rules.at(-1) ?? '') ? rules : rules.slice(0, -1);
  const kept: string[] = [];
  const dates: (ClosedDates & { yearly: boolean })[] = [];
  let reopened = false;
  for (const rule of [...whole].reverse()) {
    const closing = reopened ? null : closingDates(rule, year);
    if (closing) dates.push(...closing);
    else kept.unshift(rule);
    reopened ||= !CLOSED_RULE.test(rule);
  }
  return { rules: kept, dates };
}

/** Les fermetures écrites avec leur année : « 2025 Sep 01-2027 Oct 01 off » (travaux, congés). */
export function datedClosures(hours: string | null | undefined): ClosedDates[] {
  return withoutDates(hours, 2000).dates.filter(({ yearly }) => !yearly).map(({ from, to }) => ({ from, to }));
}

/** Fermé à cette date précise (« Dec 25 off », « Nov-Mar off », « 2026 Dec 24-2027 Jan 04 off »), et non chaque semaine ce jour-là. */
export function closedByDate(hours: string | null | undefined, day: ISODate): boolean {
  const year = Number(day.slice(0, 4));
  if (!year || !/off|closed/.test(hours ?? '')) return false;
  // « Nov-Mar » : en février, c'est l'hiver commencé l'année d'avant.
  return [year - 1, year].some((start) => withoutDates(hours, start).dates.some(({ from, to }) => from <= day && day <= to));
}

/** Les heures de chaque jour de la semaine, si TOUT est écrit simplement (« Tu-Sa 12:00-14:00; Su off ») ; au moindre doute, `null`. */
function weekOf(hours: string | null | undefined): Map<OsmDay, OpenSpan[]> | null {
  // Les longs horaires sont coupés en chemin (`placesFromOverpass`) : la fin manque peut-être.
  if ((hours ?? '').length >= CUT) return null;
  const rules = withoutDates(hours, 2000).rules.map(withoutHolidays).filter(Boolean);
  const week = new Map<OsmDay, OpenSpan[]>();
  for (const [index, rule] of rules.entries()) {
    const plain = PLAIN_RULE.exec(rule);
    if (!plain && !(index === 0 && EVERY_DAY_RULE.test(rule))) return null;
    const spans = plain && /off|closed/.test(plain[2]!) ? [] : spansOf(plain ? plain[2]! : rule);
    // La dernière règle qui parle d'un jour l'emporte.
    for (const day of plain ? daysOf(plain[1]!) : WEEK) week.set(day, spans);
  }
  // Rien d'ouvert de la semaine : fermé pour de bon, ou mal écrit.
  return [...week.values()].some((spans) => spans.length > 0) ? week : null;
}

const weekday = (day: ISODate): OsmDay | undefined => WEEK[(new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7];

/** Les jours de la semaine où le lieu est fermé du matin au soir : les jours « off », et ceux qui ne sont pas cités (c'est ainsi qu'OpenStreetMap écrit un jour fermé). */
export function closedWeekdays(hours: string | null | undefined): OsmDay[] {
  const week = weekOf(hours);
  return week ? WEEK.filter((day) => !week.get(day)?.length) : [];
}

/** Ses heures d'ouverture ce jour-là ; vide : fermé ; `null` : on ne sait pas. */
export function openingOn(hours: string | null | undefined, day: ISODate): readonly OpenSpan[] | null {
  if (closedByDate(hours, day)) return [];
  const code = weekday(day);
  const week = code && weekOf(hours);
  return week ? (week.get(code) ?? []) : null;
}

/** Fermé ce jour-là, d'après ses horaires (un jour férié écrit « PH » n'est pas deviné). */
export function closedOn(hours: string | null | undefined, day: ISODate): boolean {
  return openingOn(hours, day)?.length === 0;
}
