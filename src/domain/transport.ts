/**
 * « Comment se déplacer ici ? » : logique PURE (aucun import React/Expo), testée dans transport.test.ts.
 *
 * - Réglage du voyage : propre véhicule (`own`) → l'app ne propose RIEN ; sinon des idées sur place.
 * - Villes du voyage : la destination, puis les villes des étapes du planning (par leur nom ou leur point GPS).
 * - Arrivées : vols, trains, cars et bateaux du planning qui arrivent dans une ville connue (aéroport, gare, port).
 * - Trajet entre deux étapes : conseils selon la distance (marche, trottinette/vélo, transports, VTC…).
 *
 * Les textes des options (prix, avantages) sont dans le catalogue `src/data/transport/` : prix INDICATIFS.
 */
import { endTimeKnown } from './eventTime';
import type { ISODateTime, PlanEvent, PlanEventType, Trip, TripMobility } from './types';
import { mainDestination, parseRoute } from './roadTrip';

// ---------------------------------------------------------------------------
// Types du catalogue
// ---------------------------------------------------------------------------

/** Point GPS (degrés décimaux). Même forme que `GeoPoint` de l'itinéraire. */
export interface TransportPoint {
  latitude: number;
  longitude: number;
}

/** Type de moyen de transport : détermine l'icône, la famille et les conseils selon la distance. */
export type TransportKind =
  | 'walk'
  | 'metro'
  | 'bus'
  | 'tram'
  | 'transitPass'
  | 'planner'
  | 'train'
  | 'airportTrain'
  | 'airportBus'
  | 'taxi'
  | 'rideHailing'
  | 'carpool'
  | 'coach'
  | 'carRental'
  | 'carSharing'
  | 'scooter'
  | 'bike'
  | 'moped'
  | 'ferry';

export const TRANSPORT_KINDS: readonly TransportKind[] = [
  'walk',
  'metro',
  'bus',
  'tram',
  'transitPass',
  'planner',
  'train',
  'airportTrain',
  'airportBus',
  'taxi',
  'rideHailing',
  'carpool',
  'coach',
  'carRental',
  'carSharing',
  'scooter',
  'bike',
  'moped',
  'ferry',
];

/** Famille affichée comme une section de l'écran. */
export type TransportCategory = 'transit' | 'taxi' | 'micro' | 'walk' | 'car' | 'longDistance' | 'water';

/** Ordre des sections de l'écran (les transports en commun d'abord : les moins chers). */
export const CATEGORY_ORDER: readonly TransportCategory[] = [
  'transit',
  'taxi',
  'micro',
  'walk',
  'car',
  'longDistance',
  'water',
];

export const CATEGORY_OF_KIND: Record<TransportKind, TransportCategory> = {
  walk: 'walk',
  metro: 'transit',
  bus: 'transit',
  tram: 'transit',
  transitPass: 'transit',
  planner: 'transit',
  airportTrain: 'transit',
  airportBus: 'transit',
  train: 'longDistance',
  coach: 'longDistance',
  carpool: 'longDistance',
  taxi: 'taxi',
  rideHailing: 'taxi',
  scooter: 'micro',
  bike: 'micro',
  moped: 'micro',
  carRental: 'car',
  carSharing: 'car',
  ferry: 'water',
};

/** Lieu d'arrivée d'une ville : aéroport, gare ou port. */
export interface TransportHub {
  id: string;
  kind: 'airport' | 'station' | 'port';
  /** Nom affiché : « Aéroport de Rome-Fiumicino ». */
  name: string;
  /** Mots qui le désignent dans un lieu saisi (« fiumicino », « fco »), en minuscules sans accents. */
  aliases: string[];
  point: TransportPoint;
}

/** Une façon de se déplacer, avec de quoi décider et le lien officiel. */
export interface TransportOption {
  id: string;
  kind: TransportKind;
  /** Nom propre : « Leonardo Express », « Uber », « Métro ATAC ». */
  name: string;
  /** Exploitant, s'il diffère du nom : « Trenitalia ». */
  operator?: string;
  /** Une ou deux phrases : à quoi ça sert, ici. */
  summary: string;
  /** Prix INDICATIF (« 14 € par personne »). */
  price?: string;
  /** Durée ou fréquence indicative (« 32 min, sans arrêt »). */
  duration?: string;
  /** Avantages, en quelques mots chacun. */
  pros: string[];
  /** Mise en garde utile (zone interdite, casque obligatoire…). */
  tip?: string;
  /** Site officiel, toujours en https. */
  url: string;
  /** Adresse qui ouvre directement l'app si elle est installée (tentée avant le site). */
  appUrl?: string;
  /** Fiche de l'app officielle dans l'App Store / Google Play (bouton « L'app »). */
  stores?: AppStoreLinks;
  /** Lieux d'arrivée où cette option part (aéroport, gare). Absent : option de la ville. */
  hubs?: string[];
  /** Avec `hubs` : la montrer AUSSI dans la ville (ex. Uber, taxis). Par défaut faux. */
  alsoInCity?: boolean;
}

/** Liens vers la fiche d'une app dans les magasins d'applications. */
export interface AppStoreLinks {
  ios?: string;
  android?: string;
}

/** Réseau de transport en commun d'une ville hors guide détaillé (`src/data/transport/cityTransit.ts`). */
export interface CityTransitNetwork {
  name: string;
  operator?: string;
  modes: ('metro' | 'tram' | 'bus' | 'train' | 'ferry' | 'funicular')[];
  /** Site officiel (https). */
  url: string;
  summary: string;
  apps: (AppStoreLinks & { name: string; role: 'planner' | 'tickets' | 'both' })[];
}

export interface CityTransit {
  key: string;
  city: string;
  /** Noms simplifiés (minuscules, sans accents). */
  aliases: string[];
  /** Hors d'Europe : son pays et son point, pour ne jamais la confondre avec un homonyme (Córdoba, Mérida, Portland). */
  country?: string;
  at?: readonly number[];
  networks: CityTransitNetwork[];
}

/** Lien de magasin à ouvrir sur ce téléphone : App Store sur iPhone, Google Play sur Android, sinon le premier connu. */
export function storeLinkFor(stores: AppStoreLinks | undefined, os: string): string | null {
  if (!stores) return null;
  if (os === 'android') return stores.android ?? stores.ios ?? null;
  return stores.ios ?? stores.android ?? null;
}

/** Des travaux annoncés, avec leurs dates : rien ne s'affiche hors de ces jours. */
export interface TransportWorks {
  id: string;
  from: string;
  until: string;
  title: string;
  text: string;
  url: string;
}

/** Les travaux qui touchent ce voyage (dates « AAAA-MM-JJ », bornes comprises). */
export function worksDuring(city: Pick<TransportCity, 'works'>, start: string, end: string): TransportWorks[] {
  return (city.works ?? []).filter((one) => one.from <= end && one.until >= start);
}

/** Une ville du catalogue des transports. */
export interface TransportCity {
  key: string;
  name: string;
  /** Mots qui la désignent (« rome », « roma »), en minuscules sans accents. */
  aliases: string[];
  center: TransportPoint;
  hubs: TransportHub[];
  options: TransportOption[];
  /** Travaux annoncés, datés. */
  works?: readonly TransportWorks[];
  /** Vrai pour une ville hors catalogue : options génériques (recherche de l'opérateur local). */
  generic?: boolean;
  /** Ce qu'écrit la destination (« Lagos, Portugal ») : sert à retrouver la bonne ville, jamais à la nommer. */
  place?: string;
}

// ---------------------------------------------------------------------------
// Réglage du voyage
// ---------------------------------------------------------------------------

export const TRIP_MOBILITIES: readonly TripMobility[] = ['ideas', 'own'];
export const DEFAULT_MOBILITY: TripMobility = 'ideas';

/** Valeur lue en base : tout ce qui n'est pas `own` redevient `ideas` (la valeur par défaut). */
export function normalizeMobility(value: unknown): TripMobility {
  return value === 'own' ? 'own' : DEFAULT_MOBILITY;
}

/**
 * L'app peut-elle proposer des transports pour ce voyage ? Non si le groupe a choisi
 * « Nous avons notre propre véhicule » : rien ne doit gêner l'expérience.
 */
export function wantsTransportIdeas(trip: Pick<Trip, 'mobility'> | null | undefined): boolean {
  if (!trip) return false;
  return normalizeMobility(trip.mobility) === 'ideas';
}

// ---------------------------------------------------------------------------
// Textes et distances
// ---------------------------------------------------------------------------

/** Minuscules, sans accents, ponctuation remplacée par des espaces : « Rome-Fiumicino (FCO) » → « rome fiumicino fco ». */
export function normalizeTransportText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Vrai si `alias` apparaît comme mot (ou suite de mots) entier dans un texte déjà normalisé. */
function containsWords(normalized: string, alias: string): boolean {
  const needle = normalizeTransportText(alias);
  if (needle === '') return false;
  return ` ${normalized} `.includes(` ${needle} `);
}

const EARTH_RADIUS_M = 6_371_008.8;

/** Distance à vol d'oiseau, en mètres. */
export function distanceMeters(a: TransportPoint, b: TransportPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

function isPoint(latitude: unknown, longitude: unknown): boolean {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  );
}

type EventPoints = Pick<PlanEvent, 'latitude' | 'longitude' | 'endLatitude' | 'endLongitude'>;

function startOf(event: EventPoints): TransportPoint | null {
  return isPoint(event.latitude, event.longitude)
    ? { latitude: event.latitude as number, longitude: event.longitude as number }
    : null;
}

function endOf(event: EventPoints): TransportPoint | null {
  return isPoint(event.endLatitude, event.endLongitude)
    ? { latitude: event.endLatitude as number, longitude: event.endLongitude as number }
    : null;
}

// ---------------------------------------------------------------------------
// Villes
// ---------------------------------------------------------------------------

/** Au-delà, un point n'appartient plus à la ville (Fiumicino est à ~25 km du centre de Rome). */
export const CITY_RADIUS_M = 40_000;
/** Au-delà, un point d'arrivée n'est plus « à » cet aéroport ou cette gare. */
export const HUB_RADIUS_M = 4_000;

/** Ville citée dans un texte (« Rome, Italie », « Gare de Roma Termini »), ou `null`. */
export function cityFromText(text: string, cities: readonly TransportCity[]): TransportCity | null {
  const normalized = normalizeTransportText(text);
  if (normalized === '') return null;
  for (const city of cities) {
    if (city.aliases.some((alias) => containsWords(normalized, alias))) return city;
    if (city.hubs.some((hub) => hub.aliases.some((alias) => containsWords(normalized, alias)))) return city;
  }
  return null;
}

/** Ville la plus proche d'un point, à moins de `CITY_RADIUS_M`, ou `null`. */
export function cityNearPoint(point: TransportPoint, cities: readonly TransportCity[]): TransportCity | null {
  let best: { city: TransportCity; meters: number } | null = null;
  for (const city of cities) {
    // Ville hors catalogue : pas de point connu (son centre vaut 0, 0).
    if (city.generic) continue;
    const candidates = [city.center, ...city.hubs.map((hub) => hub.point)];
    const meters = Math.min(...candidates.map((candidate) => distanceMeters(point, candidate)));
    if (meters <= CITY_RADIUS_M && (!best || meters < best.meters)) best = { city, meters };
  }
  return best?.city ?? null;
}

/** Nom de la ville saisi dans la destination : « Rome, Italie » → « Rome ». Un tiret ne sépare deux villes qu'entre des espaces : « Saint-Malo ». */
export function destinationCityName(destination: string): string {
  // Road trip (« Lisbonne → Porto ») : la première étape.
  const first = mainDestination(destination).split(/[,(/–—]|\s-\s/)[0] ?? '';
  return first.replace(/\s+/g, ' ').trim();
}

type VisitedEvent = Pick<
  PlanEvent,
  'type' | 'location' | 'endLocation' | 'latitude' | 'longitude' | 'endLatitude' | 'endLongitude' | 'startsAt'
>;

/**
 * Villes visitées pendant le voyage, sans doublon : d'abord celle de la destination, puis celles
 * des étapes (dans l'ordre des heures), reconnues par leur nom ou leur point GPS. Une destination
 * hors catalogue donne une ville « générique » (options de recherche de l'opérateur local).
 *
 * `events` : UNIQUEMENT les événements que l'identité affichée a le droit de voir. `isThat` : cette ville du guide est-elle bien celle de
 * la destination (« Paris (Texas) » n'est pas Paris) ?
 */
export function tripTransportCities(
  destination: string,
  events: readonly VisitedEvent[],
  cities: readonly TransportCity[],
  makeGeneric: (name: string, place: string) => TransportCity,
  isThat: (place: string, city: TransportCity) => boolean = () => true,
): TransportCity[] {
  const found: TransportCity[] = [];
  const add = (city: TransportCity | null) => {
    if (city && !found.some((existing) => existing.key === city.key)) found.push(city);
  };
  // Road trip : chaque étape compte, dans l'ordre ; sinon la destination telle quelle.
  const stops = parseRoute(destination).map((stop) => stop.name);
  for (const text of stops.length > 0 ? stops : [destination]) {
    const fromDestination = cityFromText(text, cities);
    if (fromDestination && isThat(text, fromDestination)) add(fromDestination);
    else {
      const name = destinationCityName(text);
      if (name !== '') add({ ...makeGeneric(name, text), place: text });
    }
  }
  const sorted = [...events].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  // Pour un transport, c'est l'ARRIVÉE qui compte (on ne se déplace pas dans la ville qu'on quitte).
  for (const event of sorted) add(eventCity(event, cities));
  return found;
}

/** Ville d'une étape (l'arrivée pour un transport), parmi les villes données, ou `null`. */
export function eventCity(event: VisitedEvent, cities: readonly TransportCity[]): TransportCity | null {
  const transport = isArrivalTransport(event.type);
  const text = transport ? event.endLocation : event.location;
  const point = transport ? endOf(event) : (startOf(event) ?? endOf(event));
  return cityFromText(text, cities) ?? (point ? cityNearPoint(point, cities) : null);
}

// ---------------------------------------------------------------------------
// Arrivées (aéroport, gare, port)
// ---------------------------------------------------------------------------

const ARRIVAL_TYPES: ReadonlySet<PlanEventType> = new Set<PlanEventType>(['flight', 'train', 'bus', 'boat']);

/** Vol, train, car ou bateau : on arrive quelque part où il faudra trouver comment repartir. */
export function isArrivalTransport(type: PlanEventType): boolean {
  return ARRIVAL_TYPES.has(type);
}

/**
 * Lieu d'arrivée cité EN DERNIER dans un titre (« Vol CDG → FCO » → Fiumicino), parmi les lieux des
 * villes données. Sert quand le lieu d'arrivée n'est pas rempli. `null` si aucun n'est cité.
 */
export function lastHubInTitle(
  title: string,
  cities: readonly TransportCity[],
): { city: TransportCity; hub: TransportHub } | null {
  const padded = ` ${normalizeTransportText(title)} `;
  let best: { city: TransportCity; hub: TransportHub; at: number } | null = null;
  for (const city of cities) {
    for (const hub of city.hubs) {
      for (const alias of hub.aliases) {
        const needle = normalizeTransportText(alias);
        if (!needle) continue;
        const at = padded.lastIndexOf(` ${needle} `);
        if (at >= 0 && (!best || at > best.at)) best = { city, hub, at };
      }
    }
  }
  return best ? { city: best.city, hub: best.hub } : null;
}

/** Lieu d'arrivée reconnu dans une ville : par son nom (« FCO »), son point GPS, puis le titre. */
export function hubForArrival(
  event: Pick<PlanEvent, 'endLocation' | 'endLatitude' | 'endLongitude' | 'latitude' | 'longitude'> & { title?: string },
  city: TransportCity,
): TransportHub | null {
  const normalized = normalizeTransportText(event.endLocation);
  const byName = city.hubs.find((hub) => hub.aliases.some((alias) => containsWords(normalized, alias)));
  if (byName) return byName;
  const point = endOf(event);
  if (!point) return event.title ? (lastHubInTitle(event.title, [city])?.hub ?? null) : null;
  let best: { hub: TransportHub; meters: number } | null = null;
  for (const hub of city.hubs) {
    const meters = distanceMeters(point, hub.point);
    if (meters <= HUB_RADIUS_M && (!best || meters < best.meters)) best = { hub, meters };
  }
  return best?.hub ?? null;
}

export interface TransportArrival {
  eventId: string;
  /** Titre de l'événement (« Vol Paris → Rome »). */
  title: string;
  type: PlanEventType;
  /** Heure d'arrivée ; `null` quand on ne la connaît pas (jamais celle du départ à la place). */
  at: ISODateTime | null;
  city: TransportCity;
  /** Aéroport / gare reconnu, ou `null` (on connaît seulement la ville). */
  hub: TransportHub | null;
}

type ArrivalEvent = Pick<
  PlanEvent,
  | 'id'
  | 'type'
  | 'title'
  | 'startsAt'
  | 'startTimezone'
  | 'endsAt'
  | 'endTimezone'
  | 'reminders'
  | 'endLocation'
  | 'latitude'
  | 'longitude'
  | 'endLatitude'
  | 'endLongitude'
>;

/** Ville d'arrivée d'un transport, parmi les villes données (celles du voyage). */
function arrivalCity(event: ArrivalEvent, cities: readonly TransportCity[]): TransportCity | null {
  const byText = cityFromText(event.endLocation, cities);
  if (byText) return byText;
  const point = endOf(event);
  if (point) return cityNearPoint(point, cities);
  // Lieu d'arrivée vide : « Vol MRS → FCO » suffit (dernier aéroport / gare cité dans le titre).
  return lastHubInTitle(event.title, cities)?.city ?? null;
}

/**
 * Arrivées du planning (vols, trains, cars, bateaux) dans une des villes données, dans l'ordre
 * des heures. Une même arrivée (même ville, même aéroport) n'est listée qu'une fois.
 *
 * `events` : UNIQUEMENT les événements que l'identité affichée a le droit de voir.
 */
export function tripArrivals(events: readonly ArrivalEvent[], cities: readonly TransportCity[]): TransportArrival[] {
  const arrivals: TransportArrival[] = [];
  const sorted = [...events].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  for (const event of sorted) {
    if (!isArrivalTransport(event.type)) continue;
    const city = arrivalCity(event, cities);
    if (!city) continue;
    const hub = hubForArrival(event, city);
    const duplicate = arrivals.some((arrival) => arrival.city.key === city.key && arrival.hub?.id === hub?.id);
    if (duplicate) continue;
    arrivals.push({
      eventId: event.id,
      title: event.title,
      type: event.type,
      at: endTimeKnown(event) ? event.endsAt : null,
      city,
      hub,
    });
  }
  return arrivals;
}

// ---------------------------------------------------------------------------
// Options à montrer
// ---------------------------------------------------------------------------

/** Rang d'une famille dans `CATEGORY_ORDER` (sert au tri). */
function categoryRank(kind: TransportKind): number {
  return CATEGORY_ORDER.indexOf(CATEGORY_OF_KIND[kind]);
}

/** Options pour se déplacer DANS la ville (sans les navettes propres à un aéroport). */
export function cityOptions(city: TransportCity): TransportOption[] {
  return city.options.filter((option) => !option.hubs || option.hubs.length === 0 || option.alsoInCity === true);
}

/** Options pour quitter un lieu d'arrivée. */
export interface ArrivalOptions {
  /** Ce qui part de ce lieu : train direct, navettes, taxis à tarif fixe, loueurs de l'aéroport. */
  fromHub: TransportOption[];
  /** Taxis, VTC et location de la ville : marchent aussi depuis l'arrivée. */
  anywhere: TransportOption[];
}

/**
 * Options pour quitter un aéroport / une gare / un port. Sans lieu reconnu (on connaît seulement
 * la ville) : les options d'arrivée de tous les lieux de la ville.
 */
export function arrivalOptions(city: TransportCity, hub: TransportHub | null): ArrivalOptions {
  const fromHub = city.options.filter((option) =>
    hub ? option.hubs?.includes(hub.id) === true : (option.hubs?.length ?? 0) > 0,
  );
  const anywhere = city.options.filter(
    (option) =>
      !fromHub.includes(option) &&
      (!option.hubs || option.hubs.length === 0) &&
      (option.kind === 'taxi' || option.kind === 'rideHailing' || option.kind === 'carRental'),
  );
  return { fromHub, anywhere };
}

export interface OptionSection {
  category: TransportCategory;
  options: TransportOption[];
}

/** Range des options par famille, dans l'ordre de `CATEGORY_ORDER` (sections vides omises). */
export function groupByCategory(options: readonly TransportOption[]): OptionSection[] {
  return CATEGORY_ORDER.map((category) => ({
    category,
    options: options.filter((option) => CATEGORY_OF_KIND[option.kind] === category),
  })).filter((section) => section.options.length > 0);
}

/** Familles présentes, dans l'ordre (pour les filtres de l'écran). */
export function categoriesOf(options: readonly TransportOption[]): TransportCategory[] {
  return groupByCategory(options).map((section) => section.category);
}

// ---------------------------------------------------------------------------
// Trajet entre deux étapes
// ---------------------------------------------------------------------------

/** En dessous : on y va à pied. */
export const WALK_MAX_M = 1_500;
/** En dessous : trottinette, vélo ou quelques stations de métro. */
export const SHORT_MAX_M = 5_000;
/** En dessous : transports en commun ou VTC ; au-delà : train, car, voiture. */
export const CITY_MAX_M = 20_000;

export type LegBand = 'walk' | 'short' | 'city' | 'long';

/** Moyens conseillés pour chaque distance, du plus conseillé au moins conseillé. */
export const LEG_KINDS: Record<LegBand, readonly TransportKind[]> = {
  walk: ['walk', 'bike', 'scooter'],
  short: ['metro', 'tram', 'bus', 'scooter', 'bike', 'moped', 'walk', 'rideHailing', 'taxi'],
  city: ['metro', 'train', 'tram', 'bus', 'rideHailing', 'taxi', 'carSharing', 'moped'],
  long: ['train', 'coach', 'carpool', 'carRental', 'rideHailing', 'taxi'],
};

export function legBand(meters: number): LegBand {
  if (meters < WALK_MAX_M) return 'walk';
  if (meters < SHORT_MAX_M) return 'short';
  if (meters < CITY_MAX_M) return 'city';
  return 'long';
}

/** Vitesse de marche moyenne (≈ 4,8 km/h) et détour moyen des rues par rapport au vol d'oiseau. */
const WALK_METERS_PER_MINUTE = 80;
const STREET_DETOUR = 1.25;

/** Minutes de marche estimées pour une distance à vol d'oiseau (au moins 1). */
export function walkingMinutes(meters: number): number {
  return Math.max(1, Math.round((Math.max(0, meters) * STREET_DETOUR) / WALK_METERS_PER_MINUTE));
}

/**
 * Options conseillées pour un trajet de `meters` dans la ville, triées par pertinence pour cette
 * distance (les familles inutiles — location de voiture pour 800 m — sont écartées).
 */
export function legOptions(city: TransportCity, meters: number): TransportOption[] {
  const kinds = LEG_KINDS[legBand(meters)];
  return cityOptions(city)
    .filter((option) => kinds.includes(option.kind))
    .map((option, index) => ({ option, index, rank: kinds.indexOf(option.kind) }))
    .sort((a, b) => a.rank - b.rank || categoryRank(a.option.kind) - categoryRank(b.option.kind) || a.index - b.index)
    .map((entry) => entry.option);
}

// ---------------------------------------------------------------------------
// Rappels dans l'itinéraire
// ---------------------------------------------------------------------------

/** Ce qu'il faut savoir d'une étape pour proposer « Comment s'y rendre ? ». */
export interface HintStep {
  eventId: string;
  type: PlanEventType;
  /** Distance depuis l'étape placée précédente (à vol d'oiseau), ou `null`. */
  distanceFromPrevious: number | null;
}

/** Étape d'itinéraire (`ItineraryStep`) → ce qu'il faut pour les rappels. */
export function hintStepOf(step: {
  event: Pick<PlanEvent, 'id' | 'type'>;
  distanceFromPrevious: number | null;
}): HintStep {
  return { eventId: step.event.id, type: step.event.type, distanceFromPrevious: step.distanceFromPrevious };
}

export type TransportHint =
  | { kind: 'arrival'; eventId: string }
  | { kind: 'leg'; fromId: string; toId: string; meters: number };

/**
 * Faut-il glisser un lien « Comment se déplacer ? » AVANT l'étape `step` ?
 * - juste après un vol, un train, un car ou un bateau : « Depuis l'arrivée » ;
 * - quand l'étape est à plus de 1,5 km de la précédente : « Trajet de X km ».
 * Rien du tout si le voyage est réglé sur « propre véhicule ».
 */
export function transportHintBefore(
  step: HintStep,
  previous: HintStep | null,
  trip: Pick<Trip, 'mobility'> | null,
): TransportHint | null {
  if (!wantsTransportIdeas(trip) || !previous) return null;
  // On ne conseille pas comment se rendre… à l'avion suivant : le trajet est déjà prévu.
  if (isArrivalTransport(previous.type) && !isArrivalTransport(step.type)) {
    return { kind: 'arrival', eventId: previous.eventId };
  }
  if (step.distanceFromPrevious !== null && step.distanceFromPrevious >= WALK_MAX_M) {
    return { kind: 'leg', fromId: previous.eventId, toId: step.eventId, meters: step.distanceFromPrevious };
  }
  return null;
}

/** Après la DERNIÈRE étape de la liste : seulement si c'est une arrivée (vol, train…). */
export function transportHintAfterLast(last: HintStep | null, trip: Pick<Trip, 'mobility'> | null): TransportHint | null {
  if (!wantsTransportIdeas(trip) || !last || !isArrivalTransport(last.type)) return null;
  return { kind: 'arrival', eventId: last.eventId };
}

// ---------------------------------------------------------------------------
// Liens
// ---------------------------------------------------------------------------

/** Seules les adresses https sont acceptées comme site officiel. */
export function isSafeWebUrl(url: string | null | undefined): url is string {
  return typeof url === 'string' && /^https:\/\/[^\s/]+\.[^\s]+$/i.test(url);
}

/** Adresse d'app (`uber://`) acceptable : un schéma simple, jamais `javascript:` ni `file:`. */
export function isAppUrl(url: string | null | undefined): url is string {
  if (typeof url !== 'string') return false;
  const match = /^([a-z][a-z0-9+.-]*):\/\//i.exec(url);
  if (!match) return false;
  const scheme = match[1].toLowerCase();
  return !['http', 'https', 'javascript', 'file', 'data', 'content'].includes(scheme);
}

/** Adresses à tenter, dans l'ordre : l'app (sauf dans un navigateur), puis le site officiel. */
export function linkCandidates(option: Pick<TransportOption, 'url' | 'appUrl'>, isWeb: boolean): string[] {
  const urls: string[] = [];
  if (!isWeb && isAppUrl(option.appUrl)) urls.push(option.appUrl);
  if (isSafeWebUrl(option.url)) urls.push(option.url);
  return urls;
}
