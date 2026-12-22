/**
 * Horaires d'OpenStreetMap (« Mo-Sa 08:30-19:30; Su off ») rendus lisibles.
 *
 * On TRADUIT les abréviations, mot pour mot ; on n'interprète rien : ni « ouvert maintenant », ni
 * jour férié deviné. Ce qui n'est pas reconnu reste tel qu'OpenStreetMap l'écrit. Logique PURE.
 */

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
