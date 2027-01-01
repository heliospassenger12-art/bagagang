/**
 * Road trip : un voyage à plusieurs étapes.
 *
 * Les étapes s'écrivent dans la DESTINATION du voyage, séparées par une flèche, avec le nombre de nuits
 * entre parenthèses : « Lisbonne (2 nuits) → Porto (3 nuits) → Braga ». Aucune colonne de plus en base :
 * ce texte se synchronise déjà et se lit tel quel partout (invitation, carnet, ancienne version de l'app).
 * Tout ce qui cherche UNE ville (fuseau, papiers, météo, activités) prend l'étape du moment (`focusStopName`).
 * Distances : à vol d'oiseau, toujours annoncées comme telles ; la vraie route s'ouvre dans Plans.
 */
import { addDays, diffDays, isValidISODate } from './dates';
import { haversineMeters, type GeoPoint } from './itinerary';
import { shortPlaceName } from './placeNames';
import type { ISODate } from './types';

export const ROUTE_ARROW = '→';
/** Au-delà, la liste devient illisible sur un téléphone (et Plans n'accepte pas plus d'arrêts). */
export const MAX_ROUTE_STOPS = 8;
export const MAX_STOP_NAME = 60;
export const MAX_STOP_NIGHTS = 30;

export interface RouteStop {
  name: string;
  /** Nuits sur place (0 = simple passage) ; `null` = pas encore décidé. */
  nights: number | null;
}

const ARROWS = /→|->/;
const NIGHTS = /^(.*?)\s*\(\s*(\d{1,2})\s*nuits?\s*\)\s*$/i;

/**
 * Nom d'étape propre : sans flèche ni nombre de nuits, espaces simples. Ce qui précise la ville reste : « Sagres (Faro) » n'est pas celle
 * du Brésil. Une parenthèse toute seule s'en va.
 */
export function cleanStopName(text: string): string {
  const name = text
    .replace(/->|→|\(\s*\d{1,2}\s*nuits?\s*\)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_STOP_NAME)
    .trim();
  if (/^[^()]*(?:\([^()]+\)[^()]*)*$/.test(name)) return name;
  return name.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
}

function readStop(part: string): RouteStop | null {
  const text = part.replace(/\s+/g, ' ').trim();
  const match = NIGHTS.exec(text);
  const name = cleanStopName(match ? (match[1] ?? '') : text);
  if (name === '') return null;
  return { name, nights: match ? Math.min(MAX_STOP_NIGHTS, Number(match[2])) : null };
}

/** Les étapes écrites dans une destination ; liste VIDE quand ce n'est pas un road trip (moins de deux étapes). */
export function parseRoute(destination: string): RouteStop[] {
  if (!ARROWS.test(destination)) return [];
  const stops = destination
    .split(ARROWS)
    .map(readStop)
    .filter((stop): stop is RouteStop => stop !== null);
  return stops.length >= 2 ? stops.slice(0, MAX_ROUTE_STOPS) : [];
}

export function isRoadTrip(destination: string): boolean {
  return parseRoute(destination).length >= 2;
}

/** Écrit les étapes dans le texte de la destination (les étapes sans nom sont ignorées). */
export function formatRoute(stops: readonly RouteStop[]): string {
  return stops
    .map((stop) => ({ name: cleanStopName(stop.name), nights: stop.nights }))
    .filter((stop) => stop.name !== '')
    .slice(0, MAX_ROUTE_STOPS)
    .map((stop) => {
      if (stop.nights === null || stop.nights < 0) return stop.name;
      const nights = Math.min(MAX_STOP_NIGHTS, Math.round(stop.nights));
      return `${stop.name} (${nights} ${nights > 1 ? 'nuits' : 'nuit'})`;
    })
    .join(` ${ROUTE_ARROW} `);
}

/** Une étape de plus au bout de la route (choisie sur le globe) ; la route pleine, ou déjà finie par elle, ne change pas. */
export function withStop(destination: string, name: string): string {
  const route = parseRoute(destination);
  const first = mainDestination(destination).trim();
  const stops: RouteStop[] = route.length > 0 ? route : first ? [{ name: first, nights: null }] : [];
  if (stops.length >= MAX_ROUTE_STOPS || stops.at(-1)?.name === cleanStopName(name)) return destination;
  return formatRoute([...stops, { name, nights: null }]);
}

/** « Lisbonne → Sagres → Faro » : le nom court des étapes, sans les nuits. Une destination simple revient telle quelle. */
export function routeLabel(destination: string): string {
  const stops = parseRoute(destination);
  return stops.length > 0 ? stops.map((stop) => shortPlaceName(stop.name)).join(` ${ROUTE_ARROW} `) : destination;
}

/** La destination à écrire À CÔTÉ du nom du voyage ; `''` si le nom la dit déjà (« Week-end à Rome ») : jamais deux fois. */
export function placeBeside(name: string, destination: string): string {
  const place = routeLabel(destination).trim();
  const city = place.split(',')[0] ?? '';
  return city && !name.includes(city) ? place : '';
}

/**
 * La même chose dans une petite place (cachet, timbre, titre) : toutes les étapes si elles tiennent, sinon la première et la dernière, sinon
 * la première. Jamais un nom coupé au milieu ; un nom seul plus long que la place s'arrête à un mot (« Saint-Rémy »).
 */
export function routeSummary(destination: string, max: number): string {
  const names = (isRoadTrip(destination) ? parseRoute(destination).map((stop) => stop.name) : [destination]).map(shortPlaceName);
  const [first = ''] = names;
  const ends = names.length > 2 ? [[first, names[names.length - 1] ?? '']] : [];
  const fits = [names, ...ends, [first]].map((list) => list.join(` ${ROUTE_ARROW} `)).find((text) => text.length <= max);
  if (fits !== undefined) return fits;
  const cut = first
    .slice(0, max + 1)
    .replace(/[\s-][^\s-]*$/, '')
    .replace(/(?:[\s-](?:de|du|des|d|en|la|le|les|lès|sur|sous|aux?|et))+$/i, '');
  return cut.length <= max && cut !== '' ? cut : first.slice(0, max);
}

/** La première étape d'un road trip ; une destination simple revient telle quelle. */
export function mainDestination(destination: string): string {
  if (!ARROWS.test(destination)) return destination;
  for (const part of destination.split(ARROWS)) {
    const stop = readStop(part);
    if (stop) return stop.name;
  }
  return '';
}

/** Les endroits du voyage : ses étapes, ou sa seule destination. */
export function stopNames(destination: string): string[] {
  const stops = parseRoute(destination).map((stop) => stop.name);
  const single = mainDestination(destination).trim();
  return stops.length > 0 ? stops : single ? [single] : [];
}

// ---------------------------------------------------------------------------
// Dates et nuits
// ---------------------------------------------------------------------------

export interface DatedStop extends RouteStop {
  index: number;
  /** Jour d'arrivée et de départ ; `null` dès qu'une étape d'avant n'a pas ses nuits. */
  arrival: ISODate | null;
  departure: ISODate | null;
}

/** Les étapes avec leurs dates, déroulées depuis le premier jour du voyage. */
export function datedStops(stops: readonly RouteStop[], startDate: ISODate | null): DatedStop[] {
  let day: ISODate | null = startDate;
  return stops.map((stop, index) => {
    const arrival = day;
    const departure = arrival !== null && stop.nights !== null ? addDays(arrival, stop.nights) : null;
    day = departure;
    return { ...stop, index, arrival, departure };
  });
}

export interface NightsBalance {
  /** Nuits du voyage (du premier au dernier jour). */
  total: number;
  /** Nuits déjà données aux étapes. */
  planned: number;
  /** Plus de 0 : nuits à placer ; moins de 0 : nuits en trop. */
  left: number;
  /** Étapes dont les nuits ne sont pas décidées. */
  undecided: number;
}

export function nightsBalance(stops: readonly RouteStop[], startDate: ISODate | null, endDate: ISODate | null): NightsBalance | null {
  if (!startDate || !endDate || endDate < startDate) return null;
  const total = diffDays(startDate, endDate);
  const planned = stops.reduce((sum, stop) => sum + (stop.nights ?? 0), 0);
  return { total, planned, left: total - planned, undecided: stops.filter((stop) => stop.nights === null).length };
}

/**
 * L'étape où l'on dort ce jour-là (le dernier jour du voyage compte pour la dernière étape datée). Nuits pas encore décidées : on y est le
 * jour où l'on arrive ; la suite n'est connue que pour la dernière étape, jusqu'à la fin du voyage (`endDate`).
 */
export function stopOnDay(stops: readonly DatedStop[], day: ISODate, endDate: ISODate | null = null): DatedStop | null {
  let lastDated: DatedStop | null = null;
  for (const stop of stops) {
    if (stop.arrival === null) break;
    if (stop.departure === null) {
      const until = stop.index === stops.length - 1 ? (endDate ?? stop.arrival) : stop.arrival;
      return day >= stop.arrival && day <= until ? stop : null;
    }
    if (day >= stop.arrival && day < stop.departure) return stop;
    lastDated = stop;
  }
  return lastDated && lastDated.departure === day ? lastDated : null;
}

/** Les jours rangés par ville : l'étape où l'on est ce jour-là, sinon `elsewhere` (voyage simple, nuits pas encore décidées). */
export function daysByStop(trip: { destination: string; startDate: ISODate | null; endDate: ISODate | null }, days: readonly ISODate[], elsewhere: string): { name: string; days: ISODate[] }[] {
  const stops = datedStops(parseRoute(trip.destination), trip.startDate);
  const byName = new Map<string, ISODate[]>();
  for (const day of days) {
    const name = stopOnDay(stops, day, trip.endDate)?.name ?? elsewhere;
    byName.set(name, [...(byName.get(name) ?? []), day]);
  }
  return [...byName].map(([name, own]) => ({ name, days: own }));
}

/**
 * La ville à utiliser quand il en faut UNE (activités, transports, météo) : l'étape choisie à la main si elle
 * existe toujours, sinon celle du jour, sinon la première. Une destination simple revient telle quelle.
 */
export function focusStopName(destination: string, startDate: ISODate | null, today: ISODate, chosen?: string | null, endDate: ISODate | null = null): string {
  const stops = parseRoute(destination);
  if (stops.length === 0) return mainDestination(destination);
  if (chosen && stops.some((stop) => stop.name === chosen)) return chosen;
  return stopOnDay(datedStops(stops, startDate), today, endDate)?.name ?? (stops[0] as RouteStop).name;
}

/**
 * Les jours passés dans une ville : ceux de l'étape quand le road trip les donne (arrivée → départ, ou fin du voyage si les nuits ne sont pas
 * décidées), sinon tout le voyage. `null` sans dates de voyage lisibles.
 */
export function stayAt(
  destination: string,
  startDate: ISODate | null,
  endDate: ISODate | null,
  stopName: string,
): { start: ISODate; end: ISODate } | null {
  if (!startDate || !endDate || !isValidISODate(startDate) || !isValidISODate(endDate) || endDate < startDate) return null;
  const stop = datedStops(parseRoute(destination), startDate).find((item) => item.name === stopName);
  if (stop?.arrival && stop.arrival <= endDate) {
    return { start: stop.arrival, end: stop.departure === null || stop.departure > endDate ? endDate : stop.departure };
  }
  return { start: startDate, end: endDate };
}

// ---------------------------------------------------------------------------
// Distances (à vol d'oiseau)
// ---------------------------------------------------------------------------

export interface RouteLeg {
  /** Rang de l'étape de départ ; le tronçon va à l'étape suivante. */
  from: number;
  /** Mètres à vol d'oiseau ; `null` quand l'une des deux étapes n'est pas placée. */
  meters: number | null;
}

export function routeLegs(points: readonly (GeoPoint | null)[]): RouteLeg[] {
  const legs: RouteLeg[] = [];
  for (let index = 0; index + 1 < points.length; index += 1) {
    const a = points[index];
    const b = points[index + 1];
    legs.push({ from: index, meters: a && b ? haversineMeters(a, b) : null });
  }
  return legs;
}

/** Somme des tronçons connus ; `complete` est faux dès qu'il en manque un (le total est alors un minimum). */
export function routeTotal(legs: readonly RouteLeg[]): { meters: number; complete: boolean } {
  return {
    meters: legs.reduce((sum, leg) => sum + (leg.meters ?? 0), 0),
    complete: legs.length > 0 && legs.every((leg) => leg.meters !== null),
  };
}

// ---------------------------------------------------------------------------
// Formulaire
// ---------------------------------------------------------------------------

/** Déplace une étape d'un cran (−1 : plus tôt, +1 : plus tard) ; aux extrémités, rien ne bouge. */
export function moveStop<T>(stops: readonly T[], index: number, step: -1 | 1): T[] {
  const target = index + step;
  if (index < 0 || index >= stops.length || target < 0 || target >= stops.length) return [...stops];
  const next = [...stops];
  [next[index], next[target]] = [next[target] as T, next[index] as T];
  return next;
}

/** Nuits d'une étape après un appui sur − ou + (de « pas décidé » on passe à 1 ; sous 0, on revient à « pas décidé »). */
export function stepNights(nights: number | null, step: -1 | 1): number | null {
  if (nights === null) return step > 0 ? 1 : null;
  const next = nights + step;
  if (next < 0) return null;
  return Math.min(MAX_STOP_NIGHTS, next);
}
