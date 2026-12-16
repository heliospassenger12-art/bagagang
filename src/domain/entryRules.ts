/**
 * Papiers d'entrée d'un pays, pour un voyageur de nationalité FRANÇAISE (dit à l'écran).
 *
 * Données relevées à la main sur les sites officiels (France Diplomatie, Service-Public) :
 * jamais complétées de mémoire. Elles peuvent changer : l'écran affiche toujours la date du relevé,
 * la source officielle et « à vérifier avant de partir ». Liens de demande : sites OFFICIELS seulement.
 */
import { findDestination, type Destination } from './destinations';

/** Pièce acceptée : carte d'identité OU passeport, ou passeport seul. */
export type EntryDocument = 'id-or-passport' | 'passport';

export interface EntryAuthorization {
  /** Nom court (« ETA », « ESTA »). */
  name: string;
  /** Une phrase : ce que c'est et quand la faire. */
  note: string;
  /** Site OFFICIEL où faire la demande (https). */
  url: string;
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

/** Papiers pour un pays choisi à la main (code « GB »), ou `null` s'il n'a pas de relevé. */
export function entryInfoForCountry(country: string, rules: Readonly<Record<string, EntryRule>>): EntryInfo | null {
  const rule = rules[country];
  return rule ? { country, rule } : null;
}

/** Code pays de la destination tapée, si la ville est connue (« Londres » → « GB »). */
export function destinationCountry(destinationText: string, destinations: readonly Destination[]): string | null {
  return findDestination(destinationText, destinations)?.country ?? null;
}

/** Une démarche en ligne est-elle à faire avant le départ ? */
export function needsAuthorization(info: EntryInfo | null): boolean {
  return Boolean(info?.rule.authorization);
}
