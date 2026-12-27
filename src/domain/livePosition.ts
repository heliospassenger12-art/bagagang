/**
 * Partager sa position : les règles (fichier PUR, testé).
 *
 * Rien n'est partagé par défaut. La personne choisit avec qui et combien de temps ; le partage s'arrête tout seul.
 * Une position est celle que le téléphone a donnée, avec son âge : jamais devinée, jamais prolongée.
 */
import { addDays, isValidISODate, todayISO, zonedWallTimeToUtc } from './dates';
import { haversineMeters, toGeoPoint, type GeoPoint } from './itinerary';
import type { ISODate, TimeZone, Trip } from './types';

type TripDates = Pick<Trip, 'startDate' | 'endDate' | 'oneWay'>;

export interface Fix extends GeoPoint {
  /** Précision annoncée par le téléphone, en mètres. */
  accuracy: number | null;
  /** Quand le téléphone l'a donnée (ms). */
  at: number;
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Mêmes bornes que la base (`share_position`). */
export const SHORTEST_MS = 5 * MINUTE;
export const LONGEST_MS = 31 * DAY;

/** Au mètre près (cinq décimales) : le reste ne serait que du bruit. */
const fine = (value: number) => Math.round(value * 1e5) / 1e5 + 0;

/** `now` : l'âge au départ se mesure sur le téléphone qui envoie, avec sa seule horloge. */
export function writeFix({ latitude, longitude, accuracy, at }: Fix, now: number): string {
  return JSON.stringify([fine(latitude), fine(longitude), accuracy === null ? null : Math.round(accuracy), Math.round(at), Math.max(0, Math.round(now - at))]);
}

/** Une position reçue : `late`, son âge quand elle est partie (ms). */
export interface ReceivedFix extends Fix {
  late: number;
}

/** Ce que contenait une enveloppe ; tout ce qui n'est pas une position est refusé. */
export function readFix(text: string | null): ReceivedFix | null {
  if (!text || text.length > 200) return null;
  try {
    const value: unknown = JSON.parse(text);
    if (!Array.isArray(value) || value.length !== 5) return null;
    const [latitude, longitude, accuracy, at, late] = value as unknown[];
    const point = toGeoPoint(latitude, longitude);
    if (!point || typeof at !== 'number' || !Number.isFinite(at) || at <= 0) return null;
    if (typeof late !== 'number' || !Number.isFinite(late) || late < 0) return null;
    return { ...point, accuracy: typeof accuracy === 'number' && accuracy >= 0 && accuracy < 100_000 ? accuracy : null, at, late };
  } catch {
    return null;
  }
}

/**
 * Âge d'une position. Le serveur dit depuis quand il l'a reçue (les horloges des téléphones ne comptent pas), l'envoi dit
 * quel âge elle avait en partant ; si elle se dit nettement plus vieille encore, on la croit : on ne montre jamais une vieille position comme neuve.
 */
const CLOCKS_MS = 5 * MINUTE;
export function fixAge(fix: Pick<ReceivedFix, 'at' | 'late'>, serverSeconds: number, now: number): number {
  const known = Math.max(0, serverSeconds) * 1000 + fix.late;
  const told = now - fix.at;
  return told > known + CLOCKS_MS ? told : known;
}

// --- Combien de temps --------------------------------------------------------------------------

export type ShareLength = 'hour' | 'day' | 'trip';

/** Quatre heures du matin : une soirée finit après minuit. */
const NIGHT_END = 4;

function atHour(date: ISODate, hour: number, tz: TimeZone): number {
  const [year, month, day] = date.split('-').map(Number);
  return Date.parse(zonedWallTimeToUtc({ year, month, day, hour, minute: 0 }, tz));
}

function dayEnd(now: number, tz: TimeZone): number {
  const today = todayISO(new Date(now), tz);
  const end = atHour(today, NIGHT_END, tz);
  return end > now ? end : atHour(addDays(today, 1), NIGHT_END, tz);
}

/** Heure de fin d'un partage ; `null` si ce choix n'a pas de sens aujourd'hui. */
export function shareEnd(length: ShareLength, now: number, trip: TripDates, tz: TimeZone): number | null {
  if (length === 'hour') return now + HOUR;
  if (length === 'day') return Math.max(dayEnd(now, tz), now + HOUR);
  // Sans retour prévu, « tout le voyage » n'aurait pas de fin claire : on ne le propose pas.
  if (trip.oneWay) return null;
  if (!isValidISODate(trip.startDate) || !isValidISODate(trip.endDate)) return null;
  const today = todayISO(new Date(now), tz);
  if (today < addDays(trip.startDate, -1) || today >= trip.endDate) return null;
  const end = atHour(addDays(trip.endDate, 1), NIGHT_END, tz);
  return Math.min(end, now + LONGEST_MS);
}

/** Les choix du moment : « Tout le voyage » n'apparaît que la veille du départ et pendant le séjour. */
export function shareLengths(now: number, trip: TripDates, tz: TimeZone): ShareLength[] {
  return (['hour', 'day', 'trip'] as const).filter((length) => shareEnd(length, now, trip, tz) !== null);
}

// --- Quand envoyer -------------------------------------------------------------------------------

/** Jamais plus souvent, même en voiture. */
const EVERY_MS = 15_000;
/** Immobile, on redit quand même que l'on est là. */
const STILL_MS = MINUTE;
const MOVED_METERS = 15;

/** Faut-il envoyer cette position ? Un tremblement du GPS n'est pas un déplacement. */
export function worthSending(fix: Fix, last: { fix: Fix; sentAt: number } | null, now: number): boolean {
  if (!last) return true;
  // Le téléphone rend parfois une position d'avant la dernière.
  if (fix.at < last.fix.at) return false;
  const waited = now - last.sentAt;
  if (waited < EVERY_MS) return false;
  if (waited >= STILL_MS) return true;
  return haversineMeters(fix, last.fix) > Math.max(MOVED_METERS, fix.accuracy ?? 0);
}

// --- Les partages gardés sur l'appareil ------------------------------------------------------------

export type Shares = Record<string, Record<string, string>>;

/** Les partages pas encore finis, avec des personnes toujours dans le voyage. */
export function openShares(shares: Shares, membersOf: (tripId: string) => readonly string[], now: number): Shares {
  const open: Shares = {};
  for (const [tripId, viewers] of Object.entries(shares)) {
    const members = membersOf(tripId);
    const left = Object.entries(viewers).filter(([id, end]) => Date.parse(end) > now && members.includes(id));
    if (left.length > 0) open[tripId] = Object.fromEntries(left);
  }
  return open;
}
