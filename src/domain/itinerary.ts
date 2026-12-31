/**
 * Itinéraire : logique PURE (aucun import React ni Expo), testée dans itinerary.test.ts.
 *
 * L'itinéraire n'a pas de table à lui : une « étape » est un événement du planning (`PlanEvent`)
 * avec son heure et, s'il a été placé, son point GPS. Ce fichier sait :
 * - ranger les étapes par jour et les numéroter ;
 * - mesurer les distances « à vol d'oiseau » ;
 * - calculer la zone de carte qui englobe des points ;
 * - lire des coordonnées tapées ou collées (y compris un lien Plans / Google Maps) ;
 * - fabriquer les liens « Y aller ».
 *
 * RÈGLE privé / partagé : `buildItinerary` ne garde que les étapes que la personne affichée a le droit
 * de voir. Numéros, distances, totaux et zone de carte sont calculés APRÈS ce tri : une étape privée
 * d'un autre participant ne laisse donc aucune trace (ni trou dans la numérotation, ni détour).
 */
import { addDays, diffDays, groupByDay, isValidISODate, zonedDayOf } from './dates';
import { canView } from './permissions';
import type { ID, ISODate, PlanEvent, PlanEventType, Trip } from './types';

// ---------------------------------------------------------------------------
// Points GPS
// ---------------------------------------------------------------------------

/** Un point sur la Terre, en degrés décimaux. */
export interface GeoPoint {
  latitude: number;
  longitude: number;
}

/** Zone de carte : un centre et une étendue en degrés (format attendu par la carte du téléphone). */
export interface MapRegion extends GeoPoint {
  latitudeDelta: number;
  longitudeDelta: number;
}

/** Types qui ont un lieu de départ ET un lieu d'arrivée. */
export function isTransport(type: PlanEventType): boolean {
  return type === 'flight' || type === 'train' || type === 'bus' || type === 'car' || type === 'boat';
}

export function isValidLatitude(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= -180 && value <= 180;
}

/** Arrondi à 6 décimales (environ 10 cm) : largement assez précis, et des nombres courts en base. */
export function roundCoordinate(value: number): number {
  const rounded = Math.round(value * 1e6) / 1e6;
  // Évite le « -0 » qui s'afficherait avec un signe moins.
  return rounded === 0 ? 0 : rounded;
}

/** Fabrique un point si les DEUX valeurs sont de vraies coordonnées ; sinon `null`. */
export function toGeoPoint(latitude: unknown, longitude: unknown): GeoPoint | null {
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) return null;
  return { latitude: roundCoordinate(latitude), longitude: roundCoordinate(longitude) };
}

export function samePoint(a: GeoPoint | null, b: GeoPoint | null): boolean {
  if (!a || !b) return a === b;
  return roundCoordinate(a.latitude) === roundCoordinate(b.latitude) && roundCoordinate(a.longitude) === roundCoordinate(b.longitude);
}

type EventPlace = Pick<PlanEvent, 'type' | 'latitude' | 'longitude' | 'endLatitude' | 'endLongitude'>;

/** Point du lieu (du DÉPART pour un transport), ou `null` si l'étape n'est pas placée. */
export function startPointOf(event: EventPlace): GeoPoint | null {
  return toGeoPoint(event.latitude, event.longitude);
}

/** Point d'arrivée : seulement pour un transport (une activité n'a qu'un lieu). */
export function endPointOf(event: EventPlace): GeoPoint | null {
  if (!isTransport(event.type)) return null;
  return toGeoPoint(event.endLatitude, event.endLongitude);
}

/** Points connus de l'étape, dans l'ordre du trajet (départ puis arrivée). */
export function eventPoints(event: EventPlace): GeoPoint[] {
  return [startPointOf(event), endPointOf(event)].filter((point): point is GeoPoint => point !== null);
}

/**
 * L'étape est-elle « sur la carte » ? Oui dès qu'elle a un point : son lieu (ou départ), ou
 * l'arrivée d'un transport (on peut placer l'arrivée d'un vol avant son départ). Une activité n'a
 * pas d'arrivée : une ancienne arrivée restée en base ne compte pas. Règle UNIQUE, partagée par
 * l'itinéraire et l'écran Hors ligne, qui affichent tous deux « {count} sur la carte ».
 */
export function isPlaced(event: EventPlace): boolean {
  return startPointOf(event) !== null || endPointOf(event) !== null;
}

/** Ce qu'il reste à placer : le lieu, et l'arrivée s'il s'agit d'un transport. */
export function missingPoints(event: EventPlace): { start: boolean; end: boolean } {
  return { start: startPointOf(event) === null, end: isTransport(event.type) && endPointOf(event) === null };
}

// ---------------------------------------------------------------------------
// Distances
// ---------------------------------------------------------------------------

/** Rayon moyen de la Terre, en mètres. */
const EARTH_RADIUS_M = 6_371_008.8;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Distance « à vol d'oiseau » entre deux points, en mètres (formule de haversine). */
export function haversineMeters(a: GeoPoint, b: GeoPoint): number {
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const dLat = lat2 - lat1;
  const dLng = toRadians(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Longueur d'un tracé qui relie les points dans l'ordre. */
export function pathLengthMeters(points: readonly GeoPoint[]): number {
  let total = 0;
  for (let index = 1; index < points.length; index += 1) total += haversineMeters(points[index - 1], points[index]);
  return total;
}

/** Espace fine insécable : sépare les milliers et précède l'unité sans jamais couper la ligne. */
const THIN_SPACE = '\u202f';

function groupThousands(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, THIN_SPACE);
}

/** Distance lisible : « 850 m », « 1,2 km », « 12 km », « 1 105 km ». */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '';
  if (meters < 995) return `${Math.round(meters / 10) * 10}${THIN_SPACE}m`;
  const km = meters / 1000;
  if (km < 9.95) return `${km.toFixed(1).replace('.', ',')}${THIN_SPACE}km`;
  return `${groupThousands(Math.round(km))}${THIN_SPACE}km`;
}

// ---------------------------------------------------------------------------
// Étapes, jour par jour
// ---------------------------------------------------------------------------

export interface ItineraryStep {
  event: PlanEvent;
  /** Numéro de l'étape dans la suite affichée (1, 2, 3…). */
  number: number;
  /** Jour de l'étape, dans SON fuseau (chaîne vide si la date est illisible). */
  day: ISODate;
  /** Point du lieu, ou du départ pour un transport. `null` : pas encore placé. */
  start: GeoPoint | null;
  /** Point d'arrivée (transports seulement). */
  end: GeoPoint | null;
  /** Distance à vol d'oiseau depuis la dernière étape placée avant celle-ci. `null` s'il n'y en a pas. */
  distanceFromPrevious: number | null;
  /** Numéro de l'étape depuis laquelle cette distance est mesurée. */
  previousNumber: number | null;
  /** Longueur du trajet départ → arrivée, quand les deux bouts d'un transport sont placés. */
  legMeters: number | null;
}

/** Une suite d'étapes dans l'ordre des heures, avec son tracé et ses totaux. */
export interface StepSequence {
  steps: ItineraryStep[];
  /** Tous les points dans l'ordre du parcours (départ puis arrivée pour un transport). */
  path: GeoPoint[];
  /** Nombre d'étapes qui ont au moins un point. */
  placedCount: number;
  /** Longueur totale du tracé, à vol d'oiseau. */
  totalMeters: number;
  /** Part de ce total parcourue « à bord » (vol, train…). */
  transportMeters: number;
}

function startMs(event: PlanEvent): number {
  const ms = Date.parse(event.startsAt);
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

/** Du plus tôt au plus tard ; à heure égale, l'ordre d'origine est gardé. */
export function sortByStart(events: readonly PlanEvent[]): PlanEvent[] {
  return events
    .map((event, index) => ({ event, index, ms: startMs(event) }))
    .sort((a, b) => a.ms - b.ms || a.index - b.index)
    .map((entry) => entry.event);
}

/** Numérote des étapes DÉJÀ triées et mesure le chemin qui les relie. */
export function sequenceSteps(events: readonly PlanEvent[]): StepSequence {
  const steps: ItineraryStep[] = [];
  const path: GeoPoint[] = [];
  let placedCount = 0;
  let totalMeters = 0;
  let transportMeters = 0;
  let previous: { point: GeoPoint; number: number } | null = null;

  events.forEach((event, index) => {
    const number = index + 1;
    const start = startPointOf(event);
    const end = endPointOf(event);
    // Par où l'on entre dans l'étape et par où l'on en sort (un seul et même point hors transport).
    const entry = start ?? end;
    const exit = end ?? start;
    let distanceFromPrevious: number | null = null;
    let previousNumber: number | null = null;
    let legMeters: number | null = null;

    // Compteur « sur la carte » : même règle que l'écran Hors ligne (`isPlaced`).
    if (isPlaced(event)) placedCount += 1;
    if (entry && exit) {
      if (previous) {
        distanceFromPrevious = haversineMeters(previous.point, entry);
        previousNumber = previous.number;
        totalMeters += distanceFromPrevious;
      }
      path.push(entry);
      if (start && end) {
        legMeters = haversineMeters(start, end);
        totalMeters += legMeters;
        transportMeters += legMeters;
        path.push(end);
      }
      previous = { point: exit, number };
    }
    const day = zonedDayOf(event.startsAt, event.startTimezone);
    steps.push({ event, number, day, start, end, distanceFromPrevious, previousNumber, legMeters });
  });

  return { steps, path, placedCount, totalMeters, transportMeters };
}

/** `before` / `after` : jour hors des dates du voyage (ex. un vol la veille du départ). */
export type DayKind = 'before' | 'trip' | 'after';

export interface ItineraryDay extends StepSequence {
  day: ISODate;
  kind: DayKind;
  /** 1 pour le premier jour du voyage. `null` hors des dates du voyage. */
  dayNumber: number | null;
}

export interface Itinerary {
  /** Jours du voyage (même vides) et jours qui portent une étape, du plus ancien au plus récent. */
  days: ItineraryDay[];
  /** Tout le voyage d'un seul tenant, numéroté de 1 à N. */
  all: StepSequence;
}

/** Choix du sélecteur de jour : un jour précis ou « Tout le voyage ». */
export type DaySelection = ISODate | 'all';
export const ALL_DAYS = 'all' as const;

/** Au-delà, on ne liste plus les jours vides : le sélecteur deviendrait interminable. */
const MAX_EMPTY_DAYS_LISTED = 60;

type TripDates = Pick<Trip, 'id' | 'startDate' | 'endDate' | 'memberIds'>;

/**
 * Construit l'itinéraire d'un voyage TEL QUE LE VOIT `viewerId`.
 * Seules ses étapes visibles (`canView`) entrent dans le calcul.
 */
export function buildItinerary(events: readonly PlanEvent[], trip: TripDates, viewerId: ID): Itinerary {
  const visible = sortByStart(events.filter((event) => event.tripId === trip.id && canView(event, viewerId, trip)));
  // Chaque étape est rangée au jour qu'il fait dans SON fuseau (un vol de 23:30 reste au jour du départ).
  const grouped = groupByDay(
    visible,
    (event) => event.startsAt,
    (event) => event.startTimezone,
  );
  const byDay = new Map<ISODate, PlanEvent[]>(grouped.map(({ day, items }) => [day, items]));

  const datesValid = isValidISODate(trip.startDate) && isValidISODate(trip.endDate);
  const end = datesValid && trip.endDate >= trip.startDate ? trip.endDate : trip.startDate;
  const listed = new Set<ISODate>(byDay.keys());
  if (datesValid && diffDays(trip.startDate, end) < MAX_EMPTY_DAYS_LISTED) {
    for (let day = trip.startDate; day <= end; day = addDays(day, 1)) listed.add(day);
  }

  const days: ItineraryDay[] = Array.from(listed)
    .sort()
    .map((day) => {
      const kind: DayKind = !datesValid ? 'trip' : day < trip.startDate ? 'before' : day > end ? 'after' : 'trip';
      return {
        day,
        kind,
        dayNumber: datesValid && kind === 'trip' ? diffDays(trip.startDate, day) + 1 : null,
        ...sequenceSteps(byDay.get(day) ?? []),
      };
    });

  // « Tout le voyage » : les mêmes étapes que dans les jours (date lisible), dans l'ordre des instants.
  const dated = new Set(days.flatMap((day) => day.steps.map((step) => step.event.id)));
  return { days, all: sequenceSteps(visible.filter((event) => dated.has(event.id))) };
}

/**
 * Jour ouvert par défaut : aujourd'hui si le voyage est en cours, sinon le premier jour qui a des
 * étapes, sinon le premier jour du voyage. `today` est le jour qu'il fait à destination.
 */
export function defaultDaySelection(itinerary: Itinerary, trip: Pick<Trip, 'startDate' | 'endDate'>, today: ISODate): DaySelection {
  const { days } = itinerary;
  if (days.length === 0) return ALL_DAYS;
  const ongoing = today >= trip.startDate && today <= (trip.endDate < trip.startDate ? trip.startDate : trip.endDate);
  if (ongoing && days.some((day) => day.day === today)) return today;
  const firstWithSteps = days.find((day) => day.steps.length > 0);
  if (firstWithSteps) return firstWithSteps.day;
  return (days.find((day) => day.kind === 'trip') ?? days[0]).day;
}

/** Étapes à afficher pour le choix du sélecteur. Un jour inconnu rend une suite vide. */
export function sequenceFor(itinerary: Itinerary, selection: DaySelection): StepSequence {
  if (selection === ALL_DAYS) return itinerary.all;
  return itinerary.days.find((day) => day.day === selection) ?? sequenceSteps([]);
}

// ---------------------------------------------------------------------------
// Zone de carte
// ---------------------------------------------------------------------------

export interface RegionOptions {
  /** Marge autour des points (1,4 = 20 % de vide de chaque côté). */
  margin?: number;
  /** Étendue minimale en degrés : évite un zoom absurde sur un point seul (0,01° ≈ 1 km). */
  minDelta?: number;
}

/** Ramène une longitude dans l'intervalle -180..180. */
function wrapLongitude(value: number): number {
  const wrapped = ((((value + 180) % 360) + 360) % 360) - 180;
  // 180 et -180 désignent le même méridien : on garde le signe d'origine.
  return wrapped === -180 && value > 0 ? 180 : wrapped;
}

/**
 * Plus petit intervalle de longitudes qui contient tous les points, même à cheval sur la ligne de
 * changement de date (Fidji, Alaska) : on cherche le plus grand « vide » et on prend le reste.
 */
function longitudeSpan(longitudes: readonly number[]): { west: number; span: number } {
  const sorted = [...longitudes].sort((a, b) => a - b);
  let west = sorted[0];
  let span = sorted[sorted.length - 1] - sorted[0];
  for (let index = 1; index < sorted.length; index += 1) {
    // Intervalle qui part de ce point vers l'est et fait le tour jusqu'au point précédent.
    const candidate = 360 - (sorted[index] - sorted[index - 1]);
    if (candidate < span) {
      span = candidate;
      west = sorted[index];
    }
  }
  return { west, span };
}

/**
 * Zone de carte qui englobe tous les points, avec une marge. Un seul point (ou des points confondus)
 * donne une petite zone centrée dessus. `null` s'il n'y a aucun point valable.
 * Pour un transport, passer le départ ET l'arrivée : les deux bouts du trajet restent visibles.
 */
export function regionForPoints(points: readonly GeoPoint[], options: RegionOptions = {}): MapRegion | null {
  const valid = points.filter((point) => isValidLatitude(point.latitude) && isValidLongitude(point.longitude));
  if (valid.length === 0) return null;
  const margin = Math.max(1, options.margin ?? 1.4);
  const minDelta = Math.max(0.0005, options.minDelta ?? 0.01);

  const latitudes = valid.map((point) => point.latitude);
  const south = Math.min(...latitudes);
  const north = Math.max(...latitudes);
  const { west, span } = longitudeSpan(valid.map((point) => point.longitude));

  const latitudeDelta = Math.min(170, Math.max(minDelta, (north - south) * margin));
  const longitudeDelta = Math.min(360, Math.max(minDelta, span * margin));
  // Le centre ne doit pas pousser la zone au-delà des pôles.
  const limit = 90 - latitudeDelta / 2;
  const latitude = Math.max(-limit, Math.min(limit, (south + north) / 2));
  return {
    latitude: roundCoordinate(latitude),
    longitude: roundCoordinate(wrapLongitude(west + span / 2)),
    latitudeDelta,
    longitudeDelta,
  };
}

// ---------------------------------------------------------------------------
// Schéma (tracé sans fond de carte, dessiné par l'app : fonctionne sans réseau)
// ---------------------------------------------------------------------------

export interface SchemaPoint {
  x: number;
  y: number;
}

export interface SchemaBox {
  width: number;
  height: number;
  /** Marge intérieure : place laissée aux pastilles numérotées. */
  padding: number;
}

/**
 * Place des points GPS dans un rectangle, en gardant les proportions du terrain (nord en haut).
 * Un point seul, ou des points confondus, se retrouvent au centre.
 */
export function projectToSchema(points: readonly GeoPoint[], box: SchemaBox, frame: readonly GeoPoint[] = points): SchemaPoint[] {
  if (points.length === 0) return [];
  const centerX = box.width / 2;
  const centerY = box.height / 2;
  // `frame` : les points qui décident du cadrage (par défaut, tous). Les autres sont placés à la
  // même échelle et peuvent tomber hors du dessin (le départ d'un vol à 1 000 km du reste).
  const framing = frame.length > 0 ? frame : points;
  const region = regionForPoints(framing, { margin: 1, minDelta: 0.0005 });
  if (!region) return points.map(() => ({ x: centerX, y: centerY }));

  // Un degré de longitude est plus court qu'un degré de latitude dès qu'on s'éloigne de l'équateur.
  const shrink = Math.max(0.05, Math.cos(toRadians(region.latitude)));
  const flatten = (point: GeoPoint) => ({
    x: wrapLongitude(point.longitude - region.longitude) * shrink,
    y: region.latitude - point.latitude,
  });
  const flat = points.map(flatten);
  const framed = framing.map(flatten);
  const xs = framed.map((point) => point.x);
  const ys = framed.map((point) => point.y);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const midX = (Math.max(...xs) + Math.min(...xs)) / 2;
  const midY = (Math.max(...ys) + Math.min(...ys)) / 2;
  const usableW = Math.max(1, box.width - 2 * box.padding);
  const usableH = Math.max(1, box.height - 2 * box.padding);
  // Un seul lieu dans le cadre : échelle « de quartier » (environ 2 km de large) pour placer le reste.
  const scale =
    spanX < 1e-9 && spanY < 1e-9
      ? usableW / 0.02
      : Math.min(spanX > 1e-9 ? usableW / spanX : Infinity, spanY > 1e-9 ? usableH / spanY : Infinity);
  return flat.map((point) => ({ x: centerX + (point.x - midX) * scale, y: centerY + (point.y - midY) * scale }));
}

/**
 * Écarte les pastilles qui se chevaucheraient (deux lieux à 300 m sur un trajet de 1 000 km) pour que
 * chaque numéro reste lisible. C'est un schéma, pas une carte : on privilégie la lisibilité.
 */
export function spreadSchemaPoints(points: readonly SchemaPoint[], minDistance: number, box: SchemaBox): SchemaPoint[] {
  const result = points.map((point) => ({ ...point }));
  if (result.length < 2 || minDistance <= 0) return result;
  const minX = box.padding;
  const maxX = Math.max(minX, box.width - box.padding);
  const minY = box.padding;
  const maxY = Math.max(minY, box.height - box.padding);

  for (let pass = 0; pass < 60; pass += 1) {
    let moved = false;
    for (let i = 0; i < result.length; i += 1) {
      for (let j = i + 1; j < result.length; j += 1) {
        let dx = result[j].x - result[i].x;
        let dy = result[j].y - result[i].y;
        let distance = Math.hypot(dx, dy);
        if (distance >= minDistance - 0.01) continue;
        if (distance < 0.001) {
          // Points exactement superposés : on choisit une direction fixe, différente pour chaque paire.
          const angle = ((i * 7 + j * 3) % 12) * (Math.PI / 6);
          dx = Math.cos(angle);
          dy = Math.sin(angle);
          distance = 1;
        }
        const push = (minDistance - distance) / 2;
        const ux = dx / distance;
        const uy = dy / distance;
        result[i].x -= ux * push;
        result[i].y -= uy * push;
        result[j].x += ux * push;
        result[j].y += uy * push;
        moved = true;
      }
    }
    for (const point of result) {
      point.x = Math.max(minX, Math.min(maxX, point.x));
      point.y = Math.max(minY, Math.min(maxY, point.y));
    }
    if (!moved) break;
  }
  return result;
}

export interface SchemaScale {
  /** Longueur représentée par la barre d'échelle, en mètres (valeur « ronde » : 100, 200, 500, 1 000…). */
  meters: number;
  /** Longueur de la barre à l'écran. */
  pixels: number;
}

/**
 * Barre d'échelle d'un schéma : une distance ronde (1, 2 ou 5 × 10ⁿ mètres) dont le dessin approche
 * `targetPixels`. `null` si le schéma n'a pas d'échelle (un seul lieu).
 */
export function schemaScale(points: readonly GeoPoint[], drawn: readonly SchemaPoint[], targetPixels: number): SchemaScale | null {
  let best: { meters: number; pixels: number } | null = null;
  for (let index = 1; index < Math.min(points.length, drawn.length); index += 1) {
    const pixels = Math.hypot(drawn[index].x - drawn[0].x, drawn[index].y - drawn[0].y);
    if (pixels > (best?.pixels ?? 1)) best = { meters: haversineMeters(points[0], points[index]), pixels };
  }
  if (!best || best.meters <= 0 || targetPixels <= 0) return null;
  const metersPerPixel = best.meters / best.pixels;
  const wanted = metersPerPixel * targetPixels;
  const magnitude = 10 ** Math.floor(Math.log10(wanted));
  const ratio = wanted / magnitude;
  const meters = (ratio >= 5 ? 5 : ratio >= 2 ? 2 : 1) * magnitude;
  return { meters, pixels: meters / metersPerPixel };
}

// ---------------------------------------------------------------------------
// Lire des coordonnées tapées ou collées
// ---------------------------------------------------------------------------

/** Un nombre, avec point ou virgule décimale. */
const NUMBER = String.raw`\d+(?:[.,]\d+)?`;

function toNumber(text: string): number {
  return Number(text.replace(',', '.'));
}

/** Remplace les caractères « voisins » (apostrophes courbes, moins typographique…) par leur forme simple. */
function normalize(input: string): string {
  return input
    .replace(/[\u00a0\u202f\u2009]/g, ' ')
    .replace(/[−–—]/g, '-')
    .replace(/[’‘′´`]/g, "'")
    .replace(/[”“″]/g, '"')
    .replace(/''/g, '"')
    .replace(/[º˚]/g, '°')
    .trim();
}

function looksLikeLink(text: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:\/\/|geo:|www\.|maps\.)/i.test(text) || /^[\w.-]+\.[a-z]{2,}\/\S*/i.test(text);
}

function pairToPoint(latitude: string, longitude: string): GeoPoint | null {
  return toGeoPoint(toNumber(latitude), toNumber(longitude));
}

/** Coordonnées contenues dans un lien Plans d'Apple, Google Maps ou `geo:`. */
function parseMapLink(raw: string): GeoPoint | null {
  let text = raw;
  try {
    text = decodeURIComponent(raw);
  } catch {
    // Lien mal encodé : on essaie tel quel.
  }
  const pair = String.raw`(-?\d{1,3}(?:\.\d+)?)\s*,\s*\+?(-?\d{1,3}(?:\.\d+)?)`;

  // Google Maps : « !3d…!4d… » est la position exacte du lieu (plus fiable que le centre de la vue).
  const exact = /!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/.exec(text);
  if (exact) {
    const point = pairToPoint(exact[1], exact[2]);
    if (point) return point;
  }
  // Paramètres connus, du plus précis au plus vague.
  for (const name of ['coordinate', 'll', 'q', 'query', 'destination', 'daddr', 'center', 'sll']) {
    const match = new RegExp(String.raw`[?&#]${name}=(?:loc:)?\s*${pair}(?![\d.])`, 'i').exec(text);
    if (match) {
      const point = pairToPoint(match[1], match[2]);
      if (point) return point;
    }
  }
  // Google Maps : « /@41.9028,12.4964,15z » (centre de la vue).
  const at = new RegExp(String.raw`/@${pair}`).exec(text);
  if (at) {
    const point = pairToPoint(at[1], at[2]);
    if (point) return point;
  }
  // « geo:41.9028,12.4964 » et « …/maps/place/41.9028,12.4964 ».
  const loose = new RegExp(String.raw`(?:^geo:|/(?:place|search)/)${pair}(?![\d.])`, 'i').exec(text);
  if (loose) return pairToPoint(loose[1], loose[2]);
  return null;
}

type Axis = 'lat' | 'lng' | null;

interface AngleMatch {
  value: number;
  axis: Axis;
}

function hemisphere(letter: string | undefined): { axis: Axis; sign: number } {
  switch (letter) {
    case 'N':
      return { axis: 'lat', sign: 1 };
    case 'S':
      return { axis: 'lat', sign: -1 };
    case 'E':
      return { axis: 'lng', sign: 1 };
    case 'W':
    case 'O':
      return { axis: 'lng', sign: -1 };
    default:
      return { axis: null, sign: 1 };
  }
}

function toAngle(degrees: string, minutes: string | undefined, seconds: string | undefined, letter: string | undefined): AngleMatch | null {
  const deg = toNumber(degrees);
  const min = minutes === undefined ? 0 : toNumber(minutes);
  const sec = seconds === undefined ? 0 : toNumber(seconds);
  if (![deg, min, sec].every(Number.isFinite) || min >= 60 || sec >= 60) return null;
  const { axis, sign } = hemisphere(letter);
  const negative = deg < 0 || Object.is(deg, -0) || degrees.trim().startsWith('-') || sign < 0;
  const value = Math.abs(deg) + min / 60 + sec / 3600;
  return { value: negative ? -value : value, axis };
}

/**
 * Degrés-minutes-secondes (« 41°54'10.1"N 12°29'47.0"E »), degrés et minutes décimales
 * (« N 41° 54.168' E 12° 29.784' ») ou degrés décimaux avec lettres (« 41,9028° N, 12,4964° E »).
 * « O » vaut « Ouest ». Sans lettre, le premier nombre est la latitude.
 */
function parseAngles(raw: string): GeoPoint | null {
  const text = raw
    .toUpperCase()
    .replace(/\b(?:NORD|NORTH)\b/g, 'N')
    .replace(/\b(?:SUD|SOUTH)\b/g, 'S')
    .replace(/\b(?:EST|EAST)\b/g, 'E')
    .replace(/\b(?:OUEST|WEST)\b/g, 'W');
  const body = String.raw`([-+]?${NUMBER})\s*(°)?\s*(?:(${NUMBER})\s*'\s*)?(?:(${NUMBER})\s*"\s*)?`;
  const lettersFirst = /^[NSEWO]\s*[-+]?\d/.test(text);
  const pattern = lettersFirst
    ? new RegExp(String.raw`([NSEWO])\s*${body}`, 'g')
    : new RegExp(String.raw`${body}([NSEWO])?(?![A-Z])`, 'g');

  const angles: AngleMatch[] = [];
  for (const match of text.matchAll(pattern)) {
    const [letter, degrees, degreeSign, minutes, seconds] = lettersFirst
      ? [match[1], match[2], match[3], match[4], match[5]]
      : [match[5], match[1], match[2], match[3], match[4]];
    // Sans signe « ° » ni lettre, ce n'est qu'un nombre ordinaire : pas une coordonnée de ce format.
    if (!degreeSign && !letter) return null;
    const angle = toAngle(degrees, minutes, seconds, letter);
    if (!angle) return null;
    angles.push(angle);
  }
  if (angles.length !== 2) return null;
  let [first, second] = angles;
  if (first.axis && second.axis && first.axis === second.axis) return null;
  // « 12°29'E 41°54'N » : la longitude est donnée en premier, on remet dans l'ordre.
  if (first.axis === 'lng' || second.axis === 'lat') [first, second] = [second, first];
  return toGeoPoint(first.value, second.value);
}

/** Deux nombres décimaux : « 41.9028, 12.4964 », « 41,9028 12,4964 », « 41,9028, 12,4964 »… */
function parseDecimalPair(raw: string): GeoPoint | null {
  let text = raw
    .replace(/\b(?:latitude|longitude|lat|long|lon|lng)\b\.?\s*[:=]?/gi, ' ')
    .replace(/[()[\]{}]/g, ' ')
    .trim();
  // Dès qu'un point décimal est présent, la virgule ne peut être qu'un séparateur.
  if (text.includes('.')) text = text.replace(/,/g, ' ');
  let parts = text
    .split(/[\s;|/]+/)
    .map((part) => part.replace(/^,+|,+$/g, ''))
    .filter((part) => part.length > 0);
  if (parts.length === 1) {
    const pieces = parts[0].split(',');
    // « 41,12 » : deux nombres entiers ; « 41,9028,12,4964 » : deux nombres à virgule.
    if (pieces.length === 2) parts = pieces;
    else if (pieces.length === 4) parts = [`${pieces[0]},${pieces[1]}`, `${pieces[2]},${pieces[3]}`];
    else return null;
  }
  if (parts.length !== 2) return null;
  const valid = new RegExp(String.raw`^[-+]?${NUMBER}$`);
  if (!parts.every((part) => valid.test(part))) return null;
  return toGeoPoint(toNumber(parts[0]), toNumber(parts[1]));
}

/**
 * Lit des coordonnées saisies ou collées. Formats acceptés :
 * - « 41.9028, 12.4964 » et la virgule décimale française « 41,9028, 12,4964 » ;
 * - degrés-minutes-secondes « 41°54'10"N 12°29'47"E » ;
 * - lien Plans d'Apple ou Google Maps (`?ll=`, `?q=`, `?coordinate=`, `/@lat,lng`, `!3d…!4d…`), `geo:` ;
 * Renvoie `null` si le texte n'est pas compris ou si les valeurs sortent des bornes
 * (latitude -90..90, longitude -180..180). Un lien raccourci (maps.app.goo.gl…) ne contient pas de
 * coordonnées : il n'est pas reconnu.
 */
export function parseCoordinates(input: string): GeoPoint | null {
  if (typeof input !== 'string') return null;
  const text = normalize(input);
  if (!text) return null;
  // Un lien peut être collé avec le nom du lieu devant lui (« Colisée https://maps.apple.com/… »).
  const embedded = /(?:https?:\/\/|geo:)\S+/i.exec(text);
  if (embedded) return parseMapLink(embedded[0]);
  if (looksLikeLink(text)) return parseMapLink(text);
  if (/[°NSEWO]/i.test(text)) {
    const fromAngles = parseAngles(text);
    if (fromAngles) return fromAngles;
  }
  return parseDecimalPair(text);
}

// ---------------------------------------------------------------------------
// Afficher des coordonnées
// ---------------------------------------------------------------------------

/** « 41,89020° N, 12,49220° E » : lisible, à la française. */
export function formatCoordinates(point: GeoPoint): string {
  const part = (value: number, positive: string, negative: string) =>
    `${Math.abs(value).toFixed(5).replace('.', ',')}° ${value < 0 ? negative : positive}`;
  return `${part(point.latitude, 'N', 'S')}, ${part(point.longitude, 'E', 'O')}`;
}

/** « 41.8902, 12.4922 » : forme courte à copier-coller dans une autre app (relue par `parseCoordinates`). */
export function formatCoordinatesPlain(point: GeoPoint): string {
  return `${roundCoordinate(point.latitude)}, ${roundCoordinate(point.longitude)}`;
}

// ---------------------------------------------------------------------------
// Liens « Y aller »
// ---------------------------------------------------------------------------

export type TravelMode = 'walking' | 'driving' | 'transit';
export const TRAVEL_MODES: readonly TravelMode[] = ['walking', 'driving', 'transit'];

/** Écriture d'un point dans une adresse web : « 41.8902,12.4922 ». */
function urlPoint(point: GeoPoint): string {
  return `${roundCoordinate(point.latitude)},${roundCoordinate(point.longitude)}`;
}

/** Où aller : un point, ou une adresse écrite, que l'appli de cartes cherche elle-même. */
const urlPlace = (to: GeoPoint | string): string => (typeof to === 'string' ? encodeURIComponent(to.trim().replace(/\s+/g, ' ')) : urlPoint(to));

/** Lettres attendues par Plans d'Apple : w = à pied, d = en voiture, r = transports. */
const APPLE_FLAGS: Record<TravelMode, string> = { walking: 'w', driving: 'd', transit: 'r' };

/** Plans d'Apple : itinéraire depuis la position actuelle jusqu'au point ou à l'adresse. */
export function appleMapsDirectionsUrl(destination: GeoPoint | string, mode: TravelMode): string {
  return `https://maps.apple.com/?daddr=${urlPlace(destination)}&dirflg=${APPLE_FLAGS[mode]}`;
}

/** Google Maps : itinéraire depuis la position actuelle jusqu'au point ou à l'adresse. */
export function googleMapsDirectionsUrl(destination: GeoPoint | string, mode: TravelMode): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${urlPlace(destination)}&travelmode=${mode}`;
}

/** Plans d'Apple : simple repère sur la carte, avec un nom. */
export function appleMapsPlaceUrl(point: GeoPoint, label = ''): string {
  const name = label.trim();
  return `https://maps.apple.com/?ll=${urlPoint(point)}&q=${encodeURIComponent(name || urlPoint(point))}`;
}

/** Google Maps : simple repère sur la carte. */
export function googleMapsPlaceUrl(point: GeoPoint): string {
  return `https://www.google.com/maps/search/?api=1&query=${urlPoint(point)}`;
}

/** Des mots à chercher dans une VILLE, jamais autour d'un point personnel ; son nom n'est pas répété s'il est déjà tapé. */
function searchIn(words: string, city: string): string {
  const what = words.trim().replace(/\s+/g, ' ');
  const where = city.trim();
  return encodeURIComponent(where && !what.toLowerCase().includes(where.toLowerCase()) ? `${what} ${where}` : what);
}

/** Plans d'Apple : « médecin Annecy ». */
export function appleMapsSearchUrl(words: string, city: string): string {
  return `https://maps.apple.com/?q=${searchIn(words, city)}`;
}

/** Google Maps : « médecin Annecy ». */
export function googleMapsSearchUrl(words: string, city: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${searchIn(words, city)}`;
}

/** Google Maps accepte un départ, une arrivée et 9 étapes intermédiaires dans un lien. */
export const MAX_ROUTE_POINTS = 11;

export interface RouteStops {
  points: GeoPoint[];
  /** Vrai si des étapes ont dû être retirées pour respecter la limite du lien. */
  truncated: boolean;
}

/**
 * Prépare les arrêts d'un lien d'itinéraire : retire les points répétés à la suite (arrivée d'un
 * train = lieu de l'étape suivante) et, au-delà de la limite, garde le départ, l'arrivée et des
 * étapes réparties régulièrement.
 */
export function routeStops(path: readonly GeoPoint[], max: number = MAX_ROUTE_POINTS): RouteStops {
  const points: GeoPoint[] = [];
  for (const point of path) {
    if (points.length === 0 || !samePoint(points[points.length - 1], point)) points.push(point);
  }
  const limit = Math.max(2, Math.floor(max));
  if (points.length <= limit) return { points, truncated: false };
  const kept: GeoPoint[] = [];
  for (let slot = 0; slot < limit; slot += 1) {
    kept.push(points[Math.round((slot * (points.length - 1)) / (limit - 1))]);
  }
  return { points: kept, truncated: true };
}

/** Google Maps : la journée entière, étapes intermédiaires comprises. `null` s'il faut au moins deux points. */
export function googleMapsRouteUrl(path: readonly GeoPoint[], mode: TravelMode): string | null {
  const { points } = routeStops(path);
  if (points.length < 2) return null;
  const middle = points.slice(1, -1);
  const waypoints = middle.length > 0 ? `&waypoints=${middle.map(urlPoint).join('%7C')}` : '';
  return `https://www.google.com/maps/dir/?api=1&origin=${urlPoint(points[0])}&destination=${urlPoint(points[points.length - 1])}${waypoints}&travelmode=${mode}`;
}

/**
 * Plans d'Apple : la journée entière. Les étapes intermédiaires (`waypoint`) sont comprises par
 * Plans depuis iOS 18.4 ; les versions plus anciennes n'affichent que le départ et l'arrivée.
 */
export function appleMapsRouteUrl(path: readonly GeoPoint[], mode: TravelMode): string | null {
  const { points } = routeStops(path);
  if (points.length < 2) return null;
  const waypoints = points
    .slice(1, -1)
    .map((point) => `&waypoint=${urlPoint(point)}`)
    .join('');
  return `https://maps.apple.com/directions?source=${urlPoint(points[0])}&destination=${urlPoint(points[points.length - 1])}${waypoints}&mode=${mode}`;
}

/** Mode proposé d'office pour ouvrir une journée : à pied pour une balade, en voiture au-delà. */
export function suggestedTravelMode(totalMeters: number): TravelMode {
  return totalMeters <= 8000 ? 'walking' : 'driving';
}
