/**
 * « Qui est en route ? » : le trajet que quelqu'un choisit de montrer au gang, un billet à la fois.
 *
 * On montre le VÉHICULE, jamais la personne : sa place est calculée d'après les horaires. Ce que les autres reçoivent
 * tient dans `Journey` : le genre de véhicule, deux noms de villes, les heures, et le numéro du vol ou du train si la
 * personne le laisse. Jamais le billet, la référence, la place, les notes, une adresse ni la position du téléphone.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { formatDateTime, isValidTimeZone } from './dates';
import type { ISODateTime, PlanEventType, TimeZone } from './types';

export const JOURNEY_VEHICLES = ['plane', 'train', 'coach', 'car', 'boat'] as const;
export type JourneyVehicle = (typeof JOURNEY_VEHICLES)[number];

/** Une ville, un aéroport, une gare ou un port ; point arrondi à 1 km. */
export interface JourneyPlace {
  name: string;
  latitude: number;
  longitude: number;
  timezone: TimeZone;
}

export interface JourneyDelay {
  /** Minutes de retard au départ, puis à l'arrivée. */
  departure: number;
  arrival: number;
  /** Quand la personne l'a dit, et la part du trajet déjà faite à ce moment-là (0 : pas encore partie). */
  at: ISODateTime;
  done: number;
}

export interface Journey {
  vehicle: JourneyVehicle;
  from: JourneyPlace;
  to: JourneyPlace;
  /** Heures du billet. Le retard est à part. */
  departsAt: ISODateTime;
  arrivesAt: ISODateTime;
  /** L'heure d'arrivée est une estimation de l'app (« ≈ »). */
  estimated?: boolean;
  /** « AF7690 », « 2471 » : seulement si la personne le laisse. */
  number?: string;
  delay?: JourneyDelay;
  /** « À bon port » : touché par la personne elle-même. */
  arrivedAt?: ISODateTime;
}

/** Les heures de l'événement (ou du billet) au moment où le trajet a été montré : si elles changent, il les suit. */
export interface JourneySource {
  startsAt: ISODateTime;
  endsAt: ISODateTime | null;
}

export const VEHICLE_OF_EVENT: Partial<Record<PlanEventType, JourneyVehicle>> = {
  flight: 'plane',
  train: 'train',
  bus: 'coach',
  car: 'car',
  boat: 'boat',
};

const VEHICLE_EMOJI: Record<JourneyVehicle, string> = { plane: '✈️', train: '🚆', coach: '🚌', car: '🚗', boat: '⛴️' };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
export const MAX_PLACE_NAME = 48;
const MAX_NUMBER = 10;
/** Un trajet plus long (croisière, tour du monde) n'est pas un trajet. */
const MAX_LENGTH = 72 * HOUR;
const MAX_DELAY = 48 * 60;

// ---------------------------------------------------------------------------
// Ce qui arrive d'un autre téléphone
// ---------------------------------------------------------------------------

type Row = Record<string, unknown>;
const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value);
const inside = (value: unknown, least: number, most: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= least && value <= most;

const near = (degrees: number) => {
  const rounded = Math.round(degrees * 100) / 100;
  return rounded === 0 ? 0 : rounded;
};

/** Un nom de lieu tient sur une ligne ; ni caractère invisible, ni texte à l'envers. */
export function placeName(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_PLACE_NAME).trim();
}

/** « af 7690 » → « AF7690 ». Vide si ce n'est pas un numéro de vol ou de train. */
export function journeyNumber(value: unknown): string {
  if (typeof value !== 'string') return '';
  const text = value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return text.length <= MAX_NUMBER && /\d/.test(text) ? text : '';
}

function readPlace(value: unknown): JourneyPlace | null {
  if (!isRow(value)) return null;
  const name = placeName(value.name);
  if (!name || !inside(value.latitude, -85, 85) || !inside(value.longitude, -180, 180)) return null;
  if (typeof value.timezone !== 'string' || value.timezone.length > 60 || !isValidTimeZone(value.timezone)) return null;
  return { name, latitude: near(value.latitude), longitude: near(value.longitude), timezone: value.timezone };
}

function readInstant(value: unknown): ISODateTime | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

function readDelay(value: unknown): JourneyDelay | null {
  if (!isRow(value)) return null;
  const at = readInstant(value.at);
  if (!at || !inside(value.departure, 0, MAX_DELAY) || !inside(value.arrival, 0, MAX_DELAY) || !inside(value.done, 0, 1)) return null;
  return { departure: Math.round(value.departure), arrival: Math.round(value.arrival), at, done: value.done };
}

/** Remet en forme un trajet, venu de l'écran ou d'un autre téléphone. `null` : il ne tient pas debout, on ne montre rien. */
export function readJourney(value: unknown): Journey | null {
  if (!isRow(value) || !JOURNEY_VEHICLES.includes(value.vehicle as JourneyVehicle)) return null;
  const [from, to] = [readPlace(value.from), readPlace(value.to)];
  const [departsAt, arrivesAt] = [readInstant(value.departsAt), readInstant(value.arrivesAt)];
  if (!from || !to || !departsAt || !arrivesAt || kmBetween(from, to) < 1) return null;
  const length = Date.parse(arrivesAt) - Date.parse(departsAt);
  if (length < 5 * MINUTE || length > MAX_LENGTH) return null;
  const journey: Journey = { vehicle: value.vehicle as JourneyVehicle, from, to, departsAt, arrivesAt };
  const number = journeyNumber(value.number);
  const delay = readDelay(value.delay);
  const arrivedAt = readInstant(value.arrivedAt);
  if (value.estimated === true) journey.estimated = true;
  if (number) journey.number = number;
  if (delay) journey.delay = delay;
  // « À bon port » se dit avant que le trajet s'efface : dit plus tard, il le ferait revenir sur la carte.
  if (arrivedAt && Date.parse(arrivedAt) < journeyTimes(journey).end + FADE_MS) journey.arrivedAt = arrivedAt;
  return journey;
}

export function readSource(value: unknown): JourneySource | null {
  if (!isRow(value)) return null;
  const startsAt = readInstant(value.startsAt);
  return startsAt ? { startsAt, endsAt: readInstant(value.endsAt) } : null;
}

/** « ✈️ Ajaccio → Luxembourg ». */
export function journeyTitle({ vehicle, from, to }: Pick<Journey, 'vehicle' | 'from' | 'to'>): string {
  return `${VEHICLE_EMOJI[vehicle]} ${from.name} → ${to.name}`;
}

/** Le message du chat, tel qu'une ancienne version de l'app l'affiche : « ✈️ Ajaccio → Luxembourg · sam. 26 déc. · 14:05 ». */
export function journeyText(journey: Journey): string {
  return `${journeyTitle(journey)} · ${formatDateTime(new Date(journeyTimes(journey).start).toISOString(), journey.from.timezone)}`;
}

// ---------------------------------------------------------------------------
// Durée estimée, quand le billet ne dit pas l'heure d'arrivée
// ---------------------------------------------------------------------------

const RAD = Math.PI / 180;

export function kmBetween(a: Pick<JourneyPlace, 'latitude' | 'longitude'>, b: Pick<JourneyPlace, 'latitude' | 'longitude'>): number {
  const h =
    Math.sin(((b.latitude - a.latitude) * RAD) / 2) ** 2 +
    Math.cos(a.latitude * RAD) * Math.cos(b.latitude * RAD) * Math.sin(((b.longitude - a.longitude) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** `extra` : minutes en plus (rouler jusqu'à la piste, sortir du port) ; `detour` : la route ne va pas tout droit. */
const PACE: Record<JourneyVehicle, { extra: number; detour: number; speed: (km: number) => number }> = {
  plane: { extra: 35, detour: 1, speed: () => 800 },
  train: { extra: 5, detour: 1.2, speed: (km) => (km > 250 ? 190 : 100) },
  coach: { extra: 10, detour: 1.3, speed: () => 78 },
  car: { extra: 5, detour: 1.3, speed: (km) => (km > 60 ? 88 : 50) },
  boat: { extra: 20, detour: 1.15, speed: () => 35 },
};

/** Durée habituelle d'un tel trajet, à cinq minutes près. */
export function usualMinutes(vehicle: JourneyVehicle, km: number): number {
  const { extra, detour, speed } = PACE[vehicle];
  return Math.max(10, Math.round((extra + ((km * detour) / speed(km)) * 60) / 5) * 5);
}

// ---------------------------------------------------------------------------
// Où il en est
// ---------------------------------------------------------------------------

export interface JourneyTimes {
  start: number;
  end: number;
}

const delayed = ({ delay }: Journey, which: 'departure' | 'arrival') => (delay?.[which] ?? 0) * MINUTE;

/** Départ et arrivée, retard compris. « À bon port » dit avant l'heure : le véhicule est arrivé à ce moment-là. */
export function journeyTimes(journey: Journey): JourneyTimes {
  const start = Date.parse(journey.departsAt) + delayed(journey, 'departure');
  const planned = Date.parse(journey.arrivesAt) + delayed(journey, 'arrival');
  const said = journey.arrivedAt ? Date.parse(journey.arrivedAt) : planned;
  return { start, end: Math.max(start + MINUTE, Math.min(planned, said)) };
}

/** Les moments sûrs du trajet : un retard annoncé en route ne fait pas reculer le véhicule, il le ralentit. */
function knots(journey: Journey): { at: number; done: number }[] {
  const { start, end } = journeyTimes(journey);
  const list = [{ at: start, done: 0 }];
  const { delay } = journey;
  const said = delay ? Date.parse(delay.at) : 0;
  if (delay && delay.done > 0 && delay.done < 1 && said > start && said < end) list.push({ at: said, done: delay.done });
  list.push({ at: end, done: 1 });
  return list;
}

/** Part du trajet déjà faite, de 0 à 1. */
export function shareDone(journey: Journey, now: number): number {
  const list = knots(journey);
  const next = list.findIndex((knot) => knot.at > now);
  if (next === 0) return 0;
  if (next < 0) return 1;
  const [a, b] = [list[next - 1], list[next]];
  return a.done + ((b.done - a.done) * (now - a.at)) / (b.at - a.at);
}

/** L'inverse : à quel instant cette part est faite. */
export function instantOf(journey: Journey, share: number): number {
  const list = knots(journey);
  const next = Math.max(1, list.findIndex((knot) => knot.done >= share));
  const [a, b] = [list[next - 1], list[next]];
  return a.at + ((b.at - a.at) * (Math.max(0, Math.min(1, share)) - a.done)) / (b.done - a.done);
}

/**
 * - `planned` : dans plus d'un jour ; `soon` : dans la journée ; `moving` : en route ;
 * - `due` : l'heure est passée, on dit « sans doute à bon port », jamais « à bon port » ;
 * - `arrived` : la personne l'a dit ; `over` : fini, on ne le montre plus.
 */
export type JourneyPhase = 'planned' | 'soon' | 'moving' | 'due' | 'arrived' | 'over';

export const SOON_MS = 24 * HOUR;
/** Après l'arrivée, le trajet s'efface tout seul. */
export const FADE_MS = 3 * HOUR;

export function journeyPhase(journey: Journey, now: number): JourneyPhase {
  // Dit par un téléphone dont l'horloge avance : on attend que son heure soit passée.
  const said = journey.arrivedAt ? Date.parse(journey.arrivedAt) : Infinity;
  if (said <= now) return now < said + FADE_MS ? 'arrived' : 'over';
  const { start, end } = journeyTimes(journey);
  if (now < start - SOON_MS) return 'planned';
  if (now < start) return 'soon';
  if (now < end) return 'moving';
  return now < end + FADE_MS ? 'due' : 'over';
}

// ---------------------------------------------------------------------------
// Ce que la personne en dit elle-même
// ---------------------------------------------------------------------------

/** « J'ai du retard » : avant le départ, tout se décale ; en route, seule l'arrivée recule. */
export function withDelay(journey: Journey, minutes: number, now: number): Journey {
  const { start, end } = journeyTimes(journey);
  const { departure = 0, arrival = 0 } = journey.delay ?? {};
  const at = new Date(now).toISOString();
  if (now < start) {
    return { ...journey, delay: { departure: Math.min(MAX_DELAY, departure + minutes), arrival: Math.min(MAX_DELAY, arrival + minutes), at, done: 0 } };
  }
  // L'heure prévue est déjà passée : le retard se compte à partir de maintenant.
  const passed = Math.max(0, Math.ceil((now - end) / MINUTE));
  const done = Math.max(0.001, Math.min(0.97, shareDone(journey, now)));
  return { ...journey, delay: { departure, arrival: Math.min(MAX_DELAY, arrival + passed + minutes), at, done } };
}

/** « Finalement à l'heure » : seulement avant le départ, sinon le véhicule sauterait en avant. */
export function withoutDelay(journey: Journey, now: number): Journey {
  if (now >= journeyTimes(journey).start) return journey;
  const { delay: _gone, ...rest } = journey;
  return rest;
}

export function withArrival(journey: Journey, now: number): Journey {
  return { ...journey, arrivedAt: new Date(now).toISOString() };
}

/** Le billet a changé d'heure : le trajet montré le suit, et un ancien retard n'a plus de sens. */
export function withNewTimes(journey: Journey, departsAt: ISODateTime, arrivesAt: ISODateTime | null): Journey {
  const shift = Date.parse(departsAt) - Date.parse(journey.departsAt);
  const end = arrivesAt ?? new Date(Date.parse(journey.arrivesAt) + shift).toISOString();
  if (shift === 0 && end === journey.arrivesAt) return journey;
  const { delay: _delay, arrivedAt: _arrivedAt, estimated: _estimated, ...rest } = journey;
  return { ...rest, departsAt, arrivesAt: end, ...(arrivesAt ? null : journey.estimated ? { estimated: true } : null) };
}

const shifted = (iso: ISODateTime, ms: number): ISODateTime => new Date(Date.parse(iso) + ms).toISOString();

/**
 * Le trajet, une fois son événement déplacé de `before` à `after`. On décale d'autant au lieu de recopier : l'heure de
 * l'événement peut avoir été lue dans un autre fuseau que celui de la ville. `null` : rien de neuf.
 */
export function followSource(journey: Journey, before: JourneySource, after: JourneySource): Journey | null {
  const late = Date.parse(after.startsAt) - Date.parse(before.startsAt);
  const endMoved = after.endsAt !== null && after.endsAt !== before.endsAt;
  if (journey.arrivedAt || (late === 0 && !endMoved)) return null;
  const departsAt = shifted(journey.departsAt, late);
  const arrivesAt = !endMoved ? null : before.endsAt ? shifted(journey.arrivesAt, Date.parse(after.endsAt!) - Date.parse(before.endsAt)) : after.endsAt;
  return readJourney(withNewTimes(journey, departsAt, arrivesAt)) ?? withNewTimes(journey, departsAt, null);
}

// ---------------------------------------------------------------------------
// Plusieurs personnes dans le même véhicule
// ---------------------------------------------------------------------------

/** Même vol, même train, même voiture : un seul véhicule à l'écran, avec tous les prénoms. */
export function sameRide(a: Journey, b: Journey): boolean {
  if (a.vehicle !== b.vehicle || kmBetween(a.from, b.from) > 3 || kmBetween(a.to, b.to) > 3) return false;
  const gap = Math.abs(Date.parse(a.departsAt) - Date.parse(b.departsAt));
  if (a.number && b.number) return a.number === b.number && gap < 12 * HOUR;
  return gap <= 10 * MINUTE;
}
