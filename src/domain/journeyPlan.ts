/**
 * Du billet au trajet : ce que l'app en devine (deux villes, les heures, le numéro). La personne voit tout et corrige tout
 * avant de le montrer au gang. Dans le doute, une case reste vide : mieux vaut demander que se tromper de ville.
 *
 * Les heures d'un billet sont celles de chaque ville. Un import les range parfois dans le fuseau du voyage : on relit
 * donc l'heure ÉCRITE (14:05), puis on la compte à l'heure de la ville.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { airportInText, airportNear, foldText, type Airport } from './airportAccess';
import { lastAirportInText } from './arrival';
import { utcToZonedParts, zonedWallTimeToUtc, type WallTime } from './dates';
import { endTimeKnown, startTimeKnown } from './eventTime';
import { endPointOf, startPointOf, type GeoPoint } from './itinerary';
import { journeyNumber, kmBetween, readJourney, usualMinutes, VEHICLE_OF_EVENT, type Journey, type JourneyPlace, type JourneyVehicle } from './journey';
import { parseBCBP } from './tickets';
import type { ISODateTime, PlanEvent, TimeZone } from './types';
import type { WorldAirport, WorldAirports } from './worldAirports';

/** Un lieu connu de l'app, avec ses autres noms. */
export interface KnownPlace extends JourneyPlace {
  aliases?: readonly string[];
}

/** Les lieux que l'app connaît, donnés par l'appelant. */
export interface PlaceBook {
  /** Les aéroports de l'app, avec leur nom français. */
  airports: readonly (Airport & { timezone: TimeZone })[];
  towns: readonly KnownPlace[];
  /** Les gares de France, si leur fichier est arrivé. */
  stations: readonly KnownPlace[];
  /** Tous les aéroports du monde, si leur fichier est arrivé. */
  world: WorldAirports | null;
}

/** Ce qu'on lit d'un événement du programme ou d'un billet. */
export type PlanSource = Pick<PlanEvent, 'type' | 'title' | 'startsAt' | 'startTimezone'> &
  Partial<Pick<PlanEvent, 'endsAt' | 'endTimezone' | 'location' | 'endLocation' | 'reference' | 'reminders' | 'latitude' | 'longitude' | 'endLatitude' | 'endLongitude'>> & {
    /** Texte du code-barres du billet. */
    barcode?: string | null;
  };

export interface JourneyDraft {
  vehicle: JourneyVehicle;
  from: JourneyPlace | null;
  to: JourneyPlace | null;
  /** À l'heure de la ville de départ, puis de la ville d'arrivée. */
  departure: WallTime | null;
  /** `null` : le billet ne la dit pas, on l'estime. */
  arrival: WallTime | null;
  number: string;
}

// ---------------------------------------------------------------------------
// Les lieux cités dans un texte
// ---------------------------------------------------------------------------

const placeOf = ({ name, latitude, longitude, timezone }: JourneyPlace | WorldAirport): JourneyPlace => ({ name, latitude, longitude, timezone });

/** Un endroit qui porte le nom d'une autre ville : Porto-Vecchio n'est pas Porto, la gare de Lyon est à Paris. */
const plain = (text: string): string =>
  text
    .replace(/\bPorto[-\s](?:Vecchio|Venere|Pollo|Santo)\b/gi, ' ')
    .replace(/\bgare de lyon\b(?![\s-]*(?:part|perrache|saint|st|vaise|jean|gorge))/gi, 'Paris');

/** Les villes citées, dans l'ordre. Au même endroit, le nom le plus long gagne (« Aix-en-Provence » avant « Aix »). */
function townsIn(text: string, { towns }: PlaceBook): JourneyPlace[] {
  const words = ` ${foldText(plain(text))} `;
  const found: { town: KnownPlace; at: number; end: number }[] = [];
  for (const town of words.trim() ? towns : []) {
    for (const name of [town.name, ...(town.aliases ?? [])].map(foldText)) {
      const at = name.length >= 4 ? words.indexOf(` ${name} `) : -1;
      if (at >= 0) found.push({ town, at, end: at + name.length });
    }
  }
  let done = -1;
  return found
    .sort((a, b) => a.at - b.at || b.end - a.end)
    .filter(({ at, end }) => {
      if (at < done) return false;
      done = end;
      return true;
    })
    .map(({ town }) => placeOf(town));
}

/** Une gare citée ; la plus longue gagne (« Lyon Part Dieu », « Paris Gare de Lyon »). */
function stationIn(text: string, { stations }: PlaceBook): JourneyPlace | null {
  const words = ` ${foldText(text)} `;
  let best: { station: KnownPlace; length: number } | null = null;
  for (const station of words.trim() ? stations : []) {
    for (const name of [station.name, ...(station.aliases ?? [])].map(foldText)) {
      if (name.length >= 4 && name.length > (best?.length ?? 0) && words.includes(` ${name} `)) best = { station, length: name.length };
    }
  }
  return best && placeOf(best.station);
}

/** L'aéroport d'un code de billet (« AJA ») : son nom français si l'app le connaît. */
export function placeOfCode(code: string | undefined, { airports, world }: Pick<PlaceBook, 'airports' | 'world'>): JourneyPlace | null {
  const ours = airports.find((airport) => airport.code === code);
  if (ours) return { name: ours.name, ...ours.point, timezone: ours.timezone };
  const other = code ? world?.byCode.get(code) : undefined;
  return other ? placeOf(other) : null;
}

/**
 * « YUL → FRA », « Montréal (YUL) - Francfort (FRA) ». Il en faut DEUX : seul, « VOL », « TGV » ou « BUS » est un mot,
 * et chacun est aussi le code d'un aéroport.
 */
const CODES = /\b([A-Z]{3})\b\)?\s*(?:→|➔|➜|⟶|->|=>|>|[-–—/])\s*\(?([A-Z]{3})\b/;

function codedEnds(text: string, book: PlaceBook): [JourneyPlace, JourneyPlace] | null {
  const between = [...text.matchAll(/\(([A-Z]{3})\)/g)].map((match) => match[1]);
  const [, from, to] = CODES.exec(text) ?? (between.length > 1 ? ['', between[0], between[between.length - 1]] : []);
  const [start, end] = [placeOfCode(from, book), placeOfCode(to, book)];
  return start && end && [start, end];
}

/** Un aéroport du monde nommé tout seul (« Figari »), si ce nom ne désigne qu'un endroit. */
function worldAirportNamed(text: string, { world }: PlaceBook): JourneyPlace | null {
  const name = foldText(text.replace(/\b(?:vol|avion|flight|aller|retour|de|a[eé]roport|d['’])(?=[\s'’]|$)/gi, ' ').replace(/\b(?:[A-Z]{2}|[A-Z]\d|\d[A-Z])\s?\d{1,4}\b/g, ' '));
  if (name.length < 3 || !world) return null;
  const same = [...world.byCode.values()].filter((airport) => foldText(airport.name) === name);
  return same.length > 0 && same.every((airport) => kmBetween(airport, same[0]) < 60) ? placeOf(same[0]) : null;
}

function placeIn(vehicle: JourneyVehicle, text: string, which: 'first' | 'last', book: PlaceBook): JourneyPlace | null {
  if (!text.trim()) return null;
  if (vehicle === 'plane') {
    const airport = (which === 'first' ? airportInText : lastAirportInText)(text, book.airports);
    const named = airport ? placeOfCode(airport.code, book) : worldAirportNamed(text, book);
    if (named) return named;
  }
  const station = vehicle === 'train' ? stationIn(text, book) : null;
  return station ?? townsIn(text, book).at(which === 'first' ? 0 : -1) ?? null;
}

// ---------------------------------------------------------------------------
// Les deux villes
// ---------------------------------------------------------------------------

type Ends = [from: JourneyPlace | null, to: JourneyPlace | null];

const same = (a: JourneyPlace | null, b: JourneyPlace | null) => !!a && !!b && kmBetween(a, b) < 1;

/** « A → B », puis « de A à B », puis « A - B » : du plus clair au moins clair. */
const SEPARATORS = [/\s*(?:→|➔|➜|⟶|->|=>|>)\s*/, /\s+(?:à|vers|to)\s+/, /\s+[-–—]\s+/];

/** Les deux villes d'un titre. */
function endsInTitle(vehicle: JourneyVehicle, title: string, book: PlaceBook): Ends {
  let half: Ends | null = null;
  for (const separator of SEPARATORS) {
    const parts = title.split(separator);
    if (parts.length < 2) continue;
    // Au plus près de la flèche : « Vol Air Corsica Ajaccio → Luxembourg ».
    const ends: Ends = [placeIn(vehicle, parts[0], 'last', book), placeIn(vehicle, parts[parts.length - 1], 'first', book)];
    if (ends[0] && ends[1] && !same(...ends)) return ends;
    // « Vol → Rome » : la flèche dit que c'est l'arrivée ; un tiret ne dit rien.
    if (separator !== SEPARATORS[2] && (ends[0] || ends[1])) half ??= ends;
  }
  if (half) return same(...half) ? [null, half[1]] : half;
  // « Vol Ajaccio Luxembourg » se lit dans l'ordre ; une ville seule (« Vol pour Rome ») est l'arrivée.
  const [first, last] = [placeIn(vehicle, title, 'first', book), placeIn(vehicle, title, 'last', book)];
  const ends: Ends = same(first, last) ? [null, last] : [first, last];
  return /\b(?:depuis|from|au départ d)/i.test(title) ? [ends[1], ends[0]] : ends;
}

function nearest<T extends GeoPoint>(point: GeoPoint | null, list: Iterable<T>, within: number): T | null {
  let best: { one: T; km: number } | null = null;
  for (const one of point ? list : []) {
    const km = kmBetween(point!, one);
    if (km <= within && (!best || km < best.km)) best = { one, km };
  }
  return best?.one ?? null;
}

/** Un point placé sur la carte devient l'aéroport, la gare ou la VILLE d'à côté : un trajet part souvent de chez soi. */
function placeNear(vehicle: JourneyVehicle, point: GeoPoint | null, book: PlaceBook): JourneyPlace | null {
  if (vehicle === 'plane') {
    const ours = airportNear(point, book.airports);
    if (ours) return placeOfCode(ours.code, book);
    const other = nearest(point, book.world?.byCode.values() ?? [], 6);
    return other && placeOf(other);
  }
  const place = (vehicle === 'train' ? nearest(point, book.stations, 3) : null) ?? nearest(point, book.towns, 15);
  return place && placeOf(place);
}

function endsOf(vehicle: JourneyVehicle, source: PlanSource, book: PlaceBook): Ends {
  const pass = vehicle === 'plane' && source.barcode ? parseBCBP(source.barcode) : null;
  const printed: Ends = pass ? [placeOfCode(pass.from, book), placeOfCode(pass.to, book)] : [null, null];
  if (printed[0] && printed[1]) return printed;
  const coded = vehicle === 'plane' ? codedEnds(source.title, book) : null;
  if (coded) return coded;
  const title = endsInTitle(vehicle, source.title, book);
  const [from, to] = [
    // Dans une adresse, la ville vient après la rue : « 3 rue de Paris, Lyon » est à Lyon.
    { near: placeNear(vehicle, startPointOf(source), book), written: placeIn(vehicle, source.location ?? '', 'last', book), titled: title[0] },
    { near: placeNear(vehicle, endPointOf(source), book), written: placeIn(vehicle, source.endLocation ?? '', 'last', book), titled: title[1] },
  ].map(({ near, written, titled }) => (vehicle === 'plane' ? (near ?? written ?? titled) : (written ?? titled ?? near)));
  // « Vol pour Rome », lieu « Aéroport de Rome » : une seule ville est écrite, on ne devine pas l'autre.
  return same(from, to) ? [from, null] : [from, to];
}

// ---------------------------------------------------------------------------
// Le numéro
// ---------------------------------------------------------------------------

const FLIGHT_NUMBER = /\b(?:[A-Z]{2}|[A-Z]\d|\d[A-Z])\s?\d{1,4}\b/;
const TRAIN_NUMBER = /(\b(?:tgv|inoui|ouigo|ter|train|lyria|ice|intercités?|n°)\s*)?(?<![\d:/.,])(\d{3,6})(?![\d:/.,]|\s?€)/gi;

// « 26 décembre 2026 » n'est pas un numéro de train, « TGV 2026 » en est un.
const trainNumber = (title: string) => [...title.matchAll(TRAIN_NUMBER)].find(([, word, digits]) => word || !/^20[2-4]\d$/.test(digits))?.[2];

/**
 * Le numéro du vol ou du train, JAMAIS celui de la réservation : on le prend dans le code-barres ou dans le titre, et l'on
 * n'en veut pas si la case « référence » le porte aussi (un dossier recopié dans le titre).
 */
function numberOf(vehicle: JourneyVehicle, { title, reference, barcode }: PlanSource): string {
  const pass = vehicle === 'plane' && barcode ? parseBCBP(barcode) : null;
  if (pass) return journeyNumber(pass.flightNumber);
  const number = journeyNumber(vehicle === 'plane' ? FLIGHT_NUMBER.exec(title)?.[0] : vehicle === 'train' ? trainNumber(title) : '');
  return (reference ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').includes(number) ? '' : number;
}

// ---------------------------------------------------------------------------
// Le brouillon, puis le trajet
// ---------------------------------------------------------------------------

const MINUTE = 60_000;

const wallTime = (iso: ISODateTime, zone: TimeZone): WallTime => {
  const { year, month, day, hour, minute } = utcToZonedParts(iso, zone);
  return { year, month, day, hour, minute };
};

/** Heures vraiment écrites : ni l'une ni l'autre pour un billet dont on ne connaît que le jour. */
export function sourceTimes(source: PlanSource): { start: boolean; end: boolean } {
  const event = { ...source, endsAt: source.endsAt ?? null, endTimezone: source.endTimezone ?? null, reminders: source.reminders ?? [] };
  const start = startTimeKnown(event);
  return { start, end: start && endTimeKnown(event) };
}

/** `null` : ce n'est pas un transport. */
export function draftJourney(source: PlanSource, book: PlaceBook): JourneyDraft | null {
  const vehicle = VEHICLE_OF_EVENT[source.type];
  if (!vehicle) return null;
  const [from, to] = endsOf(vehicle, source, book);
  // Un billet dont on ne sait que le jour : l'heure du départ se demande, elle ne s'invente pas.
  const written = sourceTimes(source);
  const draft: JourneyDraft = {
    vehicle,
    from,
    to,
    departure: written.start ? wallTime(source.startsAt, source.startTimezone) : null,
    arrival: written.end ? wallTime(source.endsAt!, source.endTimezone ?? source.startTimezone) : null,
    number: numberOf(vehicle, source),
  };
  // Une arrivée avant le départ, ou une semaine après (c'est le retour) : on ne la croit pas.
  const length = source.endsAt ? Date.parse(source.endsAt) - Date.parse(source.startsAt) : 0;
  const sane = from && to ? journeyOf(draft) !== null : length > 0 && length < 72 * 60 * MINUTE;
  return sane ? draft : { ...draft, arrival: null };
}

/** Quand il arrivera à peu près, à l'heure de la ville d'arrivée. */
export function usualArrival({ vehicle, from, to, departure }: JourneyDraft): WallTime | null {
  if (!from || !to || !departure) return null;
  const start = Date.parse(zonedWallTimeToUtc(departure, from.timezone));
  return wallTime(new Date(start + usualMinutes(vehicle, kmBetween(from, to)) * MINUTE).toISOString(), to.timezone);
}

/** Le trajet à montrer. `null` : il manque quelque chose, ou les heures ne vont pas ensemble (`draftProblem`). */
export function journeyOf(draft: JourneyDraft): Journey | null {
  const { vehicle, from, to, departure, number } = draft;
  const arrival = draft.arrival ?? usualArrival(draft);
  if (!from || !to || !departure || !arrival) return null;
  return readJourney({
    vehicle,
    from,
    to,
    departsAt: zonedWallTimeToUtc(departure, from.timezone),
    arrivesAt: zonedWallTimeToUtc(arrival, to.timezone),
    ...(draft.arrival ? null : { estimated: true }),
    ...(number ? { number } : null),
  });
}

/** Ce qui empêche de montrer le trajet, dans l'ordre où l'écran le demande. */
export type DraftProblem = 'from' | 'to' | 'same' | 'departure' | 'arrival';

export function draftProblem(draft: JourneyDraft): DraftProblem | null {
  if (!draft.from) return 'from';
  if (!draft.to) return 'to';
  if (same(draft.from, draft.to)) return 'same';
  if (!draft.departure) return 'departure';
  return journeyOf(draft) ? null : 'arrival';
}

/** Le brouillon d'un trajet déjà montré, pour le corriger. */
export function draftOf({ vehicle, from, to, departsAt, arrivesAt, estimated, number = '' }: Journey): JourneyDraft {
  return { vehicle, from, to, departure: wallTime(departsAt, from.timezone), arrival: estimated ? null : wallTime(arrivesAt, to.timezone), number };
}
