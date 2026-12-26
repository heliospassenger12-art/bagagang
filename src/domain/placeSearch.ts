/**
 * Choisir une ville, une gare ou un aéroport au clavier, pour montrer un trajet : ce que l'app connaît déjà, sans réseau.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { foldText } from './airportAccess';
import { kmBetween, type JourneyPlace, type JourneyVehicle } from './journey';
import type { KnownPlace, PlaceBook } from './journeyPlan';
import { stationRank } from './stationNames';

export type PlaceKind = 'airport' | 'station' | 'town';

export interface PlaceChoice {
  id: string;
  kind: PlaceKind;
  place: JourneyPlace;
  /** Ce qui le distingue d'un autre du même nom : le code de l'aéroport, le pays. */
  detail: string;
}

interface Candidate extends PlaceChoice {
  names: readonly string[];
}

const plain = ({ name, latitude, longitude, timezone }: JourneyPlace): JourneyPlace => ({ name, latitude, longitude, timezone });

/** Un lieu que l'on cherche, avec son pays (« Suisse »). */
export interface SearchTown extends KnownPlace {
  country?: string;
}

/** Ce que l'on peut choisir : les villes connues et les stations de ski, en plus des lieux reconnus tout seuls. */
export interface SearchBook extends Pick<PlaceBook, 'airports' | 'stations' | 'world'> {
  towns: readonly SearchTown[];
}

/** 0 : le nom entier ; 1 : il commence ainsi ; 2 : un de ses mots commence ainsi ; `null` : rien à voir. */
function match(names: readonly string[], wanted: string): number | null {
  let best: number | null = null;
  for (const name of names) {
    const rank = name === wanted ? 0 : name.startsWith(wanted) ? 1 : ` ${name}`.includes(` ${wanted}`) ? 2 : null;
    if (rank !== null && (best === null || rank < best)) best = rank;
  }
  return best;
}

function airportsOf({ airports, world }: SearchBook): Candidate[] {
  const ours = airports.map((airport): Candidate => ({
    id: `airport:${airport.code}`,
    kind: 'airport',
    place: { name: airport.name, ...airport.point, timezone: airport.timezone },
    detail: airport.code,
    names: [airport.name, airport.code, ...airport.aliases].map(foldText),
  }));
  const codes = new Set(airports.map(({ code }) => code));
  const others = [...(world?.byCode.values() ?? [])]
    .filter(({ code }) => !codes.has(code))
    .map((airport): Candidate => ({ id: `airport:${airport.code}`, kind: 'airport', place: plain(airport), detail: airport.code, names: [airport.name, airport.code].map(foldText) }));
  return [...ours, ...others];
}

const stationsOf = ({ stations }: SearchBook): Candidate[] =>
  stations.map((station) => ({ id: `station:${station.name}`, kind: 'station', place: plain(station), detail: '', names: [station.name, ...(station.aliases ?? [])].map(foldText) }));

const townsOf = ({ towns }: SearchBook): Candidate[] =>
  towns.map((town) => ({ id: `town:${town.name}:${town.country ?? ''}`, kind: 'town', place: plain(town), detail: town.country ?? '', names: [town.name, ...(town.aliases ?? [])].map(foldText) }));

/** Pour un avion, les aéroports d'abord ; pour un train, la ville puis ses gares ; sinon des villes, et rien d'autre. */
const KINDS: Record<JourneyVehicle, readonly PlaceKind[]> = {
  plane: ['airport', 'town'],
  train: ['town', 'station'],
  coach: ['town'],
  car: ['town'],
  boat: ['town'],
};

/** Les propositions pendant la saisie, les plus proches de ce qui est tapé d'abord. */
export function searchPlaces(text: string, vehicle: JourneyVehicle, book: SearchBook, limit = 7): PlaceChoice[] {
  const wanted = foldText(text);
  if (wanted.length < 2) return [];
  const kinds = KINDS[vehicle];
  const all = kinds.flatMap((kind) => (kind === 'airport' ? airportsOf(book) : kind === 'station' ? stationsOf(book) : townsOf(book)));
  const found = all.flatMap((one) => {
    const rank = match(one.names, wanted);
    if (rank === null) return [];
    const importance = one.kind === 'station' ? stationRank(one.place.name, text) : 0;
    return [{ one, order: [rank === 0 ? 0 : 1, kinds.indexOf(one.kind), rank, importance] }];
  });
  found.sort((a, b) => a.order.reduce((sum, value, i) => sum || value - b.order[i], 0) || a.one.place.name.localeCompare(b.one.place.name, 'fr'));
  const kept: PlaceChoice[] = [];
  for (const { one } of found) {
    // La gare « Strasbourg » et la ville « Strasbourg » se disent pareil : une seule ligne.
    if (kept.some(({ place }) => foldText(place.name) === foldText(one.place.name) && kmBetween(place, one.place) < 15)) continue;
    const { id, kind, place, detail } = one;
    kept.push({ id, kind, place, detail });
    if (kept.length === limit) break;
  }
  return kept;
}

/** La ville connue la plus proche d'un point : on ne montre jamais une adresse, seulement la ville. */
export function townNear(point: Pick<JourneyPlace, 'latitude' | 'longitude'> | null, towns: readonly SearchTown[], withinKm = 25): JourneyPlace | null {
  let best: { town: SearchTown; km: number } | null = null;
  for (const town of point ? towns : []) {
    const km = kmBetween(point!, town);
    if (km <= withinKm && (!best || km < best.km)) best = { town, km };
  }
  return best && plain(best.town);
}
