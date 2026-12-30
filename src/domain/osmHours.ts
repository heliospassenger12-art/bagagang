/**
 * Horaires d'OpenStreetMap (« Mo-Sa 08:30-19:30; Su off ») rendus lisibles.
 *
 * On TRADUIT les abréviations, mot pour mot ; on n'interprète rien : ni « ouvert maintenant », ni
 * jour férié deviné. Ce qui n'est pas reconnu reste tel qu'OpenStreetMap l'écrit. UNE exception : `closedOn` dit
 * qu'un lieu est fermé TOUTE la journée, chaque semaine, quand c'est écrit sans ambiguïté. Logique PURE.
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

/**
 * Les jours de la semaine où le lieu est fermé du matin au soir, d'après des horaires écrits simplement (« Tu-Sa 12:00-14:00; Su off ») :
 * les jours « off », et ceux qui ne sont pas cités (c'est ainsi qu'OpenStreetMap écrit un jour fermé). Au moindre doute : aucun.
 */
export function closedWeekdays(hours: string | null | undefined): OsmDay[] {
  // Les longs horaires sont coupés en chemin (`placeFromOsm`) : la fin manque peut-être.
  if ((hours ?? '').length >= CUT) return [];
  const rules = (hours ?? '').replace(/\s+/g, ' ').replace(NEXT_RULE, '$1;').split(';').map((rule) => withoutHolidays(rule.trim())).filter(Boolean);
  const open = new Map<OsmDay, boolean>();
  for (const rule of rules) {
    const plain = PLAIN_RULE.exec(rule);
    if (!plain) return [];
    // La dernière règle qui parle d'un jour l'emporte.
    for (const day of daysOf(plain[1]!)) open.set(day, !/off|closed/.test(plain[2]!));
  }
  // Rien d'ouvert de la semaine : fermé pour de bon, ou mal écrit.
  if (![...open.values()].includes(true)) return [];
  return WEEK.filter((day) => open.get(day) !== true);
}

/** Fermé ce jour-là, d'après ses horaires de la semaine (un jour férié n'est pas deviné). */
export function closedOn(hours: string | null | undefined, day: ISODate): boolean {
  const code = WEEK[(new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7];
  return code !== undefined && closedWeekdays(hours).includes(code);
}
