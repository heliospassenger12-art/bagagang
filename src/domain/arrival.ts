/**
 * « Je suis arrivé » : où l'on arrive (aéroport, pays), quelle langue parler, quel logement rejoindre,
 * et si le 112 (urgences) marche là-bas. Logique pure, sans React.
 */
import { mapAddress } from './addressSearch';
import { airportCodeMatches, airportNear, foldedForAliases, type Airport } from './airportAccess';
import type { GeoPoint } from './itinerary';
import type { ISODateTime, PlanEvent, PlanEventType } from './types';

/** Types d'événement après lesquels on propose « Je suis arrivé ». */
const ARRIVAL_HELP_TYPES: ReadonlySet<PlanEventType> = new Set<PlanEventType>(['flight', 'train', 'boat']);

export function offersArrivalHelp(type: PlanEventType): boolean {
  return ARRIVAL_HELP_TYPES.has(type);
}

/** Heure d'arrivée d'un transport (son départ si l'arrivée n'est pas connue). */
export function arrivalTimeOf(event: Pick<PlanEvent, 'startsAt' | 'endsAt'>): ISODateTime {
  return event.endsAt ?? event.startsAt;
}

/**
 * Aéroport cité EN DERNIER dans un texte (« Vol MRS → FCO » → Rome) : c'est l'arrivée.
 * Code IATA en majuscules ou nom connu ; `null` sinon.
 */
export function lastAirportInText(text: string, airports: readonly Airport[]): Airport | null {
  if (!text) return null;
  let bestAirport: Airport | null = null;
  let bestAt = -1;
  let bestLength = 0;
  // Au même endroit, le nom le plus long gagne (« Milan Linate » : Linate, pas Malpensa).
  const consider = (airport: Airport, at: number, length = 0) => {
    if (at > bestAt || (at === bestAt && length > bestLength)) {
      bestAirport = airport;
      bestAt = at;
      bestLength = length;
    }
  };
  for (const match of airportCodeMatches(text)) {
    const airport = airports.find((item) => item.code === match.code);
    // Positions ramenées à 0..1 : codes (texte brut) et noms (texte simplifié) restent comparables.
    if (airport) consider(airport, match.index / text.length);
  }
  const folded = foldedForAliases(text);
  for (const airport of airports) {
    for (const alias of airport.aliases) {
      const at = folded.lastIndexOf(` ${alias} `);
      if (at >= 0) consider(airport, at / folded.length, alias.length);
    }
  }
  return bestAirport;
}

/** Aéroport d'arrivée d'un vol : point GPS d'arrivée, puis lieu d'arrivée, puis titre. */
export function arrivalAirportOf(
  event: Pick<PlanEvent, 'endLatitude' | 'endLongitude' | 'endLocation' | 'title'>,
  airports: readonly Airport[],
): Airport | null {
  const point =
    typeof event.endLatitude === 'number' && typeof event.endLongitude === 'number'
      ? { latitude: event.endLatitude, longitude: event.endLongitude }
      : null;
  return airportNear(point, airports) ?? lastAirportInText(event.endLocation ?? '', airports) ?? lastAirportInText(event.title, airports);
}

/** Point d'arrivée d'un transport : son point GPS d'arrivée, sinon l'aéroport reconnu. */
export function arrivalPointOf(
  event: Pick<PlanEvent, 'endLatitude' | 'endLongitude'>,
  airport: Airport | null,
): GeoPoint | null {
  if (typeof event.endLatitude === 'number' && typeof event.endLongitude === 'number') {
    return { latitude: event.endLatitude, longitude: event.endLongitude };
  }
  return airport?.point ?? null;
}

// ---------------------------------------------------------------------------
// Langue des phrases utiles
// ---------------------------------------------------------------------------

export type PhraseLanguage =
  | 'en' | 'es' | 'it' | 'pt' | 'de' | 'nl'
  | 'pl' | 'cs' | 'hu' | 'ro' | 'hr' | 'el' | 'tr' | 'sv' | 'da' | 'nb' | 'fi';
export const PHRASE_LANGUAGES: readonly PhraseLanguage[] = [
  'en', 'es', 'it', 'pt', 'de', 'nl', 'pl', 'cs', 'hu', 'ro', 'hr', 'el', 'tr', 'sv', 'da', 'nb', 'fi',
];

const LANGUAGE_OF_COUNTRY: Readonly<Record<string, PhraseLanguage>> = {
  GB: 'en', IE: 'en', US: 'en', CA: 'en', AU: 'en', MT: 'en',
  // Amérique anglophone : Bahamas, Jamaïque, Petites Antilles, Belize, Guyana, Bermudes, Malouines.
  BS: 'en', BB: 'en', BZ: 'en', GY: 'en', JM: 'en', TT: 'en', AG: 'en', DM: 'en', GD: 'en', KN: 'en', LC: 'en', VC: 'en',
  TC: 'en', KY: 'en', VG: 'en', VI: 'en', AI: 'en', MS: 'en', BM: 'en', FK: 'en',
  ES: 'es', MX: 'es', AR: 'es',
  BO: 'es', CL: 'es', CO: 'es', CR: 'es', CU: 'es', DO: 'es', EC: 'es', SV: 'es', GT: 'es', HN: 'es', NI: 'es', PA: 'es', PY: 'es', PE: 'es',
  PR: 'es', UY: 'es', VE: 'es',
  IT: 'it', SM: 'it',
  PT: 'pt', BR: 'pt',
  DE: 'de', AT: 'de', LI: 'de',
  NL: 'nl', SR: 'nl', AW: 'nl', CW: 'nl', BQ: 'nl', SX: 'nl',
  PL: 'pl',
  CZ: 'cs', SK: 'cs', // le slovaque et le tchèque se comprennent
  HU: 'hu',
  RO: 'ro', MD: 'ro',
  HR: 'hr', BA: 'hr', ME: 'hr', RS: 'hr', // langues très proches, écrites en alphabet latin
  GR: 'el', CY: 'el',
  TR: 'tr',
  SE: 'sv', DK: 'da', NO: 'nb', FI: 'fi', GL: 'da',
};

/**
 * Langue des phrases à proposer dans un pays. Pays où l'on parle français (France, Belgique, Suisse
 * romande…) ou pays inconnu : l'anglais, la langue la plus utile en voyage.
 */
export function phraseLanguageFor(country: string | null | undefined): PhraseLanguage {
  return (country && LANGUAGE_OF_COUNTRY[country.toUpperCase()]) || 'en';
}

/** Vrai si l'on parle français sur place : les phrases sont alors facultatives. */
export function speaksFrench(country: string | null | undefined): boolean {
  return ['FR', 'BE', 'CH', 'LU', 'MC', 'GP', 'MQ', 'GF', 'BL', 'MF', 'PM', 'HT'].includes((country ?? '').toUpperCase());
}

// ---------------------------------------------------------------------------
// Urgences
// ---------------------------------------------------------------------------

/**
 * Pays où le 112 répond (numéro d'urgence européen : Union européenne, plus Royaume-Uni, Suisse,
 * Norvège, Islande, Liechtenstein, Monaco, Saint-Marin). Ailleurs, on ne propose pas de numéro.
 */
const EMERGENCY_112: ReadonlySet<string> = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU',
  'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'GB', 'CH', 'NO', 'IS', 'LI', 'MC', 'SM',
]);

export function has112(country: string | null | undefined): boolean {
  return EMERGENCY_112.has((country ?? '').toUpperCase());
}

/** Un numéro et qui répond. 112 et 911 : toutes les urgences ; `text` : s'écrit par SMS, pour qui ne peut pas parler ou entendre. */
export interface EmergencyNumber {
  number: string;
  who: 'all' | 'ambulance' | 'samu' | 'police' | 'fire' | 'rescue' | 'text';
}

const ONLY_112: readonly EmergencyNumber[] = [{ number: '112', who: 'all' }];
const ONLY_911: readonly EmergencyNumber[] = [{ number: '911', who: 'all' }];
const FRENCH: readonly EmergencyNumber[] = [
  ...ONLY_112,
  { number: '15', who: 'samu' },
  { number: '17', who: 'police' },
  { number: '18', who: 'fire' },
  { number: '114', who: 'text' },
];
const three = (ambulance: string, police: string, fire: string): readonly EmergencyNumber[] => [
  { number: ambulance, who: 'ambulance' },
  { number: police, who: 'police' },
  { number: fire, who: 'fire' },
];

/**
 * Amérique : seulement là où deux sources indépendantes donnent le même numéro (liste des numéros d'urgence de Wikipédia et guide du pays sur
 * Wikivoyage, lus le 01/01/2027). Ailleurs, rien : un mauvais numéro serait pire que pas de numéro.
 */
const AMERICA: Readonly<Record<string, readonly EmergencyNumber[]>> = {
  US: ONLY_911, PR: ONLY_911, VI: ONLY_911, CA: ONLY_911, MX: ONLY_911, CR: ONLY_911, PE: ONLY_911, UY: ONLY_911, KY: ONLY_911, TC: ONLY_911,
  BR: three('192', '190', '193'),
  CL: three('131', '133', '132'),
  CU: three('104', '106', '105'),
  TT: three('811', '999', '990'),
  JM: [{ number: '110', who: 'rescue' }, { number: '119', who: 'police' }],
};

/** La France d'outre-mer d'Amérique : les numéros de la France. */
const FRENCH_LANDS: ReadonlySet<string> = new Set(['FR', 'GP', 'MQ', 'GF', 'PM', 'BL', 'MF']);

/** Numéros d'urgence à montrer dans ce pays (France : service-public.gouv.fr et masecurite.interieur.gouv.fr, lus le 30/12/2026). */
export function emergencyNumbers(country: string | null | undefined): readonly EmergencyNumber[] {
  const code = (country ?? '').toUpperCase();
  if (FRENCH_LANDS.has(code)) return FRENCH;
  return AMERICA[code] ?? (has112(code) ? ONLY_112 : []);
}

/** Les numéros d'un voyage dont on ne sait pas précisément où l'on est : seulement s'ils sont les mêmes dans tous ses pays. */
export function sharedEmergencyNumbers(countries: readonly string[]): readonly EmergencyNumber[] {
  const [first = [], ...others] = countries.map(emergencyNumbers);
  return first.filter(({ number, who }) => who === 'all' && others.every((list) => list.some((item) => item.number === number)));
}

// ---------------------------------------------------------------------------
// Logement à rejoindre
// ---------------------------------------------------------------------------

type LodgingEvent = Pick<PlanEvent, 'id' | 'type' | 'title' | 'location' | 'startsAt' | 'endsAt' | 'latitude' | 'longitude'>;

/** On sait y aller : le logement est placé sur la carte, ou son adresse est écrite (elle suffit à l'appli de cartes). */
export function canReachLodging(event: LodgingEvent): boolean {
  return event.type === 'lodging' && ((typeof event.latitude === 'number' && typeof event.longitude === 'number') || mapAddress(event.location) !== '');
}

/** Logement à rejoindre en arrivant : celui où l'on dort au moment de l'arrivée, sinon le prochain à commencer. `events` : seulement ceux que l'on voit. */
export function lodgingAfter<T extends LodgingEvent>(events: readonly T[], arrivalAt: ISODateTime): T | null {
  const arrival = Date.parse(arrivalAt);
  const stays = events
    .filter((event) => event.type === 'lodging')
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  // Arrivée le jour J : un logement qui commence le même jour (avant ou après l'atterrissage) compte.
  const sameDayMs = 24 * 60 * 60 * 1000;
  return (
    stays.find((event) => {
      const start = Date.parse(event.startsAt);
      const end = Date.parse(event.endsAt ?? event.startsAt);
      return start - sameDayMs <= arrival && arrival <= Math.max(end, start + sameDayMs);
    }) ??
    stays.find((event) => Date.parse(event.startsAt) >= arrival) ??
    null
  );
}
