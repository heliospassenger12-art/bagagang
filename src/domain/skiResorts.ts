/**
 * Stations de ski d'Europe et d'Amérique : liste relevée sur Wikidata (fichiers générés `src/data/ski/resorts*.ts`).
 * Partie PURE (testée dans skiResorts.test.ts) : décodage, recherche par nom, recherches web.
 *
 * L'app ne connaît d'une station que des faits stables : nom, pays, point GPS, altitude et site
 * officiel. JAMAIS de prix (forfait, logement), d'enneigement ni de nombre de pistes : ils changent
 * chaque saison et aucune source libre ne les donne. L'app renvoie vers le site officiel de la
 * station ou vers une recherche web neutre.
 */
import { destinationCityPart, normalizeDestination, type Destination } from './destinations';
import type { ISODate, TimeZone } from './types';

/**
 * Une ligne du fichier généré, écrite court pour ne pas alourdir l'app :
 * fiche Wikidata, nom, pays (ISO), latitude, longitude, altitude basse, altitude haute (0 = inconnue),
 * notoriété (nombre de langues de Wikipédia), site officiel, article Wikipédia fr, autres noms (« a|b »).
 */
export type SkiResortRow = readonly [
  id: string,
  name: string,
  country: string,
  latitude: number,
  longitude: number,
  low: number,
  high: number,
  fame: number,
  website: string,
  wikipedia: string,
  aliases: string,
];

export interface SkiResort {
  /** Fiche Wikidata (« Q12345 ») : identifiant stable. */
  id: string;
  name: string;
  /** Code pays ISO à 2 lettres. */
  country: string;
  latitude: number;
  longitude: number;
  /** Altitude en mètres : la seule connue, ou le bas du domaine. `null` si Wikidata ne la donne pas. */
  low: number | null;
  /** Haut du domaine, quand Wikidata donne deux altitudes. */
  high: number | null;
  /** Nombre de langues de Wikipédia qui en parlent : sert à trier, rien d'autre. */
  fame: number;
  /** Site officiel (Wikidata), en https. */
  website: string | null;
  /** Article Wikipédia en français, s'il existe. */
  wikipedia: string | null;
  aliases: readonly string[];
  /** Son fuseau, quand ce n'est pas celui que l'app donne au pays (États-Unis, Canada). */
  timezone?: TimeZone;
}

const HTTPS = /^https:\/\/[^\s"'<>]+$/;

export function decodeSkiResort(row: SkiResortRow): SkiResort {
  const [id, name, country, latitude, longitude, low, high, fame, website, wikipedia, aliases] = row;
  return {
    id,
    name,
    country,
    latitude,
    longitude,
    low: low > 0 ? low : null,
    high: high > low && low > 0 ? high : null,
    fame,
    // Un lien qui n'est pas en https n'est jamais ouvert.
    website: HTTPS.test(website) ? website : null,
    wikipedia: wikipedia || null,
    aliases: aliases ? aliases.split('|') : [],
  };
}

/** Clé de destination d'une station (« ski-Q12345 ») : la distingue d'une ville. */
export function skiDestinationKey(resort: Pick<SkiResort, 'id'>): string {
  return `ski-${resort.id}`;
}

export function isSkiDestinationKey(key: string): boolean {
  return key.startsWith('ski-');
}

/** Une station vue comme une destination de voyage : son pays règle fuseau, devise et papiers. */
export function skiResortAsDestination(resort: SkiResort): Destination {
  const { name, country, aliases, timezone } = resort;
  return { key: skiDestinationKey(resort), name, country, aliases, ...(timezone ? { timezone } : null) };
}

function namesOf(resort: SkiResort): string[] {
  return [resort.name, ...resort.aliases].map(normalizeDestination);
}

/** Les plus connues d'abord, puis l'ordre alphabétique. */
function byFame(a: SkiResort, b: SkiResort): number {
  return b.fame - a.fame || a.name.localeCompare(b.name, 'fr');
}

/**
 * La station qui porte EXACTEMENT ce nom (« val thorens », « Val Thorens, France »), sinon `null`.
 * Road trip : la première étape. Deux stations du même nom : la plus connue.
 */
export function findSkiResort(text: string, resorts: readonly SkiResort[]): SkiResort | null {
  const needle = destinationCityPart(text);
  if (!needle) return null;
  const found = resorts.filter((resort) => namesOf(resort).includes(needle));
  return found.sort(byFame)[0] ?? null;
}

/**
 * Propositions pendant la saisie (3 lettres au moins) : les stations dont un nom COMMENCE par le
 * texte, puis celles dont un mot commence par lui ; les plus connues d'abord.
 */
export function searchSkiResorts(text: string, resorts: readonly SkiResort[], limit = 4): SkiResort[] {
  const needle = destinationCityPart(text);
  if (needle.length < 3) return [];
  const starts: SkiResort[] = [];
  const words: SkiResort[] = [];
  for (const resort of resorts) {
    const names = namesOf(resort);
    if (names.includes(needle)) continue;
    if (names.some((name) => name.startsWith(needle))) starts.push(resort);
    else if (names.some((name) => name.split(' ').some((word) => word.startsWith(needle)))) words.push(resort);
  }
  return [...starts.sort(byFame), ...words.sort(byFame)].slice(0, limit);
}

/** Les `limit` stations les plus connues (globe vu de loin). */
export function topSkiResorts(resorts: readonly SkiResort[], limit: number): SkiResort[] {
  return [...resorts].sort(byFame).slice(0, limit);
}

/**
 * Saison de ski d'un jour : « 2026-2027 » de juillet 2026 à juin 2027 (les tarifs d'un hiver sont
 * publiés à l'automne). Au sud de l'équateur (Chili, Argentine), l'hiver tient dans une année : « 2027 ».
 * Sert aux recherches web, jamais à annoncer une date d'ouverture.
 */
export function skiSeason(day: ISODate, latitude = 45): string {
  const year = Number(day.slice(0, 4));
  const month = Number(day.slice(5, 7));
  if (!Number.isFinite(year) || !Number.isFinite(month)) return '';
  if (latitude < 0) return String(month >= 11 ? year + 1 : year);
  const start = month >= 7 ? year : year - 1;
  return `${start}-${start + 1}`;
}

/**
 * Repère BagaGang (pas un fait sur la station) : un séjour en station qui commence entre décembre
 * et avril (entre juin et septembre au sud) est sans doute un séjour au ski. Sert seulement à proposer le type de voyage « Ski ».
 */
export function isSkiSeason(day: ISODate, latitude = 45): boolean {
  const month = Number(day.slice(5, 7));
  if (latitude < 0) return month >= 6 && month <= 9;
  return month === 12 || (month >= 1 && month <= 4);
}

/** Ce que l'app ne sait pas d'une station et qu'elle envoie chercher sur le web. */
export type SkiSearch = 'passes' | 'pistes' | 'snow' | 'lodging';
export const SKI_SEARCHES: readonly SkiSearch[] = ['passes', 'pistes', 'snow', 'lodging'];

const SEARCH_WORDS: Record<SkiSearch, string> = {
  passes: 'forfait ski tarifs',
  pistes: 'plan des pistes',
  snow: 'enneigement bulletin neige',
  lodging: 'logement location',
};

/**
 * Recherche web neutre : le sujet, le nom de la station et, pour les prix, la saison.
 * Rien sur la personne ni sur le groupe.
 */
export function skiSearchQuery(kind: SkiSearch, resort: Pick<SkiResort, 'name' | 'latitude'>, day: ISODate | null): string {
  const season = day && (kind === 'passes' || kind === 'lodging') ? skiSeason(day, resort.latitude) : '';
  return `${SEARCH_WORDS[kind]} ${resort.name} ${season}`.replace(/\s+/g, ' ').trim();
}

/** « 1 850 m » ou « 1 100 – 3 230 m » : seulement ce que Wikidata donne. */
export function skiAltitudes(resort: Pick<SkiResort, 'low' | 'high'>): { low: number; high: number | null } | null {
  if (resort.low === null) return null;
  return { low: resort.low, high: resort.high };
}
