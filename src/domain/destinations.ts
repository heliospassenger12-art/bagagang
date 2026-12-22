/**
 * Destinations reconnues au moment de créer un voyage (« Où allez-vous ? »).
 *
 * Pendant la saisie, l'app propose les villes qu'elle connaît ; une ville reconnue règle d'office le
 * fuseau et la devise du voyage, et branche les données déjà prêtes (transports, aéroport, activités).
 * Une ville inconnue n'empêche RIEN : on garde le texte tapé, et on règle le reste à la main.
 * Aucune donnée inventée ici : nom de ville, pays, fuseau officiel et monnaie du pays.
 */
import { mainDestination } from './roadTrip';
import type { CurrencyCode, TimeZone } from './types';

export interface DestinationCountry {
  /** Nom du pays en français (« Croatie »). */
  name: string;
  /** Fuseau de la capitale (nom IANA). */
  timezone: TimeZone;
  /** Monnaie du pays, si l'app la connaît (sinon on ne touche pas à la devise choisie). */
  currency?: CurrencyCode;
}

export interface Destination {
  /** Identifiant stable (« split »). */
  key: string;
  /** Nom affiché et enregistré dans le voyage (« Split »). */
  name: string;
  /** Code pays ISO à 2 lettres (« HR »). */
  country: string;
  /** Autres façons d'écrire la ville (langue locale, anglais). */
  aliases?: readonly string[];
  /** Fuseau propre à la ville quand il diffère de celui du pays (îles, grands pays). */
  timezone?: TimeZone;
}

/** Minuscules, sans accents ni ponctuation : « Düsseldorf » → « dusseldorf ». */
export function normalizeDestination(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`\-_.()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function namesOf(destination: Destination): string[] {
  return [destination.name, ...(destination.aliases ?? [])].map(normalizeDestination);
}

/**
 * Ce que la personne a tapé, sans le pays ajouté après une virgule (« Split, Croatie » → « split »).
 * Road trip (« Lisbonne → Porto ») : la première étape.
 */
export function destinationCityPart(text: string): string {
  return normalizeDestination(mainDestination(text).split(',')[0] ?? '');
}

/**
 * La destination qui correspond EXACTEMENT au texte (nom ou autre écriture), sinon `null`.
 * « split », « Split, Croatie » et « SPLIT » trouvent Split ; « Spl » ne trouve rien.
 */
export function findDestination(text: string, list: readonly Destination[]): Destination | null {
  const needle = destinationCityPart(text);
  if (!needle) return null;
  return list.find((destination) => namesOf(destination).includes(needle)) ?? null;
}

/**
 * Propositions pendant la saisie (2 lettres au moins) : d'abord les villes dont un nom COMMENCE
 * par le texte, puis celles dont un mot commence par lui (« york » → New York). Ordre alphabétique
 * dans chaque groupe, sans doublon. Rien quand le texte est déjà exactement une ville connue.
 */
export function searchDestinations(text: string, list: readonly Destination[], limit = 5): Destination[] {
  const needle = destinationCityPart(text);
  if (needle.length < 2 || findDestination(text, list)) return [];
  const starts: Destination[] = [];
  const words: Destination[] = [];
  for (const destination of list) {
    const names = namesOf(destination);
    if (names.some((name) => name.startsWith(needle))) starts.push(destination);
    else if (names.some((name) => name.split(' ').some((word) => word.startsWith(needle)))) words.push(destination);
  }
  const byName = (a: Destination, b: Destination) => a.name.localeCompare(b.name, 'fr');
  return [...starts.sort(byName), ...words.sort(byName)].slice(0, limit);
}

/** « Split, Croatie » (ou le nom seul si le pays est inconnu). */
export function destinationLabel(destination: Destination, countries: Readonly<Record<string, DestinationCountry>>): string {
  const country = countries[destination.country];
  return country ? `${destination.name}, ${country.name}` : destination.name;
}

/** Fuseau et devise à régler d'office pour une ville reconnue (`currency` absent : on n'y touche pas). */
export function destinationDefaults(
  destination: Destination,
  countries: Readonly<Record<string, DestinationCountry>>,
): { timezone: TimeZone | null; currency: CurrencyCode | null } {
  const country = countries[destination.country];
  return {
    timezone: destination.timezone ?? country?.timezone ?? null,
    currency: country?.currency ?? null,
  };
}
