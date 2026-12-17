/**
 * « Aller à l'aéroport » : logique PURE (aucun import React ni Expo), testée dans airportAccess.test.ts.
 *
 * Tout ce qui est calculé ici est une ESTIMATION, affichée comme telle (« ≈ ») et toujours modifiable :
 * - distance par la route ≈ distance à vol d'oiseau × 1,3 (les routes ne vont pas tout droit) ;
 * - durée ≈ cette distance à une vitesse moyenne (plus lente en ville), plus quelques minutes ;
 * - essence = distance × consommation de la voiture × prix du litre (saisis par la personne) ;
 * - péages = une FOURCHETTE (on ne sait pas quelle part du trajet est sur autoroute payante) ;
 * - parking = nombre de jours × prix par jour (prix indicatif à vérifier sur le site de l'aéroport) ;
 * - taxi = prise en charge + prix au kilomètre (ordre de grandeur des tarifs français de jour).
 * Aucun prix n'est présenté comme exact : un calculateur officiel ou le site de l'aéroport font foi.
 */
import { haversineMeters, type GeoPoint } from './itinerary';
import type { ISODate, ISODateTime, PlanEvent } from './types';

// ---------------------------------------------------------------------------
// Aéroports
// ---------------------------------------------------------------------------

export interface Airport {
  /** Code IATA (« MRS »). */
  code: string;
  /** Nom court affiché (« Marseille Provence »). */
  name: string;
  /** Mots qui le désignent dans un lieu saisi (sans accents, en minuscules). */
  aliases: string[];
  /** Pays, code ISO à 2 lettres (« FR », « IT »). */
  country: string;
  point: GeoPoint;
}

/** Un point à moins de cette distance d'un aéroport est « à l'aéroport ». */
export const AIRPORT_RADIUS_M = 6_000;

/** Texte simplifié pour comparer : minuscules, sans accents, ponctuation remplacée par des espaces. */
export function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Aéroport le plus proche d'un point, à moins de `AIRPORT_RADIUS_M`, ou `null`. */
export function airportNear(point: GeoPoint | null, airports: readonly Airport[]): Airport | null {
  if (!point) return null;
  let best: { airport: Airport; meters: number } | null = null;
  for (const airport of airports) {
    const meters = haversineMeters(point, airport.point);
    if (meters <= AIRPORT_RADIUS_M && (!best || meters < best.meters)) best = { airport, meters };
  }
  return best?.airport ?? null;
}

/**
 * Aéroport cité dans un texte : son code IATA en MAJUSCULES (« vol MRS → FCO ») ou l'un de ses noms
 * (« Aéroport de Marseille »). Le premier cité l'emporte (c'est le départ). `null` sinon.
 */
/**
 * Codes de 3 lettres en majuscules d'un texte. Un texte « crié » (un mot de 4 majuscules ou plus,
 * ex. « LA VIE EN ROSE ») n'en donne aucun : « VIE », « LUX » y seraient des mots, pas des aéroports.
 */
export function airportCodeMatches(text: string): { code: string; index: number }[] {
  if (/\b[A-Z]{4,}\b/.test(text)) return [];
  return [...text.matchAll(/\b[A-Z]{3}\b/g)].map((match) => ({ code: match[0], index: match.index ?? 0 }));
}

/**
 * Lieux qui commencent comme une ville d'aéroport sans en être une (« Porto-Vecchio » n'est pas Porto).
 * Retirés du texte simplifié avant la recherche des noms.
 */
const HOMONYM_PLACES = ['porto vecchio', 'porto venere', 'porto pollo'];

/** Texte simplifié, encadré d'espaces, sans les lieux homonymes : prêt pour chercher ` alias `. */
export function foldedForAliases(text: string): string {
  let folded = ` ${foldText(text)} `;
  for (const place of HOMONYM_PLACES) folded = folded.split(` ${place} `).join(` ${'_'.repeat(place.length)} `);
  return folded;
}

export function airportInText(text: string, airports: readonly Airport[]): Airport | null {
  if (!text) return null;
  let best: { airport: Airport; index: number; length?: number } | null = null;
  const codes = airportCodeMatches(text).map((match) => match.code);
  for (const code of codes) {
    const airport = airports.find((item) => item.code === code);
    const index = text.indexOf(code);
    if (airport && (!best || index < best.index)) best = { airport, index };
  }
  const folded = foldedForAliases(text);
  for (const airport of airports) {
    for (const alias of airport.aliases) {
      const index = folded.indexOf(` ${alias} `);
      // Les noms comptent après les codes : on compare sur le texte simplifié, de longueur proche.
      // Au même endroit, le nom le plus long gagne (« Milan Linate » : Linate, pas Malpensa).
      const longer = !!best && index === best.index && best.length !== undefined && alias.length > best.length;
      if (index >= 0 && (!best || index < best.index || longer)) best = { airport, index, length: alias.length };
    }
  }
  return best?.airport ?? null;
}

/**
 * Aéroport de départ d'un vol : d'abord son point GPS de départ, puis son lieu de départ, son titre
 * et sa référence. `null` si rien ne permet de le savoir (l'écran le fait alors choisir).
 */
export function departureAirportOf(
  event: Pick<PlanEvent, 'latitude' | 'longitude' | 'location' | 'title'>,
  airports: readonly Airport[],
): Airport | null {
  const point =
    typeof event.latitude === 'number' && typeof event.longitude === 'number'
      ? { latitude: event.latitude, longitude: event.longitude }
      : null;
  return airportNear(point, airports) ?? airportInText(event.location ?? '', airports) ?? airportInText(event.title, airports);
}

// ---------------------------------------------------------------------------
// Trajet et coûts
// ---------------------------------------------------------------------------

export type AccessMode = 'car' | 'dropoff' | 'taxi' | 'transit';
export const ACCESS_MODES: readonly AccessMode[] = ['car', 'dropoff', 'taxi', 'transit'];

/** Les routes ne vont pas tout droit : distance par la route ≈ vol d'oiseau × 1,3. */
export const ROAD_FACTOR = 1.3;
/** Péages : ordre de grandeur d'une autoroute française payante, voiture (classe 1), en centimes par km. */
export const TOLL_MINOR_PER_KM = 10;
/** Taxi : ordre de grandeur des tarifs français de jour, en centimes. */
export const TAXI_PICKUP_MINOR = 450;
export const TAXI_MINOR_PER_KM = 210;

/** Réglages par défaut proposés (tous modifiables à l'écran). */
export const DEFAULT_CONSUMPTION_L100 = 6.5;
export const DEFAULT_FUEL_PRICE_MINOR = 180;
export const DEFAULT_PARKING_DAY_MINOR = 1500;
/** Arriver à l'aéroport ce temps avant le décollage (choix proposés, en minutes). */
export const AIRPORT_BUFFERS = [90, 120, 180] as const;
export const DEFAULT_AIRPORT_BUFFER = 120;
/** Avance au port avant un bateau (ferry avec voiture : l'embarquement ferme souvent plus tôt, voir le billet). */
export const PORT_BUFFERS = [30, 60, 90] as const;
export const DEFAULT_PORT_BUFFER = 60;
/** Du parking au terminal (navette, marche) : on prévoit ce temps en plus en voiture. */
export const PARKING_TRANSFER_MIN = 15;

export interface RoadEstimate {
  /** Distance par la route, arrondie au km (au moins 1). */
  km: number;
  /** Durée en voiture, arrondie à 5 minutes (au moins 5). */
  minutes: number;
}

/** Distance et durée en voiture entre deux points (estimation). */
export function estimateRoad(from: GeoPoint, to: GeoPoint): RoadEstimate {
  const km = Math.max(1, Math.round((haversineMeters(from, to) / 1000) * ROAD_FACTOR));
  // En ville on roule lentement ; au-delà, surtout sur voie rapide.
  const speedKmh = km <= 15 ? 35 : km <= 40 ? 60 : 85;
  const raw = (km / speedKmh) * 60 + 10;
  return { km, minutes: Math.max(5, Math.round(raw / 5) * 5) };
}

/** Essence pour `km` kilomètres, en centimes. */
export function fuelCostMinor(km: number, consumptionL100: number, pricePerLitreMinor: number): number {
  if (!(km > 0) || !(consumptionL100 > 0) || !(pricePerLitreMinor > 0)) return 0;
  return Math.round((km * consumptionL100 * pricePerLitreMinor) / 100);
}

export interface MinorRange {
  min: number;
  max: number;
}

/**
 * Péages pour `km` kilomètres : fourchette entre « la moitié du trajet sur autoroute payante » et
 * « tout le trajet ». Un court trajet (moins de 20 km) se fait presque toujours sans péage.
 */
export function tollRangeMinor(km: number): MinorRange {
  if (!(km >= 20)) return { min: 0, max: 0 };
  const full = Math.round(km * TOLL_MINOR_PER_KM);
  return { min: Math.round(full / 2 / 50) * 50, max: Math.round(full / 50) * 50 };
}

/** Taxi pour `km` kilomètres, en centimes (arrondi à l'euro). */
export function taxiCostMinor(km: number): number {
  if (!(km > 0)) return 0;
  return Math.round((TAXI_PICKUP_MINOR + km * TAXI_MINOR_PER_KM) / 100) * 100;
}

/** Jours de parking entre le jour du départ et le jour du retour, comptés tous les deux (au moins 1). */
export function parkingDays(departureDay: ISODate, returnDay: ISODate | null): number {
  if (!returnDay) return 1;
  const days = Math.round((Date.parse(`${returnDay}T00:00:00Z`) - Date.parse(`${departureDay}T00:00:00Z`)) / 86_400_000) + 1;
  return Number.isFinite(days) ? Math.max(1, days) : 1;
}

export interface AccessSettings {
  mode: AccessMode;
  /** Minutes d'avance à l'aéroport avant le décollage. */
  bufferMinutes: number;
  consumptionL100: number;
  fuelPriceMinor: number;
  parkingDays: number;
  parkingDayMinor: number;
}

export interface AccessPlan {
  road: RoadEstimate;
  /** Heure conseillée pour partir (UTC). */
  leaveAt: ISODateTime;
  /** Arrivée prévue à l'aéroport (UTC). */
  arriveAt: ISODateTime;
  /** Coûts estimés en centimes ; `null` = rien à estimer pour ce mode (transports : à voir dans Plans). */
  fuelMinor: number | null;
  tolls: MinorRange | null;
  parkingMinor: number | null;
  taxiMinor: number | null;
  /** Total estimé (péages comptés au milieu de la fourchette) ; `null` pour les transports. */
  totalMinor: number | null;
}

/**
 * Plan complet pour rejoindre l'aéroport (ou le port d'un bateau) avant `takeoffAt`.
 * - voiture : aller + retour (on revient chercher la voiture), péages dans les deux sens, parking ;
 * - « on me dépose » : la personne qui conduit fait l'aller-retour deux fois (dépose et retour) ;
 * - taxi : un trajet ;
 * - transports : durée par la route + 30 minutes de marge (attentes, correspondances), coût à voir.
 */
export function planAccess(
  from: GeoPoint,
  airport: Pick<Airport, 'point'>,
  takeoffAt: ISODateTime,
  settings: AccessSettings,
): AccessPlan {
  const road = estimateRoad(from, airport.point);
  const travel =
    settings.mode === 'car'
      ? road.minutes + PARKING_TRANSFER_MIN
      : settings.mode === 'transit'
        ? road.minutes + 30
        : road.minutes;
  const arrive = Date.parse(takeoffAt) - settings.bufferMinutes * 60_000;
  const leave = arrive - travel * 60_000;
  const legs = settings.mode === 'car' ? 2 : settings.mode === 'dropoff' ? 4 : 0;
  const fuelMinor = legs > 0 ? fuelCostMinor(road.km * legs, settings.consumptionL100, settings.fuelPriceMinor) : null;
  const oneWayTolls = tollRangeMinor(road.km);
  const tolls = legs > 0 ? { min: oneWayTolls.min * legs, max: oneWayTolls.max * legs } : null;
  const parkingMinor = settings.mode === 'car' ? Math.max(1, settings.parkingDays) * Math.max(0, settings.parkingDayMinor) : null;
  const taxiMinor = settings.mode === 'taxi' ? taxiCostMinor(road.km) : null;
  const totalMinor =
    settings.mode === 'transit'
      ? null
      : (fuelMinor ?? 0) + (tolls ? Math.round((tolls.min + tolls.max) / 2) : 0) + (parkingMinor ?? 0) + (taxiMinor ?? 0);
  return {
    road,
    leaveAt: new Date(leave).toISOString(),
    arriveAt: new Date(arrive).toISOString(),
    fuelMinor,
    tolls,
    parkingMinor,
    taxiMinor,
    totalMinor,
  };
}
