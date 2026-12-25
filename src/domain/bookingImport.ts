/**
 * « Importer une réservation » : lit le texte d'un mail de confirmation collé par la personne
 * (Airbnb, Booking, hôtel, vol, train…) et en tire ce qui y est ÉCRIT : dates, heures, prix,
 * adresse, référence. Rien n'est deviné ni inventé : un champ introuvable reste vide, et tout
 * est montré, modifiable, avant d'être enregistré.
 *
 * Logique pure (aucun import React/Expo), testée dans `bookingImport.test.ts`.
 */
import { addDays, isValidISODate, zonedWallTimeToUtc } from './dates';
import { normalizeDestination, type Destination } from './destinations';
import { BRING_MAX, PROVIDER_MAX, splitBring, type ExcursionKind } from './excursion';
import { getCurrency, toMinor } from './money';
import type { CurrencyCode, ISODate, TicketType } from './types';

export type BookingKind = 'lodging' | 'flight' | 'train' | 'bus' | 'boat' | 'car' | 'activity' | 'excursion' | 'other';

const TICKET_TYPE_OF: Record<BookingKind, TicketType | null> = {
  lodging: 'hotel',
  flight: 'flight',
  train: 'train',
  bus: 'bus',
  boat: 'boat',
  car: null,
  activity: 'concert',
  excursion: 'other',
  other: null,
};

/** Sorte de billet qui va avec une réservation (aucune pour une voiture ou « autre »). */
export function ticketTypeOfBooking(kind: BookingKind): TicketType | null {
  return TICKET_TYPE_OF[kind];
}

export interface BookingDraft {
  kind: BookingKind;
  /** Nom du site ou de la compagnie, s'il est cité (« Airbnb »). */
  provider: string;
  startDate: ISODate | null;
  endDate: ISODate | null;
  /** Heure d'arrivée / de départ (« 15:00 »), seulement si elle est écrite. */
  startTime: string | null;
  endTime: string | null;
  /** Prix total en unité mineure de `currency`. */
  amountMinor: number | null;
  currency: CurrencyCode | null;
  address: string;
  reference: string;
  /** Excursion guidée seulement : `startTime` et `address` sont alors ceux du RENDEZ-VOUS, `endTime` le retour. */
  outing?: BookingOuting;
  /** Plusieurs dates écrites et rien ne dit laquelle est la bonne : on les propose, la plus probable est déjà dans `startDate`. */
  dateChoices?: BookingDate[];
}

/** Une date lue, avec l'heure écrite sur sa ligne. */
export interface BookingDate {
  date: ISODate;
  time: string | null;
}

/** Ce qui est écrit sur une excursion, en plus du reste ; vide ou `null` quand le texte ne le dit pas. */
export interface BookingOuting {
  kind: ExcursionKind;
  provider: string;
  /** Heure de départ de la sortie, si elle est écrite en plus du rendez-vous. */
  startTime: string | null;
  bring: string[];
  /** Adresse écrite sans dire que c'est le rendez-vous : gardée dans les notes. */
  otherAddress: string;
}

export function emptyOuting(): BookingOuting {
  return { kind: 'other', provider: '', startTime: null, bring: [], otherAddress: '' };
}

export function emptyBooking(): BookingDraft {
  return {
    kind: 'other',
    provider: '',
    startDate: null,
    endDate: null,
    startTime: null,
    endTime: null,
    amountMinor: null,
    currency: null,
    address: '',
    reference: '',
  };
}

/** Vrai quand le texte n'a rien donné d'utile. */
export function isEmptyBooking(draft: BookingDraft): boolean {
  return !draft.startDate && draft.amountMinor === null && !draft.address && !draft.reference;
}

// ---------------------------------------------------------------------------
// Sorte de réservation et site
// ---------------------------------------------------------------------------

const PROVIDERS: readonly { name: string; pattern: RegExp; kind: BookingKind }[] = [
  { name: 'Airbnb', pattern: /\bairbnb\b/i, kind: 'lodging' },
  { name: 'Booking.com', pattern: /\bbooking\.com\b/i, kind: 'lodging' },
  { name: 'Abritel', pattern: /\babritel\b/i, kind: 'lodging' },
  { name: 'Vrbo', pattern: /\bvrbo\b/i, kind: 'lodging' },
  { name: 'Expedia', pattern: /\bexpedia\b/i, kind: 'other' },
  { name: 'Hotels.com', pattern: /\bhotels\.com\b/i, kind: 'lodging' },
  { name: 'SNCF', pattern: /\bsncf\b/i, kind: 'train' },
  { name: 'Trainline', pattern: /\btrainline\b/i, kind: 'train' },
  { name: 'Ouigo', pattern: /\bouigo\b/i, kind: 'train' },
  { name: 'Eurostar', pattern: /\beurostar\b/i, kind: 'train' },
  { name: 'FlixBus', pattern: /\bflixbus\b/i, kind: 'bus' },
  { name: 'BlaBlaCar', pattern: /\bblablacar\b/i, kind: 'car' },
  { name: 'Air France', pattern: /\bair\s?france\b/i, kind: 'flight' },
  { name: 'easyJet', pattern: /\beasyjet\b/i, kind: 'flight' },
  { name: 'Ryanair', pattern: /\bryanair\b/i, kind: 'flight' },
  { name: 'Transavia', pattern: /\btransavia\b/i, kind: 'flight' },
  { name: 'Vueling', pattern: /\bvueling\b/i, kind: 'flight' },
  { name: 'Wizz Air', pattern: /\bwizz\s?air\b/i, kind: 'flight' },
  { name: 'Volotea', pattern: /\bvolotea\b/i, kind: 'flight' },
  { name: 'Lufthansa', pattern: /\blufthansa\b/i, kind: 'flight' },
  { name: 'Trenitalia', pattern: /\btrenitalia\b/i, kind: 'train' },
  { name: 'Renfe', pattern: /\brenfe\b/i, kind: 'train' },
  { name: 'GetYourGuide', pattern: /\bgetyourguide\b/i, kind: 'activity' },
  { name: 'Tiqets', pattern: /\btiqets\b/i, kind: 'activity' },
  { name: 'Ticketmaster', pattern: /\bticketmaster\b/i, kind: 'activity' },
  { name: 'Fnac Spectacles', pattern: /\bfnac\s?spectacles?\b/i, kind: 'activity' },
  { name: 'See Tickets', pattern: /\bsee\s?tickets\b/i, kind: 'activity' },
  { name: 'Billetweb', pattern: /\bbilletweb\b/i, kind: 'activity' },
  { name: 'Weezevent', pattern: /\bweezevent\b/i, kind: 'activity' },
];

const KIND_WORDS: readonly [BookingKind, RegExp][] = [
  ['lodging', /\b(logement|h[ôo]tel|hotel|appartement|check[- ]?in|check[- ]?out|nuit(?:s|ée|ées)?|nights?|h[ôo]te|host|chambre|room|g[îi]te)\b/i],
  ['flight', /\b(vol|flight|embarquement|boarding|a[ée]roport|airport|terminal)\b/i],
  ['train', /\b(train|tgv|voiture \d+|coach \d+|gare)\b/i],
  ['boat', /\b(ferry|bateau|travers[ée]e)\b/i],
  ['bus', /\b(bus|autocar)\b/i],
  ['car', /\b(location de voiture|car rental|v[ée]hicule)\b/i],
  ['activity', /\b(billets? d['’]entr[ée]e|visite|mus[ée]e|museum|concert|festival|spectacle|th[ée][âa]tre|exposition|admission|guided tour)\b/i],
];

/** Mots d'un billet de spectacle : ils passent avant « gare », « hôtel » ou « bus », souvent cités dans ses infos d'accès. */
const SHOW_TICKET = /\b(concert|festival|spectacle|ouverture des portes|doors open|fosse|placement libre)\b/i;

/** « Paris → Lyon », « Paris Orly > Barcelone » : le départ et l'arrivée sur une même ligne. */
const ROUTE_LINE = /(\p{L}[^→>\n]*?)\s*(?:→|->|>|➔|➜)\s*(\p{L}[^→>\n]*)/u;

/** Aller ET retour écrits : deux dates, un seul billet. */
const ROUND_TRIP = /\b(retour|return|inbound)\b/i;

const CHECK_IN = /\bcheck[- ]?(in|out)\b/i;

function detectKind(text: string): { kind: BookingKind; provider: string } {
  const provider = PROVIDERS.find((entry) => entry.pattern.test(text));
  if (provider && provider.kind !== 'other') return { kind: provider.kind, provider: provider.name };
  // « Location de voiture » avant le reste : ses mots (« voiture 7 », « aéroport ») se lisent aussi sur un billet.
  const rental = /\b(location de voiture|car rental)\b/i.test(text);
  const kind = rental ? 'car' : SHOW_TICKET.test(text) && !CHECK_IN.test(text) && !ROUTE_LINE.test(text) ? 'activity' : (KIND_WORDS.find(([, pattern]) => pattern.test(text))?.[0] ?? 'other');
  return { kind, provider: provider?.name ?? '' };
}

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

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

interface FoundDate {
  date: ISODate;
  line: number;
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

function datesInLine(raw: string, today: ISODate): ISODate[] {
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

function timeInLine(raw: string): string | null {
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
function timeOnLine(line: string): string | null {
  return timeInLine(line.replace(/\d{1,4}[/.-]\d{1,2}[/.-]\d{2,4}/g, ' ').replace(/\b\d{4}\b/g, ' '));
}

/** « 15:00 11:00 » : exactement deux heures, et rien d'autre que quelques mots courts. */
function twoTimes(line: string): [string, string] | null {
  const found = [...line.matchAll(/\b\d{1,2}\s*(?::|h)\s*\d{2}\b/gi)].map((match) => timeInLine(match[0]));
  return line.length <= 60 && found.length === 2 && found[0] && found[1] ? [found[0], found[1]] : null;
}

/** Plus de 3 mois entre deux dates : ce n'est plus un même séjour. */
const MAX_SPAN_DAYS = 92;

function spanDays(from: ISODate, to: ISODate): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

/** Au-delà, ce n'est plus un choix mais un calendrier. */
const MAX_DATE_CHOICES = 6;

/** Date annoncée par un libellé (« Arrivée », « Départ »), avec son heure si elle est écrite. */
interface LabelledDate {
  date: ISODate;
  time: string | null;
  /** Ligne du libellé, et ligne où la date est écrite (la même, ou la suivante). */
  line: number;
  dateLine: number;
}

const ARRIVAL_LABEL = /(arriv[ée]e|arrival|check[- ]?in)/i;
const DEPARTURE_LABEL = /(d[ée]part|departure|check[- ]?out)/i;

function detectDates(lines: readonly string[], today: ISODate, kind: BookingKind) {
  const all: FoundDate[] = [];
  const arrivals: LabelledDate[] = [];
  const departures: LabelledDate[] = [];

  // Libellé seul (« Date de réservation ») : la date ignorée est sur la ligne suivante.
  const ignored = new Set<number>();
  lines.forEach((line, index) => {
    if (IGNORED_LINE.test(line)) {
      ignored.add(index);
      if (!/\d/.test(line)) ignored.add(index + 1);
    }
  });

  lines.forEach((line, index) => {
    if (ignored.has(index)) return;
    const dates = datesInLine(line, today);
    const next = ignored.has(index + 1) ? '' : (lines[index + 1] ?? '');
    for (const date of dates) all.push({ date, line: index });
    // Libellé seul sur sa ligne (« Arrivée ») et date juste en dessous : cas fréquent des mails.
    const labelled = dates.length ? dates : datesInLine(next, today);
    // Heure sur la même ligne que la date, ou seule sur la ligne d'après (« 15:00 »).
    const after = lines[index + (dates.length ? 1 : 2)] ?? '';
    const timeSource = `${dates.length ? line : next} ${after.length <= 24 && !datesInLine(after, today).length ? after : ''}`;
    if (!labelled.length) return;
    const dateLine = dates.length ? index : index + 1;
    const arrival = ARRIVAL_LABEL.exec(line);
    const departure = DEPARTURE_LABEL.exec(line);
    if (arrival && departure) {
      // Les deux libellés sur une ligne (« Arrivée … Départ … ») : les dates dans le même ordre, sans heure sûre.
      const [first, second] = arrival.index < departure.index ? [arrivals, departures] : [departures, arrivals];
      // Deux colonnes (capture d'écran) : deux dates sur une ligne, puis deux heures sur la suivante.
      const times = labelled.length === 2 ? twoTimes(lines[dateLine + 1] ?? '') : null;
      first.push({ date: labelled[0], time: times?.[0] ?? null, line: index, dateLine });
      if (labelled.length > 1) second.push({ date: labelled[1], time: times?.[1] ?? null, line: index, dateLine });
    } else if (arrival || departure) {
      (arrival ? arrivals : departures).push({ date: labelled[0], time: timeOnLine(timeSource), line: index, dateLine });
    }
  });

  const sameStay = (from: ISODate, to: ISODate) => to >= from && spanDays(from, to) <= MAX_SPAN_DAYS;
  const lineOf = (date: ISODate) => all.find((entry) => entry.date === date)?.line;

  // Un trajet : on PART d'abord (« Départ » = le début), alors qu'on ARRIVE d'abord dans un logement.
  // Sorte inconnue : l'ordre des libellés dans le texte le dit.
  const firstArrival = arrivals[0]?.line ?? Infinity;
  const firstDeparture = departures[0]?.line ?? Infinity;
  const trip = kind === 'lodging' ? false : kind === 'other' || kind === 'activity' ? firstDeparture < firstArrival : true;

  if (trip && departures.length) {
    const start = departures[0];
    // Un second départ, un autre jour : c'est le retour.
    const back = departures.find((entry) => entry.line > start.line && entry.date > start.date && sameStay(start.date, entry.date));
    if (back) return { startDate: start.date, endDate: back.date, startTime: start.time, endTime: back.time };
    // Une date plus tardive ailleurs (« Retour le 9 mai ») ; une date d'ARRIVÉE n'est pas un retour.
    const arrivalLines = new Set(arrivals.map((entry) => entry.dateLine));
    const later = all
      .filter((entry) => !arrivalLines.has(entry.line) && entry.date > start.date && sameStay(start.date, entry.date))
      .map((entry) => entry.date)
      .sort();
    const last = later.at(-1);
    if (last) {
      const endLine = lineOf(last);
      return { startDate: start.date, endDate: last, startTime: start.time, endTime: endLine !== undefined ? timeOnLine(lines[endLine]) : null };
    }
    // Trajet simple : l'heure d'arrivée du même jour, si elle est écrite (la dernière, s'il y a une correspondance).
    const arrivalTime = arrivals
      .filter((entry) => entry.line >= start.line && entry.date === start.date && entry.time !== null && (start.time === null || entry.time > start.time))
      .map((entry) => entry.time as string)
      .sort()
      .at(-1);
    return { startDate: start.date, endDate: arrivalTime ? start.date : null, startTime: start.time, endTime: arrivalTime ?? null };
  }

  // Un séjour : « Arrivée » puis « Départ ».
  const s = arrivals[0] ?? null;
  const e = s ? (departures.find((entry) => entry.line >= s.line) ?? null) : null;
  const startTime = s?.time ?? null;
  if (s && e && sameStay(s.date, e.date)) {
    return { startDate: s.date, endDate: e.date, startTime, endTime: e.time };
  }

  // Un spectacle, une visite, ou une réservation inconnue : plusieurs dates sans libellé. On n'en fait pas un séjour
  // (la date d'achat passerait pour le premier jour) : la plus probable d'abord, et la personne choisit.
  if (!s && kind !== 'lodging' && !(kind !== 'activity' && kind !== 'other' && lines.some((line) => ROUND_TRIP.test(line)))) {
    const written = all.length ? all : lines.flatMap((line, index) => datesInLine(line, today).map((date) => ({ date, line: index })));
    // « Du 12 au 14 juin » : une seule ligne, donc une seule réservation sur plusieurs jours.
    const oneLine = new Set(written.map((entry) => entry.line)).size === 1;
    const choices = written
      .map(({ date, line }): BookingDate => ({ date, time: timeOnLine(lines[line]) ?? (/^\D{0,12}\d{1,2}\s*[:h]/i.test(lines[line + 1] ?? '') ? timeOnLine(lines[line + 1]) : null) }))
      .sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : Number(y.time !== null) - Number(x.time !== null)))
      .filter((entry, index, list) => index === 0 || list[index - 1].date !== entry.date);
    if (!oneLine && choices.length > 1) {
      // Un billet s'achète avant : une date à venir l'emporte, et une date avec son heure aussi.
      const coming = choices.filter((entry) => entry.date > today);
      const pool = coming.length ? coming : choices.slice(-1);
      const best = pool.find((entry) => entry.time !== null) ?? pool[0];
      return { startDate: best.date, endDate: null, startTime: best.time, endTime: null, dateChoices: choices.slice(0, MAX_DATE_CHOICES) };
    }
  }

  // Sinon : la première date du séjour, et la plus lointaine qui reste dans un même séjour.
  if (!all.length) return { startDate: s?.date ?? null, endDate: null, startTime, endTime: null };
  const first = s?.date ?? [...all].sort((x, y) => (x.date < y.date ? -1 : 1))[0].date;
  const later = all.map((entry) => entry.date).filter((date) => sameStay(first, date));
  const last = later.sort().at(-1) ?? first;
  // Heure écrite sur la ligne de la date (« Le 12/06/2027 à 07h52 »), sinon aucune.
  const startLine = lineOf(first);
  const endLine = last !== first ? lineOf(last) : undefined;
  return {
    startDate: first,
    endDate: last !== first ? last : null,
    startTime: startTime ?? (startLine !== undefined ? timeOnLine(lines[startLine]) : null),
    endTime: endLine !== undefined ? timeOnLine(lines[endLine]) : null,
  };
}

// ---------------------------------------------------------------------------
// Prix
// ---------------------------------------------------------------------------

const SYMBOLS: readonly [RegExp, CurrencyCode][] = [
  [/€|\beur\b|\beuros?\b/i, 'EUR'],
  [/£|\bgbp\b/i, 'GBP'],
  [/\bchf\b/i, 'CHF'],
  [/\$\s?ca\b|\bcad\b|ca\$/i, 'CAD'],
  [/\$\s?au\b|\baud\b|a\$/i, 'AUD'],
  [/\busd\b|us\$|\$/i, 'USD'],
  [/¥|\bjpy\b|\byen\b/i, 'JPY'],
  [/\bmad\b|\bdh\b/i, 'MAD'],
  [/\bczk\b|kč/i, 'CZK'],
  [/\bpln\b|zł/i, 'PLN'],
  [/\bdkk\b/i, 'DKK'],
  [/\bnok\b/i, 'NOK'],
  [/\bsek\b/i, 'SEK'],
  [/\bhuf\b|\bft\b/i, 'HUF'],
];

const CURRENCY_TOKEN = String.raw`(?:€|£|¥|\$\s?ca|\$\s?au|ca\$|a\$|us\$|\$|eur(?:os?)?|gbp|chf|cad|aud|usd|jpy|yen|mad|dh|czk|kč|pln|zł|dkk|nok|sek|huf|ft)`;
const NUMBER = String.raw`(\d{1,3}(?:[ \u00A0\u202F.,’']\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)`;
const AMOUNT_AFTER = new RegExp(`${NUMBER}\\s*(${CURRENCY_TOKEN})(?![a-z])`, 'gi');
const AMOUNT_BEFORE = new RegExp(`(${CURRENCY_TOKEN})\\s*${NUMBER}`, 'gi');
const TOTAL_LINE = /(total|montant|prix|price|amount|pay[ée]|paid|tarif|à payer|due)/i;
const NOT_TOTAL_LINE = /(par nuit|\/ ?nuit|per night|\/ ?night|x \d+ nuits?|caution|deposit|frais de m[ée]nage|cleaning|taxe|tax|r[ée]duction|discount|remise|annul|cancel)/i;

function currencyOf(token: string): CurrencyCode | null {
  return SYMBOLS.find(([pattern]) => pattern.test(token))?.[1] ?? null;
}

/** « 1 234,56 », « 1,234.56 », « 1.234 » → nombre (séparateur de milliers ou décimal selon la forme). */
function readNumber(text: string): number | null {
  const compact = text.replace(/[ \u00A0\u202F’']/g, '');
  const lastComma = compact.lastIndexOf(',');
  const lastDot = compact.lastIndexOf('.');
  let normalized = compact;
  if (lastComma !== -1 && lastDot !== -1) {
    const decimal = lastComma > lastDot ? ',' : '.';
    normalized = compact.split(decimal === ',' ? '.' : ',').join('').replace(',', '.');
  } else if (lastComma !== -1 || lastDot !== -1) {
    const separator = lastComma !== -1 ? ',' : '.';
    const parts = compact.split(separator);
    // Un seul séparateur suivi de 3 chiffres (« 1.234 », « 1,234 ») : ce sont des milliers.
    normalized = parts.length > 2 || parts.at(-1)!.length === 3 ? parts.join('') : parts.join('.');
  }
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 ? value : null;
}

interface FoundAmount {
  value: number;
  currency: CurrencyCode;
  total: boolean;
}

function detectAmount(lines: readonly string[]): { amountMinor: number | null; currency: CurrencyCode | null } {
  const found: FoundAmount[] = [];
  lines.forEach((line, index) => {
    if (NOT_TOTAL_LINE.test(line)) return;
    const previous = lines[index - 1] ?? '';
    const total = TOTAL_LINE.test(line) || (TOTAL_LINE.test(previous) && !/\d/.test(previous));
    const read = (numberText: string, token: string) => {
      const value = readNumber(numberText);
      const currency = currencyOf(token);
      if (value !== null && currency) found.push({ value, currency, total });
    };
    for (const m of line.matchAll(AMOUNT_AFTER)) read(m[1], m[2]);
    for (const m of line.matchAll(AMOUNT_BEFORE)) read(m[2], m[1]);
  });
  if (!found.length) return { amountMinor: null, currency: null };
  // Le montant d'une ligne « Total » ; sinon le plus élevé (le total dépasse chaque ligne de détail).
  const pool = found.some((entry) => entry.total) ? found.filter((entry) => entry.total) : found;
  const best = pool.reduce((a, b) => (b.value > a.value ? b : a));
  const { decimals } = getCurrency(best.currency);
  const amountMinor = toMinor(Number(best.value.toFixed(decimals)), best.currency);
  return amountMinor > 0 ? { amountMinor, currency: best.currency } : { amountMinor: null, currency: null };
}

// ---------------------------------------------------------------------------
// Adresse et référence
// ---------------------------------------------------------------------------

// « Adresse », « Adresse de l'établissement : … », « Hotel address: … », « Lieu ».
const ADDRESS_LABEL =
  /^\s*(?:[\p{L}’' ]{0,20}\s)?(?:adresse|address|lieu|location|emplacement)(?:\s[^:：\d]{0,30})?\s*[:：]\s*(.*)$|^\s*(?:adresse|address|lieu|location|emplacement)(?:\s[^:：\d]{0,30})?\s*()$/iu;
const STREET =
  /\b\d{1,4}\s?(bis|ter)?,?\s+(rue|avenue|av\.|boulevard|bd|place|chemin|all[ée]e|impasse|quai|route|cours|street|st\.?|road|rd\.?|lane|ave|via|viale|piazza|calle|carrer|avenida|rua|strasse|straße|str\.|gasse|plein|straat|ulica)\b/i;
const STREET_FIRST = /\b(via|viale|piazza|calle|carrer|avenida|rua|rue)\s+[^\d,]{2,40}\s*,?\s*\d{1,4}\b/i;

function cleanLine(line: string): string {
  return line.replace(/\s+/g, ' ').replace(/^[\s\-–•·:]+|[\s\-–•·:]+$/g, '').trim();
}

/** « Voiture 7, place 42 » : une place assise, pas une adresse. */
const SEAT = /\b(voiture|coach|wagon|si[èe]ge|seat)\s*(?:n°|no\.?)?\s*\d|\bplace\s*(?:n°|no\.?)?\s*\d/i;
// Tableau d'un PDF : « Adresse 12 rue des Lilas, 75011 Paris » (libellé et valeur sur une ligne, sans deux-points).
const ADDRESS_ROW = /^\s*(?:adresse|address)\s+(\S.{5,})$/i;

function looksLikeAddress(text: string): boolean {
  return /\d/.test(text) && (text.includes(',') || /\b\d{4,5}\b/.test(text) || STREET.test(text) || STREET_FIRST.test(text));
}

function detectAddress(lines: readonly string[]): string {
  for (let index = 0; index < lines.length; index += 1) {
    // « Votre adresse e-mail : … » n'est pas l'adresse du logement.
    if (/@|https?:|e-?mail/i.test(lines[index])) continue;
    const m = ADDRESS_LABEL.exec(lines[index]);
    if (!m) {
      const row = ADDRESS_ROW.exec(lines[index]);
      if (row && looksLikeAddress(row[1])) return cleanLine(row[1]).slice(0, 160);
      continue;
    }
    const same = cleanLine(m[1] ?? m[2] ?? '');
    if (same.length >= 6) return same.slice(0, 160);
    // Libellé seul : l'adresse est sur une ou deux lignes en dessous.
    const below = [lines[index + 1], lines[index + 2]].map((line) => cleanLine(line ?? '')).filter(Boolean);
    const first = below[0] ?? '';
    if (first.length >= 6) {
      const second = below[1] ?? '';
      // Rue sur une ligne, code postal et ville sur la suivante ; ou ligne coupée après une virgule.
      const join = second.length < 60 && ((!first.includes(',') && /\b\d{4,5}\b/.test(second)) || (first.endsWith(',') && second !== ''));
      return (join ? `${first.replace(/,$/, '')}, ${second}` : first.replace(/,$/, '')).slice(0, 160);
    }
  }
  const line = lines.find((entry) => (STREET.test(entry) || STREET_FIRST.test(entry)) && !SEAT.test(entry));
  return line ? cleanLine(line).slice(0, 160) : '';
}

const REFERENCE =
  /(code de (?:confirmation|r[ée]servation)|confirmation code|confirmation number|num[ée]ro de (?:r[ée]servation|confirmation|dossier)|n° de (?:r[ée]servation|confirmation|dossier)|r[ée]f[ée]rence(?: de r[ée]servation)?|booking (?:number|reference|ref)|reservation (?:number|code)|pnr|dossier)\s*(?:n°|no\.?|#)?\s*[:：]?\s*([A-Z0-9][A-Z0-9.-]{3,19}[A-Z0-9])/i;

function detectReference(lines: readonly string[]): string {
  const valid = (code: string) => /\d|^[A-Z]{5,8}$/.test(code);
  for (let index = 0; index < lines.length; index += 1) {
    const m = REFERENCE.exec(lines[index]);
    if (m && valid(m[2])) return m[2].toUpperCase();
    // Libellé seul, code sur la ligne suivante.
    if (/(code de (?:confirmation|r[ée]servation)|confirmation code|r[ée]f[ée]rence|booking number|n° de r[ée]servation)\s*[:：]?\s*$/i.test(lines[index])) {
      const next = cleanLine(lines[index + 1] ?? '');
      if (/^[A-Z0-9][A-Z0-9.-]{3,19}$/i.test(next) && valid(next)) return next.toUpperCase();
    }
    // Case étroite d'un tableau (PDF) : libellé coupé en deux ou trois lignes courtes (« Numéro de » / « confirmation » / « 4127.889 »).
    if (!m && lines[index].length <= 40) {
      for (const span of [2, 3]) {
        const parts = lines.slice(index, index + span);
        if (parts.length < span || parts.some((part) => part.length > 40)) break;
        const joined = REFERENCE.exec(parts.join(' '));
        // Le libellé commence sur la première ligne et le code est plus bas.
        const spans = joined && joined.index < parts[0].length && joined.index + joined[0].length > parts[0].length;
        if (joined && spans && valid(joined[2])) return joined[2].toUpperCase();
      }
    }
  }
  return '';
}

// ---------------------------------------------------------------------------
// Excursion guidée : rendez-vous, retour, prestataire, à emporter
// ---------------------------------------------------------------------------

const EXCURSION_WORDS: readonly [ExcursionKind, RegExp][] = [
  ['sledDogs', /\b(chiens? de tra[îi]neaux?|dog[- ]?sled(?:ding)?|husky|huskies)\b/i],
  ['snowmobile', /\b(motoneiges?|snowmobil(?:e|es|ing))\b/i],
  ['sleigh', /\b(tra[îi]neaux?|sleigh)\b/i],
  ['safari', /\bsafaris?\b/i],
  ['hike', /(\brandonn[ée]e (?:guid[ée]e|accompagn[ée]e)|\bguided hik(?:e|ing)\b|\bguided trek\b)/i],
  ['boat', /\b(sortie (?:en )?(?:bateau|mer)|excursion en (?:bateau|mer)|boat (?:trip|tour)|whale watching)\b/i],
  ['dayTrip', /(\bexcursion (?:à|d['’]une|de) (?:la )?journ[ée]e|\bday (?:trip|tour)\b|\bvisite d['’]une journ[ée]e)/i],
  ['other', /\bexcursions?\b/i],
];
/** Mots d'un spectacle ou d'un musée : « Safari » dans un titre de concert n'est pas une excursion. */
const SHOW_WORDS = /\b(concert|festival|spectacle|th[ée][âa]tre|exposition|mus[ée]e|museum)\b/i;

const MEETING_PLACE = /^(?:(?:point|lieu|adresse) (?:de|du) (?:rendez[- ]vous|rdv|rencontre|prise en charge)|meeting (?:point|place|location)|pick[- ]?up (?:point|place|location))\b/i;
const MEETING_TIME = /^(?:heure (?:de|du) (?:rendez[- ]vous|rdv|rencontre|prise en charge)|meeting time|pick[- ]?up time)\b/i;
const MEETING = /^(?:rendez[- ]vous|rdv|meeting|pick[- ]?up|prise en charge)\b/i;
const RETURN = /^(?:heure (?:de|du) (?:retour|fin)|(?:date et heure de )?retour|fin (?:de (?:la |l['’])?(?:sortie|excursion|visite|safari|activit[ée]))|return(?: time)?|end time)\b/i;
const OUTING_START = /^(?:heure (?:de|du) (?:d[ée]part|d[ée]but)|d[ée]part|d[ée]but|start(?:ing)? time|departure(?: time)?)\b/i;
const OPERATOR = /^(?:prestataire|organisateur|op[ée]rateur|votre guide|nom du guide|your guide|(?:tour |local |activity )?operator|activity provider)\s*[:：]\s*(.*)$|^(?:organis[ée]e? par|operated by|provided by)\s*[:：]?\s+(.+)$/i;
const BRING = /^(?:(?:ce qu['’]il faut )?(?:à )?(?:apporter|emporter|pr[ée]voir)|what to bring|(?:please )?bring|to bring)\s*[:：]?\s*(.*)$/i;
const BULLET = /^[-–•*·]\s*\S/;
/** « 15 min avant », « environ 1 h » : une durée, pas une heure de rendez-vous. */
const RELATIVE = /\b(avant|before|prior|apr[èe]s|after|dur[ée]e|duration)\b/i;

function excursionKindOf(text: string): ExcursionKind | null {
  return EXCURSION_WORDS.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}

const isLabel = (line: string) => /[:：]\s*$/.test(line) || [MEETING_PLACE, MEETING_TIME, MEETING, RETURN, OUTING_START, OPERATOR, BRING].some((label) => label.test(line));

/** Texte écrit après le libellé, ou sur la ligne d'après quand le libellé est seul. */
function labelValue(lines: readonly string[], index: number, label: RegExp): string {
  const same = cleanLine(lines[index].replace(label, '').replace(/^\s*[:：]/, ''));
  if (same) return same;
  const next = lines[index + 1] ?? '';
  return next && !isLabel(next) ? cleanLine(next) : '';
}

const MONTH_WORDS = 'janv|f[ée]v|mars|avr|mai|juin|juil|ao[ûu]t|sept|oct|nov|d[ée]c|jan|feb|mar|apr|may|jun|jul|aug|sep|dec';

/** Une ligne « Rendez-vous : … » moins sa date et son heure : le lieu, s'il en reste un. */
function placeOf(value: string): string {
  const rest = value
    .replace(/\b(?:le |on )?(?:lun|mar|mer|jeu|ven|sam|dim|mon|tue|wed|thu|fri|sat|sun)\p{L}*\.?,?\s+(?=\d)/giu, '')
    .replace(/\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}[/.]\d{1,2}[/.]\d{2,4}\b/g, '')
    .replace(new RegExp(`\\b(?:le )?\\d{1,2}(?:er|st|nd|rd|th)?\\s+(?:${MONTH_WORDS})\\p{L}*\\.?(?:\\s+\\d{4})?`, 'giu'), '')
    .replace(/(?:(?:^|\s)(?:à|at|vers|from)\s+)?\b\d{1,2}\s*(?::|h)\s*(?:\d{2})?\s*(?:am|pm)?\b|\b\d{1,2}\s*(?:am|pm)\b/gi, '')
    .replace(/^[\s,;.–·-]+|[\s,;–·-]+$/g, '');
  return (rest.match(/\p{L}/gu)?.length ?? 0) >= 4 ? cleanLine(rest).slice(0, 120) : '';
}

interface FoundOuting {
  meetingPlace: string;
  meetingTime: string | null;
  meetingDate: ISODate | null;
  returnTime: string | null;
  returnDate: ISODate | null;
  outing: BookingOuting;
}

/** Lit les libellés d'une excursion. Un libellé absent laisse le champ vide : rien n'est déduit. */
function readOuting(lines: readonly string[], today: ISODate): FoundOuting {
  const found: FoundOuting = { meetingPlace: '', meetingTime: null, meetingDate: null, returnTime: null, returnDate: null, outing: emptyOuting() };
  const { outing } = found;
  lines.forEach((line, index) => {
    const time = (label: RegExp) => {
      const value = labelValue(lines, index, label);
      return RELATIVE.test(value) ? null : timeOnLine(value);
    };
    const date = (label: RegExp) => datesInLine(labelValue(lines, index, label), today)[0] ?? null;
    if (MEETING_PLACE.test(line)) {
      const value = labelValue(lines, index, MEETING_PLACE);
      found.meetingPlace ||= placeOf(value);
      found.meetingTime ??= time(MEETING_PLACE);
    } else if (MEETING_TIME.test(line)) {
      found.meetingTime ??= time(MEETING_TIME);
      found.meetingDate ??= date(MEETING_TIME);
    } else if (MEETING.test(line)) {
      // « Rendez-vous le 12 juin à 8h30 » donne l'heure ; le lieu n'est repris que derrière un « : ».
      found.meetingTime ??= time(MEETING);
      found.meetingDate ??= date(MEETING);
      if (/^[^:：]{0,20}[:：]/.test(line) && !RELATIVE.test(line)) found.meetingPlace ||= placeOf(labelValue(lines, index, MEETING));
    } else if (RETURN.test(line)) {
      if (found.returnTime === null) {
        found.returnTime = time(RETURN);
        if (found.returnTime) found.returnDate = date(RETURN);
      }
    } else if (OUTING_START.test(line)) {
      outing.startTime ??= time(OUTING_START);
      found.meetingDate ??= date(OUTING_START);
    }
    const operator = OPERATOR.exec(line);
    if (operator && !outing.provider) {
      const next = lines[index + 1] ?? '';
      outing.provider = cleanLine(operator[1] || operator[2] || (isLabel(next) ? '' : next)).slice(0, PROVIDER_MAX);
    }
    const bring = BRING.exec(line);
    if (bring && outing.bring.length === 0) {
      let items = bring[1];
      if (!items) {
        const below: string[] = [];
        for (const next of lines.slice(index + 1, index + 13)) {
          if (!BULLET.test(next)) break;
          below.push(next);
        }
        const [next = ''] = lines.slice(index + 1, index + 2);
        items = below.length ? below.join('\n') : isLabel(next) ? '' : next;
      }
      outing.bring = splitBring(items.slice(0, BRING_MAX));
    }
  });
  return found;
}

/**
 * Le texte parle-t-il d'une excursion ? Il faut le mot (« safari », « sortie en bateau »…), et, si autre chose y ressemble
 * aussi (un hôtel, un vol cités dans le mail), un rendez-vous écrit. Un site de logement ou de transport n'en est jamais une.
 */
function outingKind(text: string, base: BookingKind, provider: string, hasMeeting: boolean): ExcursionKind | null {
  if (provider && PROVIDERS.some((entry) => entry.name === provider && entry.kind !== 'activity' && entry.kind !== 'other')) return null;
  const kind = excursionKindOf(text);
  if (kind === null) return hasMeeting && PROVIDERS.some((entry) => entry.name === provider && entry.kind === 'activity') ? 'other' : null;
  if (hasMeeting) return kind;
  const alike = base === 'other' || base === 'boat' || (base === 'activity' && !SHOW_WORDS.test(text));
  return alike ? kind : null;
}

function asExcursion(draft: BookingDraft, lines: readonly string[], today: ISODate): BookingDraft {
  const found = readOuting(lines, today);
  const kind = outingKind(lines.join('\n'), draft.kind, draft.provider, Boolean(found.meetingPlace || found.meetingTime));
  if (kind === null) return draft;
  // « Lieu de rendez-vous » ressemble à une adresse : on le retire pour trouver l'autre, s'il y en a une.
  const other = detectAddress(lines.filter((line) => !MEETING_PLACE.test(line)));
  const startDate = found.meetingDate ?? draft.startDate;
  // Plusieurs jours seulement si les deux dates sont écrites ensemble (« du 12 au 14 juin ») ou au retour.
  const range = lines.some((line) => {
    const dates = datesInLine(line, today);
    return draft.endDate !== null && startDate !== null && dates.includes(startDate) && dates.includes(draft.endDate);
  });
  // Sans heure de rendez-vous écrite, on reprend l'heure de départ : c'est elle qu'il ne faut pas manquer.
  const startTime = found.meetingTime ?? found.outing.startTime ?? (startDate === draft.startDate ? draft.startTime : null);
  const written = found.returnDate ?? (range ? draft.endDate : null);
  // Rentré après minuit (« 20:00 → 01:00 ») : le lendemain.
  const sameDay = found.returnTime && startDate ? (startTime && found.returnTime < startTime ? addDays(startDate, 1) : startDate) : null;
  const endDate = startDate && written && written >= startDate ? written : sameDay;
  const { dateChoices, ...sure } = draft;
  return {
    ...sure,
    ...(found.meetingDate || !dateChoices ? {} : { dateChoices }),
    kind: 'excursion',
    startDate,
    startTime,
    endDate,
    endTime: found.returnTime,
    address: found.meetingPlace,
    outing: { ...found.outing, kind, otherAddress: other === found.meetingPlace ? '' : other },
  };
}

// ---------------------------------------------------------------------------
// Ensemble
// ---------------------------------------------------------------------------

const MAX_IMPORT_TEXT = 120_000;
const MAX_IMPORT_LINES = 3000;
const MAX_IMPORT_LINE = 500;

/** Lit un mail de réservation collé. `today` sert à compléter une date écrite sans année. */
export function parseBooking(text: string, today: ISODate): BookingDraft {
  // Bornes : un texte démesuré ou une ligne sans fin (collés par erreur ou fabriqués) ne doit pas figer l'app.
  const lines = text
    .slice(0, MAX_IMPORT_TEXT)
    .replace(/\r/g, '')
    .split('\n')
    .slice(0, MAX_IMPORT_LINES)
    .map((line) => line.replace(/\s+/g, ' ').trim().slice(0, MAX_IMPORT_LINE))
    .filter(Boolean);
  if (!lines.length) return emptyBooking();
  const found = detectKind(lines.join('\n'));
  const draft: BookingDraft = {
    ...found,
    ...detectDates(lines, today, found.kind),
    ...detectAmount(lines),
    address: detectAddress(lines),
    reference: detectReference(lines),
  };
  return asExcursion(draft, lines, today);
}

/**
 * Ville connue citée dans l'adresse (d'abord) ou dans le texte (nom écrit avec une majuscule,
 * en mot entier). `null` si aucune : la personne tape la destination elle-même.
 */
export function destinationIn(
  address: string,
  text: string,
  list: readonly Destination[],
): Destination | null {
  const words = ` ${normalizeDestination(address.replace(/[,;]/g, ' '))} `;
  // Dans une adresse, la ville vient APRÈS la rue : « Carrer de Mallorca 214, Barcelona » est à Barcelone.
  let best: { destination: Destination; end: number; length: number } | null = null;
  for (const destination of list) {
    for (const name of [destination.name, ...(destination.aliases ?? [])].map(normalizeDestination)) {
      const index = name.length >= 3 ? words.lastIndexOf(` ${name} `) : -1;
      if (index === -1) continue;
      const end = index + name.length;
      if (!best || end > best.end || (end === best.end && name.length > best.length)) best = { destination, end, length: name.length };
    }
  }
  if (best) return best.destination;
  return citiesIn(text, list)[0] ?? null;
}

/** Villes connues écrites dans le texte (majuscule, mot entier) : la plus citée d'abord, puis la première écrite. */
export function citiesIn(text: string, list: readonly Destination[]): Destination[] {
  const found: { destination: Destination; count: number; index: number }[] = [];
  for (const destination of list) {
    let count = 0;
    let index = Infinity;
    for (const name of new Set([destination.name, ...(destination.aliases ?? [])])) {
      if (name.length < 4) continue;
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      for (const match of text.matchAll(new RegExp(`(?:^|[^\\p{L}])${escaped}(?![\\p{L}])`, 'gu'))) {
        count += 1;
        index = Math.min(index, match.index);
      }
    }
    if (count) found.push({ destination, count, index });
  }
  return found.sort((a, b) => b.count - a.count || a.index - b.index).map((entry) => entry.destination);
}

/**
 * Ville où l'on ARRIVE d'après un billet (« Paris → Lyon », « Arrivée … Lyon Part-Dieu »). Si le billet ne
 * le dit pas clairement, `null` : la ville de départ ne doit jamais devenir la destination du voyage.
 */
export function arrivalCityIn(text: string, list: readonly Destination[]): Destination | null {
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    const route = ROUTE_LINE.exec(line);
    const city = route ? citiesIn(route[2], list).sort((a, b) => route[2].indexOf(a.name) - route[2].indexOf(b.name))[0] : undefined;
    if (city) return city;
  }
  for (let index = 0; index < lines.length; index += 1) {
    if (!/(arriv[ée]e|arrival|à destination de)/i.test(lines[index]) || DEPARTURE_LABEL.test(lines[index])) continue;
    for (const line of lines.slice(index, index + 3)) {
      if (line !== lines[index] && DEPARTURE_LABEL.test(line)) break;
      const [city] = citiesIn(line, list);
      if (city) return city;
    }
  }
  return null;
}

/**
 * Début et fin de l'événement du planning, dans le fuseau du voyage. Sans heure écrite dans le
 * mail, le jour commence à 0 h et `timed` vaut `false` (pas de rappel à une heure inventée).
 */
export function bookingInstants(
  draft: Pick<BookingDraft, 'startDate' | 'endDate' | 'startTime' | 'endTime'>,
  timezone: string,
): { startsAt: string; endsAt: string | null; timed: boolean } | null {
  if (!draft.startDate) return null;
  const at = (date: ISODate, time: string | null) => {
    const [year, month, day] = date.split('-').map(Number);
    const [hour, minute] = (time ?? '00:00').split(':').map(Number);
    return zonedWallTimeToUtc({ year, month, day, hour, minute }, timezone);
  };
  const startsAt = at(draft.startDate, draft.startTime);
  const endsAt = draft.endDate && draft.endDate >= draft.startDate ? at(draft.endDate, draft.endTime) : null;
  return { startsAt, endsAt: endsAt && endsAt > startsAt ? endsAt : null, timed: draft.startTime !== null };
}
