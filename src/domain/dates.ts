/**
 * Dates et fuseaux horaires.
 *
 * Deux familles de fonctions :
 * 1. Les JOURS de calendrier (`ISODate`, ex. `2027-05-12`) : dates du voyage,
 *    compte à rebours… Aucun fuseau n'intervient, on compte des jours entiers.
 * 2. Les INSTANTS (`ISODateTime`, toujours en UTC) affichés dans un fuseau
 *    précis : un vol part à 08:30 « heure de Paris », quel que soit l'endroit
 *    où se trouve le téléphone.
 *
 * Les noms de mois et de jours sont écrits ici en français plutôt que demandés
 * au téléphone : le résultat est identique sur iPhone, Android et dans les
 * tests. `Intl` ne sert qu'à connaître le décalage horaire d'un fuseau.
 */
import type { ISODate, ISODateTime, TimeZone } from './types';

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

const MONTHS_LONG = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];
const MONTHS_SHORT = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];
/** Index 0 = dimanche, comme `Date.getDay()`. */
const WEEKDAYS_LONG = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const WEEKDAYS_SHORT = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** « 1er » pour le premier du mois, comme on l'écrit en français. */
function dayOfMonthLabel(day: number): string {
  return day === 1 ? '1er' : String(day);
}

// ---------------------------------------------------------------------------
// Jours de calendrier
// ---------------------------------------------------------------------------

interface DayParts {
  year: number;
  /** 1 à 12 */
  month: number;
  day: number;
}

/** Découpe `2027-05-12` en nombres. `null` si le texte n'est pas un vrai jour. */
function splitISODate(iso: ISODate): DayParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof iso === 'string' ? iso : '');
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  // On refuse le 30 février : la date reconstruite doit retomber sur le même jour.
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day };
}

/** Numéro du jour depuis 1970 : pratique pour soustraire deux dates sans souci d'heure d'été. */
function toDayNumber(iso: ISODate): number {
  const parts = splitISODate(iso);
  if (!parts) return NaN;
  return Math.round(Date.UTC(parts.year, parts.month - 1, parts.day) / MS_PER_DAY);
}

function buildISODate(year: number, month: number, day: number): ISODate {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

function fromDayNumber(dayNumber: number): ISODate {
  const date = new Date(dayNumber * MS_PER_DAY);
  return buildISODate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

/** Jour de la semaine d'un jour de calendrier (0 = dimanche … 6 = samedi). */
function weekdayOf(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/** Indique si le texte est un jour de calendrier valide (`YYYY-MM-DD`, jour existant). */
export function isValidISODate(iso: string): boolean {
  return splitISODate(iso) !== null;
}

/** Jour de calendrier d'une date JS, lu dans le fuseau du téléphone. */
export function toISODate(date: Date): ISODate {
  return buildISODate(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/**
 * Jour d'aujourd'hui. Sans paramètre : horloge et fuseau du téléphone.
 * `now` et `tz` servent aux tests ou à connaître « aujourd'hui à destination ».
 */
export function todayISO(now: Date = new Date(), tz?: TimeZone): ISODate {
  if (!tz) return toISODate(now);
  return zonedDayOf(now.toISOString(), tz);
}

/** Transforme `2027-05-12` en date JS à minuit, heure du téléphone. Date invalide si le texte est incorrect. */
export function parseISODate(iso: ISODate): Date {
  const parts = splitISODate(iso);
  if (!parts) return new Date(NaN);
  return new Date(parts.year, parts.month - 1, parts.day);
}

/** Ajoute (ou retire, si négatif) des jours à un jour de calendrier. */
export function addDays(iso: ISODate, days: number): ISODate {
  const dayNumber = toDayNumber(iso);
  if (Number.isNaN(dayNumber)) return iso;
  return fromDayNumber(dayNumber + Math.trunc(days));
}

/** Nombre de jours entre deux jours de calendrier (`to - from`, négatif si `to` est avant). */
export function diffDays(from: ISODate, to: ISODate): number {
  const diff = toDayNumber(to) - toDayNumber(from);
  return Number.isNaN(diff) ? 0 : diff;
}

/**
 * Période en français, la plus courte possible :
 * « 12–15 mai 2027 », « 28 avr. – 3 mai 2027 », « 30 déc. 2027 – 2 janv. 2028 »,
 * et « 12 mai 2027 » quand le début et la fin tombent le même jour.
 */
export function formatDateRange(start: ISODate, end: ISODate): string {
  let from = splitISODate(start);
  let to = splitISODate(end);
  if (!from && !to) return '';
  // Une seule date valide : on l'affiche seule plutôt que rien.
  from = from ?? to;
  to = to ?? from;
  if (!from || !to) return '';
  // Dates inversées par erreur : on les remet dans l'ordre.
  if (buildISODate(to.year, to.month, to.day) < buildISODate(from.year, from.month, from.day)) {
    [from, to] = [to, from];
  }
  const fromDay = dayOfMonthLabel(from.day);
  const toDay = dayOfMonthLabel(to.day);
  const fromMonth = MONTHS_SHORT[from.month - 1];
  const toMonth = MONTHS_SHORT[to.month - 1];

  if (from.year !== to.year) {
    return `${fromDay} ${fromMonth} ${from.year} – ${toDay} ${toMonth} ${to.year}`;
  }
  if (from.month !== to.month) {
    return `${fromDay} ${fromMonth} – ${toDay} ${toMonth} ${to.year}`;
  }
  if (from.day !== to.day) {
    return `${fromDay}–${toDay} ${toMonth} ${to.year}`;
  }
  return `${toDay} ${toMonth} ${to.year}`;
}

/** Jour en toutes lettres, sans l'année : « mercredi 12 mai », « samedi 1er mai ». */
export function formatDayLong(iso: ISODate): string {
  const parts = splitISODate(iso);
  if (!parts) return '';
  const weekday = WEEKDAYS_LONG[weekdayOf(parts.year, parts.month, parts.day)];
  return `${weekday} ${dayOfMonthLabel(parts.day)} ${MONTHS_LONG[parts.month - 1]}`;
}

/** Jour abrégé : « mer. 12 mai ». */
export function formatDayShort(iso: ISODate): string {
  const parts = splitISODate(iso);
  if (!parts) return '';
  const weekday = WEEKDAYS_SHORT[weekdayOf(parts.year, parts.month, parts.day)];
  return `${weekday} ${dayOfMonthLabel(parts.day)} ${MONTHS_SHORT[parts.month - 1]}`;
}

/** Mois et année d'une date : « 2027-01-10 » → « janvier 2027 ». */
export function formatMonthYear(iso: ISODate): string {
  const parts = splitISODate(iso);
  if (!parts) return '';
  return `${MONTHS_LONG[parts.month - 1]} ${parts.year}`;
}

/** Nom d'un mois (1 à 12) : 9 → « septembre » ; '' hors de 1 à 12. */
export function monthName(month: number): string {
  return MONTHS_LONG[month - 1] ?? '';
}

/** Mois abrégé d'une date : « 2026-12-04 » → « déc. ». */
export function formatMonthShort(iso: ISODate): string {
  const parts = splitISODate(iso);
  if (!parts) return '';
  return MONTHS_SHORT[parts.month - 1];
}

/**
 * Jour « relatif » pour les séparateurs (chat, planning) : « Aujourd’hui »,
 * « Hier », « Demain », sinon « mercredi 12 mai » (avec l'année si ce n'est
 * pas celle en cours).
 */
export function formatRelativeDay(iso: ISODate, today: ISODate = todayISO()): string {
  const parts = splitISODate(iso);
  if (!parts) return '';
  const todayParts = splitISODate(today);
  if (todayParts) {
    const diff = diffDays(today, iso);
    if (diff === 0) return 'Aujourd’hui';
    if (diff === -1) return 'Hier';
    if (diff === 1) return 'Demain';
    if (todayParts.year === parts.year) return formatDayLong(iso);
  }
  return `${formatDayLong(iso)} ${parts.year}`;
}

/** Durée du voyage en jours, premier et dernier jour compris (12 → 15 mai = 4 jours). */
export function tripDurationDays(start: ISODate, end: ISODate): number {
  const from = toDayNumber(start);
  const to = toDayNumber(end);
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.max(1, to - from + 1);
}

/** Nombre de jours avant le départ (0 = aujourd'hui, négatif = déjà parti). */
export function daysUntil(start: ISODate, today: ISODate = todayISO()): number {
  return diffDays(today, start);
}

/** Sans retour prévu, le voyage est rangé avec les anciens après ce nombre de jours. */
export const ONE_WAY_LAST_DAY = 30;

export type TripStatus = 'upcoming' | 'ongoing' | 'past';

type TripDays = { startDate: ISODate; endDate: ISODate; oneWay?: boolean };

/** Dernier jour où le voyage est en cours ; dès le lendemain, il est rangé avec les anciens. */
export function lastTripDay(trip: TripDays): ISODate {
  if (trip.oneWay) return addDays(trip.startDate, ONE_WAY_LAST_DAY);
  // Si la fin est avant le début (saisie incohérente), le voyage dure au moins son premier jour.
  return trip.endDate < trip.startDate ? trip.startDate : trip.endDate;
}

/** Où en est le voyage : à venir, en cours (premier et dernier jour compris) ou terminé. */
export function tripStatus(trip: TripDays, today: ISODate = todayISO()): TripStatus {
  if (today < trip.startDate) return 'upcoming';
  if (today > lastTripDay(trip)) return 'past';
  return 'ongoing';
}

/**
 * Petit texte de compte à rebours pour les cartes de voyage :
 * « Dans 12 jours », « Demain », « Aujourd’hui » (jour du départ),
 * « En cours · jour 2/4 », « Terminé ».
 */
export function countdownLabel(
  trip: { startDate: ISODate; endDate: ISODate; oneWay?: boolean },
  today: ISODate = todayISO(),
): string {
  const status = tripStatus(trip, today);
  if (status === 'past') return 'Terminé';
  if (status === 'upcoming') {
    const days = daysUntil(trip.startDate, today);
    return days <= 1 ? 'Demain' : `Dans ${days} jours`;
  }
  const dayIndex = diffDays(trip.startDate, today) + 1;
  if (dayIndex <= 1) return 'Aujourd’hui';
  if (trip.oneWay) return `En cours · jour ${dayIndex}`;
  return `En cours · jour ${dayIndex}/${tripDurationDays(trip.startDate, trip.endDate)}`;
}

// ---------------------------------------------------------------------------
// Fuseaux horaires
// ---------------------------------------------------------------------------

/** Heure « au mur » : ce qu'affiche une horloge locale, sans notion de fuseau. */
export interface WallTime {
  year: number;
  /** 1 à 12 */
  month: number;
  day: number;
  /** 0 à 23 */
  hour: number;
  minute: number;
}

/** Heure au mur + jour de la semaine (0 = dimanche … 6 = samedi, comme `Date.getDay()`). */
export interface ZonedParts extends WallTime {
  weekday: number;
}

interface ClockParts extends WallTime {
  second: number;
}

/**
 * Un « formateur » par fuseau, gardé en mémoire car sa création est lente.
 * `null` = fuseau inconnu ou `Intl` indisponible : on se rabat sur le fuseau du téléphone.
 */
const formatterCache = new Map<string, Intl.DateTimeFormat | null>();

function getFormatter(tz: TimeZone): Intl.DateTimeFormat | null {
  const cached = formatterCache.get(tz);
  if (cached !== undefined) return cached;
  let formatter: Intl.DateTimeFormat | null = null;
  try {
    if (typeof tz === 'string' && tz.length > 0) {
      formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        // `h23` : minuit s'écrit 00 et non 24 (on corrige quand même plus bas, par prudence).
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
      });
    }
  } catch {
    formatter = null;
  }
  formatterCache.set(tz, formatter);
  return formatter;
}

/** Heure au mur dans le fuseau du téléphone (solution de repli, sans `Intl`). */
function deviceClockParts(ms: number): ClockParts {
  const date = new Date(ms);
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
    second: date.getSeconds(),
  };
}

/** Heure au mur d'un instant dans un fuseau. */
function clockPartsAt(ms: number, tz: TimeZone): ClockParts {
  const formatter = getFormatter(tz);
  if (formatter && Number.isFinite(ms)) {
    try {
      const found: Record<string, number> = {};
      for (const part of formatter.formatToParts(new Date(ms))) {
        if (part.type !== 'literal') {
          // On ne garde que les chiffres : certains téléphones ajoutent des caractères invisibles.
          found[part.type] = parseInt(part.value.replace(/[^\d]/g, ''), 10);
        }
      }
      const parts: ClockParts = {
        year: found.year,
        month: found.month,
        day: found.day,
        hour: found.hour % 24,
        minute: found.minute,
        second: found.second,
      };
      const complete = [parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second].every(
        (value) => Number.isFinite(value),
      );
      if (complete) return parts;
    } catch {
      // On passe au repli ci-dessous.
    }
  }
  return deviceClockParts(ms);
}

/** Décalage (en minutes) entre un fuseau et UTC à un instant donné. Positif à l'est de Greenwich. */
function offsetAt(ms: number, tz: TimeZone): number {
  if (!Number.isFinite(ms)) return 0;
  const parts = clockPartsAt(ms, tz);
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  const wholeSeconds = Math.floor(ms / 1000) * 1000;
  return Math.round((asUtc - wholeSeconds) / MS_PER_MINUTE);
}

/** Fuseau du téléphone (ex. `Europe/Paris`). `UTC` si le téléphone ne sait pas répondre. */
export function deviceTimeZone(): TimeZone {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (typeof tz === 'string' && tz.length > 0) return tz;
  } catch {
    // `Intl` indisponible : on renvoie la valeur par défaut.
  }
  return 'UTC';
}

/** Indique si le téléphone connaît ce fuseau IANA (ex. `Europe/Paris`). */
export function isValidTimeZone(tz: string): boolean {
  if (typeof tz !== 'string' || tz.trim().length === 0) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Heure au mur d'un instant UTC dans un fuseau (ex. 06:30 UTC → 08:30 à Paris en été). */
export function utcToZonedParts(iso: ISODateTime, tz: TimeZone): ZonedParts {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) {
    return { year: NaN, month: NaN, day: NaN, hour: NaN, minute: NaN, weekday: NaN };
  }
  const parts = clockPartsAt(ms, tz);
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour,
    minute: parts.minute,
    weekday: weekdayOf(parts.year, parts.month, parts.day),
  };
}

/**
 * Instant UTC correspondant à une heure au mur dans un fuseau.
 *
 * Deux cas particuliers, les jours de changement d'heure :
 * - heure qui n'existe pas (02:30 le jour du passage à l'heure d'été) : on
 *   renvoie le premier instant après le « trou » (03:00) ;
 * - heure qui existe deux fois (02:30 le jour du retour à l'heure d'hiver) :
 *   on renvoie la première des deux.
 */
export function zonedWallTimeToUtc(parts: WallTime, tz: TimeZone): ISODateTime {
  // L'heure au mur lue « comme si » elle était en UTC ; il reste à retirer le décalage du fuseau.
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
  if (Number.isNaN(wall)) return '';

  // Décalages un jour avant et un jour après : ils encadrent un éventuel changement d'heure.
  const offsetBefore = offsetAt(wall - MS_PER_DAY, tz);
  const offsetAfter = offsetAt(wall + MS_PER_DAY, tz);
  const candidateBefore = wall - offsetBefore * MS_PER_MINUTE;
  if (offsetBefore === offsetAfter) return new Date(candidateBefore).toISOString();

  // Un candidat est bon si, à cet instant, le fuseau a bien le décalage qu'on a supposé.
  const candidateAfter = wall - offsetAfter * MS_PER_MINUTE;
  const beforeIsValid = offsetAt(candidateBefore, tz) === offsetBefore;
  const afterIsValid = offsetAt(candidateAfter, tz) === offsetAfter;

  if (beforeIsValid && afterIsValid) {
    return new Date(Math.min(candidateBefore, candidateAfter)).toISOString();
  }
  if (beforeIsValid) return new Date(candidateBefore).toISOString();
  if (afterIsValid) return new Date(candidateAfter).toISOString();

  // Aucun candidat : l'heure tombe dans le « trou » du passage à l'heure d'été.
  // On cherche, minute par minute (par moitiés successives), l'instant exact du changement.
  let low = Math.min(candidateBefore, candidateAfter);
  let high = Math.max(candidateBefore, candidateAfter);
  const offsetLow = offsetAt(low, tz);
  while (high - low > MS_PER_MINUTE) {
    const middle = low + Math.floor((high - low) / (2 * MS_PER_MINUTE)) * MS_PER_MINUTE;
    if (offsetAt(middle, tz) === offsetLow) low = middle;
    else high = middle;
  }
  return new Date(high).toISOString();
}

/** Décalage du fuseau par rapport à UTC à cet instant, en minutes (Paris en été : 120). */
export function tzOffsetMinutes(iso: ISODateTime, tz: TimeZone): number {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return 0;
  return offsetAt(ms, tz);
}

/** Décalage lisible : « UTC+2 », « UTC−5 », « UTC+5:30 », « UTC+0 ». */
export function formatTzOffset(iso: ISODateTime, tz: TimeZone): string {
  const offset = tzOffsetMinutes(iso, tz);
  const sign = offset < 0 ? '−' : '+';
  const absolute = Math.abs(offset);
  const hours = Math.floor(absolute / 60);
  const minutes = absolute % 60;
  return minutes === 0 ? `UTC${sign}${hours}` : `UTC${sign}${hours}:${pad2(minutes)}`;
}

/** Heure locale dans un fuseau : « 08:30 ». Chaîne vide si l'instant est invalide. */
export function formatTime(iso: ISODateTime, tz: TimeZone): string {
  const parts = utcToZonedParts(iso, tz);
  if (Number.isNaN(parts.hour)) return '';
  return `${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

/** Jour et heure locale dans un fuseau : « mer. 12 mai · 08:30 ». Chaîne vide si l'instant est invalide. */
export function formatDateTime(iso: ISODateTime, tz: TimeZone): string {
  const parts = utcToZonedParts(iso, tz);
  if (Number.isNaN(parts.hour)) return '';
  const day = `${WEEKDAYS_SHORT[parts.weekday]} ${dayOfMonthLabel(parts.day)} ${MONTHS_SHORT[parts.month - 1]}`;
  return `${day} · ${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

/** Jour de calendrier d'un instant, vu depuis un fuseau. Chaîne vide si l'instant est invalide. */
export function zonedDayOf(iso: ISODateTime, tz: TimeZone): ISODate {
  const parts = utcToZonedParts(iso, tz);
  if (Number.isNaN(parts.year)) return '';
  return buildISODate(parts.year, parts.month, parts.day);
}

/**
 * Lit l'heure affichée par un sélecteur de date. Le sélecteur renvoie une date
 * JS dans le fuseau du téléphone ; on n'en garde que « ce qui est écrit »
 * (12 mai, 08:30) pour l'interpréter ensuite dans le fuseau de l'événement.
 */
export function dateToZonedParts(date: Date): WallTime {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
  };
}

/** Opération inverse : fabrique la date JS qui AFFICHE cette heure au mur dans un sélecteur de date. */
export function zonedPartsToDate(parts: WallTime): Date {
  return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, 0, 0);
}

/** Raccourci : date choisie dans un sélecteur → instant UTC, l'heure étant celle du fuseau de l'événement. */
export function pickerDateToUtc(date: Date, tz: TimeZone): ISODateTime {
  return zonedWallTimeToUtc(dateToZonedParts(date), tz);
}

/**
 * Comme `pickerDateToUtc`, mais rend l'instant DÉJÀ ENREGISTRÉ tant que le sélecteur affiche encore exactement
 * cette valeur dans le même fuseau. Sans cela, rouvrir puis enregistrer un événement pourrait décaler son heure
 * (heure « inexistante » sur le téléphone le jour du passage à l'heure d'été, secondes perdues).
 */
export function pickerDateToUtcKeeping(
  date: Date,
  tz: TimeZone,
  stored: { iso: ISODateTime | null | undefined; tz: TimeZone | null | undefined },
): ISODateTime {
  if (stored.iso && stored.tz === tz && utcToPickerDate(stored.iso, tz).getTime() === date.getTime()) return stored.iso;
  return pickerDateToUtc(date, tz);
}

/** Raccourci : instant UTC → date à donner au sélecteur pour qu'il affiche l'heure du fuseau de l'événement. */
export function utcToPickerDate(iso: ISODateTime, tz: TimeZone): Date {
  return zonedPartsToDate(utcToZonedParts(iso, tz));
}

/**
 * Fuseaux proposés dans les formulaires, d'ouest en est (destinations
 * fréquentes au départ de la France). `id` est le nom IANA enregistré en base.
 */
export const COMMON_TIMEZONES: { id: TimeZone; label: string }[] = [
  { id: 'Pacific/Honolulu', label: 'Honolulu (Hawaï)' },
  { id: 'Pacific/Tahiti', label: 'Papeete (Polynésie française)' },
  { id: 'America/Anchorage', label: 'Anchorage (Alaska)' },
  { id: 'America/Los_Angeles', label: 'Los Angeles (États-Unis)' },
  { id: 'America/Vancouver', label: 'Vancouver (Canada)' },
  { id: 'America/Denver', label: 'Denver (États-Unis)' },
  { id: 'America/Mexico_City', label: 'Mexico (Mexique)' },
  { id: 'America/Chicago', label: 'Chicago (États-Unis)' },
  { id: 'America/Cancun', label: 'Cancún (Mexique)' },
  { id: 'America/Bogota', label: 'Bogota (Colombie)' },
  { id: 'America/Lima', label: 'Lima (Pérou)' },
  { id: 'America/New_York', label: 'New York (États-Unis)' },
  { id: 'America/Toronto', label: 'Montréal, Toronto (Canada)' },
  { id: 'America/Santo_Domingo', label: 'Punta Cana (Rép. dominicaine)' },
  { id: 'America/Martinique', label: 'Martinique, Guadeloupe (Antilles)' },
  { id: 'America/Santiago', label: 'Santiago (Chili)' },
  { id: 'America/Sao_Paulo', label: 'Rio, São Paulo (Brésil)' },
  { id: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires (Argentine)' },
  { id: 'Atlantic/Reykjavik', label: 'Reykjavik (Islande)' },
  { id: 'Atlantic/Canary', label: 'Canaries (Espagne)' },
  { id: 'Europe/Lisbon', label: 'Lisbonne (Portugal)' },
  { id: 'Europe/Dublin', label: 'Dublin (Irlande)' },
  { id: 'Europe/London', label: 'Londres (Royaume-Uni)' },
  { id: 'Africa/Casablanca', label: 'Marrakech (Maroc)' },
  { id: 'Europe/Madrid', label: 'Madrid, Barcelone (Espagne)' },
  { id: 'Europe/Paris', label: 'Paris (France)' },
  { id: 'Europe/Brussels', label: 'Bruxelles (Belgique)' },
  { id: 'Europe/Amsterdam', label: 'Amsterdam (Pays-Bas)' },
  { id: 'Europe/Zurich', label: 'Genève, Zurich (Suisse)' },
  { id: 'Europe/Berlin', label: 'Berlin (Allemagne)' },
  { id: 'Europe/Rome', label: 'Rome (Italie)' },
  { id: 'Africa/Tunis', label: 'Tunis (Tunisie)' },
  { id: 'Europe/Prague', label: 'Prague (Tchéquie)' },
  { id: 'Europe/Zagreb', label: 'Dubrovnik, Split (Croatie)' },
  { id: 'Europe/Athens', label: 'Athènes (Grèce)' },
  { id: 'Africa/Cairo', label: 'Le Caire (Égypte)' },
  { id: 'Africa/Johannesburg', label: 'Le Cap (Afrique du Sud)' },
  { id: 'Europe/Istanbul', label: 'Istanbul (Turquie)' },
  { id: 'Asia/Dubai', label: 'Dubaï (Émirats arabes unis)' },
  { id: 'Indian/Reunion', label: 'La Réunion (France)' },
  { id: 'Indian/Mauritius', label: 'Île Maurice' },
  { id: 'Indian/Maldives', label: 'Malé (Maldives)' },
  { id: 'Asia/Kolkata', label: 'Delhi, Mumbai (Inde)' },
  { id: 'Asia/Bangkok', label: 'Bangkok (Thaïlande)' },
  { id: 'Asia/Ho_Chi_Minh', label: 'Hô Chi Minh-Ville (Viêt Nam)' },
  { id: 'Asia/Makassar', label: 'Bali (Indonésie)' },
  { id: 'Asia/Singapore', label: 'Singapour' },
  { id: 'Asia/Shanghai', label: 'Pékin, Shanghai (Chine)' },
  { id: 'Asia/Seoul', label: 'Séoul (Corée du Sud)' },
  { id: 'Asia/Tokyo', label: 'Tokyo (Japon)' },
  { id: 'Australia/Sydney', label: 'Sydney (Australie)' },
  { id: 'Pacific/Noumea', label: 'Nouméa (Nouvelle-Calédonie)' },
  { id: 'Pacific/Auckland', label: 'Auckland (Nouvelle-Zélande)' },
];

/**
 * Nom lisible d'un fuseau : le libellé de `COMMON_TIMEZONES` s'il y figure,
 * sinon la ville tirée du nom technique (`America/Costa_Rica` → « Costa Rica »).
 */
export function timeZoneLabel(tz: TimeZone): string {
  const known = COMMON_TIMEZONES.find((zone) => zone.id === tz);
  if (known) return known.label;
  if (typeof tz !== 'string' || tz.length === 0) return '';
  const city = tz.split('/').pop() ?? tz;
  return city.replace(/_/g, ' ');
}

/**
 * Range des éléments par jour, chaque élément étant placé au jour qu'il fait
 * DANS SON PROPRE fuseau (un vol qui décolle à 23:30 de New York reste classé
 * au jour du départ). Jours et éléments sont triés du plus ancien au plus
 * récent. Les éléments dont la date est illisible sont ignorés.
 */
export function groupByDay<T>(
  items: readonly T[],
  getIso: (item: T) => ISODateTime,
  getTz: (item: T) => TimeZone,
): { day: ISODate; items: T[] }[] {
  const byDay = new Map<ISODate, { item: T; ms: number; index: number }[]>();
  items.forEach((item, index) => {
    const iso = getIso(item);
    const ms = Date.parse(iso);
    if (Number.isNaN(ms)) return;
    const day = zonedDayOf(iso, getTz(item));
    if (!day) return;
    const bucket = byDay.get(day);
    if (bucket) bucket.push({ item, ms, index });
    else byDay.set(day, [{ item, ms, index }]);
  });
  return Array.from(byDay.entries())
    .sort(([dayA], [dayB]) => (dayA < dayB ? -1 : dayA > dayB ? 1 : 0))
    .map(([day, bucket]) => ({
      day,
      // À heure égale, on garde l'ordre d'origine.
      items: bucket.sort((a, b) => a.ms - b.ms || a.index - b.index).map((entry) => entry.item),
    }));
}
