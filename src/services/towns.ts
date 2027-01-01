/**
 * Lire les villes posées avec le site (`public/villes/`). Seules les deux premières lettres servent à choisir le fichier : ce que la
 * personne tape ne part nulle part.
 */
import { useEffect, useMemo, useState } from 'react';

import { catalogCityFor } from '@/data/catalog';
import { ALL_COUNTRIES, countryHint, DESTINATIONS, knownDestination, knownPlace, tidyDestination, writtenPlace } from '@/data/destinations';
import { rememberTown, townInBook, useTownBook } from '@/data/townBook';
import { townPoint } from '@/data/townPoints';
import { findDestination, isZone, normalizeDestination, sameCountry, type Destination } from '@/domain/destinations';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import { shortPlaceName } from '@/domain/placeNames';
import { formatRoute, parseRoute, stopNames } from '@/domain/roadTrip';
import { exactTown, farBetterKnown, homonyms, joinTowns, onTheWay, readTowns, searchTowns, townShards, townsNamedLike, type Town } from '@/domain/towns';

import { readOpen, siteFile } from './openFiles';

const WAIT_MS = 12_000;
const shards = new Map<string, readonly Town[]>();
const pending = new Map<string, Promise<readonly Town[]>>();

export function clearTowns(): void {
  shards.clear();
  pending.clear();
  useTownBook.setState({ byName: {} });
}

/** Les villes d'un fichier. Sans réseau : liste vide, et on réessaie la fois suivante. */
function loadShard(key: string): Promise<readonly Town[]> {
  const known = shards.get(key);
  if (known) return Promise.resolve(known);
  const running = pending.get(key);
  if (running) return running;
  const url = siteFile(`villes/${key}.json`);
  const job = (url ? readOpen<Town[]>(url, WAIT_MS, 'default', async (answer) => readTowns(await answer.json()), undefined, []) : Promise.resolve(null))
    .then((towns) => {
      if (towns) shards.set(key, towns);
      return towns ?? [];
    })
    .finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}

/** Les villes des fichiers où ce texte se cherche. */
export async function townsOf(text: string): Promise<readonly Town[]> {
  return joinTowns(await Promise.all(townShards(text).map(loadShard)));
}

/** La ville écrite en entier dans un voyage, retenue pour toute l'app ; `null` si aucune ne porte ce nom. */
export async function findTown(text: string): Promise<Town | null> {
  const before = townInBook(text);
  if (before) return before;
  const town = exactTown(text, await townsOf(text), countryHint);
  if (town) rememberTown(text, town);
  return town;
}

/** La destination écrite dans un voyage, région, pays ou ville : tout de suite quand l'app la connaît, sinon dès que son fichier est lu. */
export function useDestination(text: string): Destination | null {
  useTownBook((state) => state.byName);
  useEffect(() => {
    if (text.trim() && !knownDestination(text)) void findTown(text);
  }, [text]);
  return knownDestination(text);
}

/**
 * Un voyage d'avant le 31/12/2026, « Valence » à l'heure de Madrid : le nom seul voulait alors dire celle d'Espagne. Il la garde.
 */
function heldPlace(destination: string, timezone: string | undefined): string | null {
  const place = findDestination(destination, DESTINATIONS);
  const alone = place?.frenchFirst === true && normalizeDestination(destination) === normalizeDestination(place.name);
  return alone && ALL_COUNTRIES[place.country]?.timezone === timezone ? writtenPlace(place) : null;
}

/** Les villes des étapes d'un voyage, lues dès qu'il s'ouvre : chaque écran en connaît alors le point et le pays. */
export function useTripTowns(destination: string, timezone?: string): void {
  useEffect(() => {
    const held = heldPlace(destination, timezone);
    if (held) void townsOf(held).then((towns) => rememberFound(destination, exactTown(held, towns, countryHint)));
    else for (const name of stopNames(destination)) if (!knownDestination(name)) void findTown(name);
  }, [destination, timezone]);
}

function rememberFound(text: string, town: Town | null): void {
  if (town) rememberTown(text, town);
}

const NONE: readonly Town[] = [];

/** Les villes déjà lues des fichiers où ce texte se cherche. */
const loaded = (text: string): readonly Town[] => joinTowns(townShards(text).map((key) => shards.get(key) ?? NONE));

/** Le centre d'une ville relevé par deux sources. */
const SAME_TOWN_M = 25_000;

/** Ce texte, relu plus tard dans un voyage, mène-t-il à cette ville et à aucune autre du même nom ? */
function leadsTo(text: string, town: Town): boolean {
  const place = knownPlace(text);
  if (!place) return exactTown(text, loaded(text), countryHint) === town;
  const point = isZone(place) || !sameCountry(place.country, town.country) ? null : pointOf(text);
  return point !== null && haversineMeters(point, town.point) <= SAME_TOWN_M;
}

/**
 * Le texte le plus court qui retrouve cette ville : « Sagres », « Lagos, Portugal » (celle du Nigeria est bien plus grande), « Valence,
 * Espagne », « Vienne (Isère) ». Ses fichiers viennent d'être lus : elle était proposée.
 */
export function townText(town: Town): string {
  const short = shortPlaceName(town.name);
  const country = town.country === 'FR' ? undefined : ALL_COUNTRIES[town.country]?.name;
  const texts = [short, ...(country ? [`${short}, ${country}`] : []), town.name, ...(town.region ? [`${short} (${town.region})`] : [])];
  // Deux villages du même nom dans la même région : au moins la région est la bonne.
  return texts.find((text) => leadsTo(text, town)) ?? texts.at(-1) ?? town.name;
}

/** Le texte qui mène à la ville touchée sur le globe, même parmi ses homonymes ; son fichier est lu s'il ne l'était pas. */
export async function townTextAt(name: string, point: GeoPoint): Promise<string> {
  const towns = await townsOf(shortPlaceName(name));
  const town = towns.find((one) => one.name === name && haversineMeters(one.point, point) < 1000);
  if (!town) return name;
  const text = townText(town);
  rememberTown(text, town);
  return text;
}

/** Le point d'une étape déjà connue : le sien, sinon celui de sa ville du catalogue. */
const pointOf = (name: string): GeoPoint | null => townPoint(name) ?? exactTown(name, loaded(name), countryHint)?.point ?? catalogCityFor(name)?.center ?? null;

/** Une étape au nom partagé, sans rien qui la précise : celle qui est sur la route des autres (`onTheWay`), ou `null`. */
function stopOnTheWay(name: string, others: readonly string[]): Town | null {
  if (others.length === 0 || !name.trim() || /[,(]/.test(name)) return null;
  const place = knownPlace(name);
  const usual = place && isZone(place) ? null : pointOf(name);
  const points = usual ? others.map(pointOf).filter((point) => point !== null) : [];
  return usual && points.length > 0 ? onTheWay(name, usual, points, loaded(name)) : null;
}

/** La destination à enregistrer : les noms propres et, pour un road trip, la ville qui est vraiment sur la route (« Lagos, Portugal »). */
export function settledDestination(text: string): string {
  const stops = parseRoute(text);
  const names = stops.map((stop) => stop.name);
  const settled = stops.map((stop, index) => {
    const town = stopOnTheWay(stop.name, names.filter((_, other) => other !== index));
    if (!town) return stop;
    const name = townText(town);
    rememberTown(name, town);
    return { ...stop, name };
  });
  return tidyDestination(settled.length > 0 ? formatRoute(settled) : text);
}

/** Les villes des fichiers où ce qui est tapé se cherche ; vide tant qu'on les lit. */
function useTowns(text: string): readonly Town[] {
  const keys = townShards(text).join(' ');
  const [read, setRead] = useState<{ keys: string; towns: readonly Town[] } | null>(null);
  useEffect(() => {
    if (!keys) return undefined;
    let alive = true;
    void Promise.all(keys.split(' ').map(loadShard)).then((lists) => {
      if (alive) setRead({ keys, towns: joinTowns(lists) });
    });
    return () => {
      alive = false;
    };
  }, [keys]);
  return read && read.keys === keys ? read.towns : NONE;
}

const MOST = 12;

/** Toutes les villes pour ce qui est tapé : celle écrite en entier, et les autres. */
export function useTownSearch(text: string): { exact: Town | null; suggestions: Town[] } {
  const towns = useTowns(text);
  return useMemo(() => {
    const exact = exactTown(text, towns, countryHint);
    return { exact, suggestions: searchTowns(text, towns, MOST).filter((town) => town !== exact) };
  }, [text, towns]);
}

export interface DestinationSearch {
  /** La ville que ce texte écrit en entier. */
  exact: Town | null;
  /** Road trip : son homonyme qui est sur la route des autres étapes. Il passe devant. */
  nearby: Town | null;
  suggestions: Destination[];
}

/**
 * « Où allez-vous ? », pendant la saisie : la ville reconnue, et celles à proposer. Un endroit déjà reconnu ne laisse que ses homonymes ;
 * jamais une ville que l'app propose déjà mieux elle-même. `others` : les autres étapes du road trip.
 */
export function useDestinationSearch(text: string, others: readonly string[]): DestinationSearch {
  const towns = useTowns(text);
  const book = useTownBook((state) => state.byName);
  const route = others.join('\n');
  return useMemo(() => {
    const exact = exactTown(text, towns, countryHint);
    const place = knownPlace(text);
    if (place && isZone(place)) return { exact, nearby: null, suggestions: townsNamedLike(place, towns) };
    const usual = place ?? exact;
    if (!usual) {
      const suggestions = searchTowns(text, towns, MOST).filter((town) => findDestination(town.name, DESTINATIONS)?.country !== town.country);
      return { exact, nearby: null, suggestions };
    }
    const nearby = towns.length > 0 && route ? stopOnTheWay(text, route.split('\n')) : null;
    const twins = homonyms(usual.name, usual.country, towns, place ? null : exact).filter((town) => town !== nearby);
    // Encore en train d'écrire (« Valen ») : le village qui s'appelle ainsi ne cache pas « Valence ».
    const longer = place || !exact ? [] : searchTowns(text, towns, 3).filter((town) => farBetterKnown(town, exact) && !twins.includes(town));
    return { exact, nearby, suggestions: nearby ? [usual, ...twins] : [...longer, ...twins] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, towns, route, book]);
}
