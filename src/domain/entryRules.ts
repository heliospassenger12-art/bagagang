/**
 * Papiers d'entrée d'un pays, pour un voyageur de nationalité FRANÇAISE (dit à l'écran).
 *
 * Données relevées à la main sur les sites officiels (France Diplomatie, Service-Public) :
 * jamais complétées de mémoire. Elles peuvent changer : l'écran affiche toujours la date du relevé,
 * la source officielle et « à vérifier avant de partir ». Liens de demande : sites OFFICIELS seulement.
 */
import { findDestination, type Destination } from './destinations';
import type { GeoPoint } from './itinerary';

/** Pièce acceptée : carte d'identité OU passeport, ou passeport seul. */
export type EntryDocument = 'id-or-passport' | 'passport';

export interface EntryAuthorization {
  /** Nom court (« ETA », « ESTA », « Visa (Algérie) »). Un papier rangé sous ce nom vaut pour ce pays. */
  name: string;
  /** Une phrase : ce que c'est et quand la faire. */
  note: string;
  /** Site où faire la demande, donné par la fiche officielle (https). Absent : la demande se fait à l'ambassade. */
  url?: string;
}

export interface EntryRule {
  document: EntryDocument;
  /** Précisions sur la pièce (validité, cartes refusées…), phrases courtes. */
  notes: readonly string[];
  /** Démarche à faire en ligne AVANT de partir, s'il y en a une. */
  authorization?: EntryAuthorization;
  /** Page officielle d'où vient l'information. */
  source: string;
}

export interface EntryInfo {
  /** Code pays (« GB »). */
  country: string;
  rule: EntryRule;
}

/**
 * Papiers pour la destination tapée, si la ville est connue ET son pays relevé. `null` sinon
 * (ville inconnue, France, pays sans relevé) : l'écran ne montre alors rien.
 */
export function entryInfoFor(
  destinationText: string,
  destinations: readonly Destination[],
  rules: Readonly<Record<string, EntryRule>>,
): EntryInfo | null {
  const destination = findDestination(destinationText, destinations);
  if (!destination) return null;
  const rule = rules[destination.country];
  return rule ? { country: destination.country, rule } : null;
}

/** Outre-mer : code, puis latitudes et longitudes qui l'entourent. L'app range ces villes en « France », mais on n'y entre pas sans pièce d'identité. */
const OVERSEAS: readonly (readonly [string, number, number, number, number])[] = [
  ['GP', 15.8, 16.6, -61.9, -60.9],
  ['MQ', 14.3, 15, -61.3, -60.7],
  ['GF', 2, 6, -54.7, -51.5],
  ['RE', -21.5, -20.8, 55.1, 55.9],
  ['YT', -13.1, -12.5, 44.9, 45.4],
  ['NC', -23, -18, 158, 172.5],
  ['PF', -28, -7.5, -155, -134],
  ['PM', 46.7, 47.2, -56.5, -56.1],
  ['WF', -14.5, -13.1, -178.3, -176],
  ['BL', 17.85, 17.98, -62.95, -62.75],
  ['MF', 18.04, 18.14, -63.17, -62.97],
];

/** Le pays dont les papiers valent pour ce lieu : la Guadeloupe et non « France » pour Pointe-à-Pitre. */
export function entryCountryOf(country: string, point: GeoPoint | null): string {
  if (country !== 'FR' || !point) return country;
  const { latitude, longitude } = point;
  return OVERSEAS.find(([, south, north, west, east]) => latitude >= south && latitude <= north && longitude >= west && longitude <= east)?.[0] ?? country;
}

/** Papiers pour un pays choisi à la main (code « GB »), ou `null` s'il n'a pas de relevé. */
export function entryInfoForCountry(country: string, rules: Readonly<Record<string, EntryRule>>): EntryInfo | null {
  const rule = rules[country];
  return rule ? { country, rule } : null;
}

/** Une démarche en ligne est-elle à faire avant le départ ? */
export function needsAuthorization(info: EntryInfo | null): boolean {
  return Boolean(info?.rule.authorization);
}
