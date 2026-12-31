/**
 * Horaires d'OpenStreetMap (« Mo-Sa 08:30-19:30; Su off ») rendus lisibles.
 *
 * On TRADUIT les abréviations, mot pour mot ; on n'interprète rien : ni « ouvert maintenant », ni
 * jour férié deviné. Ce qui n'est pas reconnu reste tel qu'OpenStreetMap l'écrit. DEUX exceptions, quand c'est écrit sans
 * ambiguïté : `closedOn` dit qu'un lieu est fermé TOUTE la journée, chaque semaine, et `openingOn` donne ses heures ce jour-là, pour
 * proposer un moment où il est ouvert (jamais affichées comme une promesse). Logique PURE.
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

/** Les heures de chaque jour de la semaine, si TOUT est écrit simplement (« Tu-Sa 12:00-14:00; Su off ») ; au moindre doute, `null`. */
function weekOf(hours: string | null | undefined): Map<OsmDay, OpenSpan[]> | null {
  // Les longs horaires sont coupés en chemin (`placeFromOsm`) : la fin manque peut-être.
  if ((hours ?? '').length >= CUT) return null;
  const rules = (hours ?? '').replace(/\s+/g, ' ').replace(NEXT_RULE, '$1;').split(';').map((rule) => withoutHolidays(rule.trim())).filter(Boolean);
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
  const code = weekday(day);
  const week = code && weekOf(hours);
  return week ? (week.get(code) ?? []) : null;
}

/** Fermé ce jour-là, d'après ses horaires de la semaine (un jour férié n'est pas deviné). */
export function closedOn(hours: string | null | undefined, day: ISODate): boolean {
  return openingOn(hours, day)?.length === 0;
}
