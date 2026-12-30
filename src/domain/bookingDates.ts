/**
 * Lecture des dates et des heures écrites dans un document de réservation (mail, PDF, capture d'écran).
 * Partagée par `bookingImport.ts` (dates du séjour) et `bookingLegs.ts` (gares et heures d'un trajet).
 *
 * Logique pure (aucun import React/Expo), testée à travers `bookingImport.test.ts`.
 */
import { isValidISODate } from './dates';
import type { ISODate } from './types';

const MONTHS: Record<string, number> = {
  janvier: 1, janv: 1, jan: 1, january: 1,
  fevrier: 2, fevr: 2, fev: 2, feb: 2, february: 2,
  mars: 3, mar: 3, march: 3,
  avril: 4, avr: 4, apr: 4, april: 4,
  mai: 5, may: 5,
  juin: 6, jun: 6, june: 6,
  juillet: 7, juil: 7, jul: 7, july: 7,
  aout: 8, aou: 8, aug: 8, august: 8,
  septembre: 9, sept: 9, sep: 9, september: 9,
  octobre: 10, oct: 10, october: 10,
  novembre: 11, nov: 11, november: 11,
  decembre: 12, dec: 12, december: 12,
};
const MONTH_NAMES = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|');

/** Lignes où une date n'est PAS celle du séjour (date de réservation, d'annulation, de paiement…). */
const IGNORED_LINE =
  /(r[ée]serv[ée]e? le|booked on|date de (la )?r[ée]servation|booking date|[ée]mis le|issued|envoy[ée]|sent on|annul|cancel|rembours|refund|paiement|payment|pay[ée]|paid|factur|invoice|n[ée]e? le|date of birth|expire|achat|achet[ée]|purchase|bought|\bcommand[ée]|\border(ed)?\b|transaction|imprim|printed|[ée]dit[ée] le|t[ée]l[ée]charg|download|cr[ée][ée]e? le)/i;

/** Lignes à ne pas lire : date d'achat, de paiement… Libellé seul (« Date de réservation ») : la date est sur la ligne suivante. */
export function ignoredLines(lines: readonly string[]): Set<number> {
  const ignored = new Set<number>();
  lines.forEach((line, index) => {
    if (!IGNORED_LINE.test(line)) return;
    ignored.add(index);
    if (!/\d/.test(line)) ignored.add(index + 1);
  });
  return ignored;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function makeDate(year: number, month: number, day: number): ISODate | null {
  const iso = `${year}-${pad(month)}-${pad(day)}`;
  return isValidISODate(iso) ? iso : null;
}

/** Année absente : la prochaine fois que ce jour arrive (aujourd'hui compris). */
function withYear(month: number, day: number, year: number | null, today: ISODate): ISODate | null {
  if (year !== null) return makeDate(year < 100 ? 2000 + year : year, month, day);
  const thisYear = Number(today.slice(0, 4));
  const candidate = makeDate(thisYear, month, day);
  if (candidate && candidate >= today) return candidate;
  return makeDate(thisYear + 1, month, day);
}

function plain(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function datesInLine(raw: string, today: ISODate): ISODate[] {
  const line = plain(raw);
  const found: { index: number; date: ISODate }[] = [];
  const push = (index: number, date: ISODate | null) => {
    if (date) found.push({ index, date });
  };
  const year = (text: string | undefined) => (text ? Number(text) : null);

  // 2027-03-12
  for (const m of line.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) {
    push(m.index, makeDate(Number(m[1]), Number(m[2]), Number(m[3])));
  }
  // 12/03/2027, 12.03.27 (jour d'abord ; mois d'abord seulement si le jour ne peut pas être un mois)
  for (const m of line.matchAll(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4}|\d{2})\b/g)) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const [day, month] = b > 12 && a <= 12 ? [b, a] : [a, b];
    push(m.index, withYear(month, day, year(m[3]), today));
  }
  // 12 – 19 mars 2027, du 12 au 19 mars
  const range = new RegExp(
    `\\b(\\d{1,2})(?:er)?\\s*(?:-|–|—|au|to|a)\\s*(\\d{1,2})(?:er)?\\s+(${MONTH_NAMES})\\.?(?:\\s+(\\d{4}))?`,
    'g',
  );
  const rangeSpans: [number, number][] = [];
  for (const m of line.matchAll(range)) {
    const month = MONTHS[m[3]];
    push(m.index, withYear(month, Number(m[1]), year(m[4]), today));
    push(m.index + 1, withYear(month, Number(m[2]), year(m[4]), today));
    rangeSpans.push([m.index, m.index + m[0].length]);
  }
  const inRange = (index: number) => rangeSpans.some(([from, to]) => index >= from && index < to);
  // 12 mars 2027, 12 march
  const dayMonth = new RegExp(`\\b(\\d{1,2})(?:er|st|nd|rd|th)?\\s+(${MONTH_NAMES})\\b\\.?(?:\\s+(\\d{4}))?`, 'g');
  for (const m of line.matchAll(dayMonth)) {
    if (inRange(m.index)) continue;
    push(m.index, withYear(MONTHS[m[2]], Number(m[1]), year(m[3]), today));
  }
  // March 12, 2027 / Mar 12
  const monthDay = new RegExp(`\\b(${MONTH_NAMES})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4}))?`, 'g');
  for (const m of line.matchAll(monthDay)) {
    if (inRange(m.index)) continue;
    push(m.index, withYear(MONTHS[m[1]], Number(m[2]), year(m[3]), today));
  }
  return found.sort((a, b) => a.index - b.index).map((entry) => entry.date);
}

export function timeInLine(raw: string): string | null {
  const line = plain(raw);
  const m = /\b(\d{1,2})\s*(?::|h)\s*(\d{2})?\s*(am|pm)?\b/.exec(line) ?? /\b(\d{1,2})\s*(am|pm)\b/.exec(line);
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = m[2] && /^\d{2}$/.test(m[2]) ? Number(m[2]) : 0;
  const suffix = m[3] ?? (m[2] === 'am' || m[2] === 'pm' ? m[2] : undefined);
  if (suffix === 'pm' && hour < 12) hour += 12;
  if (suffix === 'am' && hour === 12) hour = 0;
  if (hour > 23 || minute > 59) return null;
  return `${pad(hour)}:${pad(minute)}`;
}

/** Heure d'une ligne qui contient aussi une date (les chiffres de la date ne comptent pas). */
export function timeOnLine(line: string): string | null {
  return timeInLine(line.replace(/\d{1,4}[/.-]\d{1,2}[/.-]\d{2,4}/g, ' ').replace(/\b\d{4}\b/g, ' '));
}

/** « 15:00 11:00 » : exactement deux heures, et rien d'autre que quelques mots courts. */
export function twoTimes(line: string): [string, string] | null {
  const found = [...line.matchAll(/\b\d{1,2}\s*(?::|h)\s*\d{2}\b/gi)].map((match) => timeInLine(match[0]));
  return line.length <= 60 && found.length === 2 && found[0] && found[1] ? [found[0], found[1]] : null;
}

/** Plus de 3 mois entre deux dates : ce n'est plus un même séjour. */
export const MAX_SPAN_DAYS = 92;

export function spanDays(from: ISODate, to: ISODate): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

export const ARRIVAL_LABEL = /(arriv[ée]e|arrival|check[- ]?in)/i;
export const DEPARTURE_LABEL = /(d[ée]part|departure|check[- ]?out)/i;

const WEEK_DAYS =
  'lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday|lun|mar|mer|jeu|ven|sam|dim|mon|tue|wed|thu|fri|sat|sun';
/** Les mois tels qu'ils s'écrivent, avec leurs accents. */
const WRITTEN_MONTHS = MONTH_NAMES.replace(/fev/g, 'f[ée]v').replace(/aou/g, 'ao[uû]').replace(/dec/g, 'd[ée]c');
const WRITTEN_DATE = new RegExp(
  [
    `(?<![\\p{L}\\d])(?:(?:le|on)\\s+)?(?:(?:${WEEK_DAYS})\\.?,?\\s+)?(?:`,
    `(?:\\d{1,2}(?:er|st|nd|rd|th)?\\s+(?:${WRITTEN_MONTHS})|(?:${WRITTEN_MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?)(?!\\p{L})\\.?,?(?:\\s+\\d{4}(?!\\d))?`,
    '|(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/.]\\d{1,2}[/.](?:\\d{4}|\\d{2}))(?!\\d)',
    ')',
  ].join(''),
  'giu',
);

/** La ligne sans ses dates : « ven. 22 janvier 2027 08:20 Paris Est » → « 08:20 Paris Est ». */
export function withoutDates(line: string): string {
  return line.normalize('NFC').replace(WRITTEN_DATE, ' ').replace(/\s+/g, ' ').trim();
}
