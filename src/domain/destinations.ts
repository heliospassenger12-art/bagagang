/**
 * Destinations reconnues au moment de créer un voyage (« Où allez-vous ? »).
 *
 * Pendant la saisie, l'app propose les villes, régions et pays qu'elle connaît ; une destination reconnue règle d'office le
 * fuseau et la devise du voyage, et branche les données déjà prêtes (transports, aéroport, activités).
 * Une destination inconnue n'empêche RIEN : on garde le texte tapé, et on règle le reste à la main.
 * Ce qui précise un nom est respecté : « Lagos, Portugal » et « Strasbourg (Canada) » ne sont pas les plus connues des deux.
 * Aucune donnée inventée ici : nom, pays, fuseau officiel et monnaie du pays.
 */
import type { GeoPoint } from './itinerary';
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
  /** Une grande ville de France porte le même nom : écrit seul, il la désigne ; celle-ci se trouve avec son pays (« Valence, Espagne »). */
  frenchFirst?: true;
}

/** Ce qu'on tape à la place d'une ville : région, département, île, pays, parc (`src/data/zones.ts`). */
export interface Zone extends Destination {
  kind: 'country' | 'region' | 'department' | 'island' | 'place';
  /** « en Bretagne », « au Japon », « sur l'île de Ré ». */
  at: string;
  /** Un seul point : la ville où l'on va le plus souvent, ou le lieu lui-même (`town` vide). */
  point: GeoPoint;
  town: string;
  /** Sa zone des tops : « FR:Bretagne », « IT ». */
  area?: string;
  /** Proposée après les autres : département, pays où l'on part peu. */
  minor?: true;
}

export const isZone = (destination: Destination): destination is Zone => 'kind' in destination;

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

const known = new WeakMap<Destination, readonly string[]>();

/** Ses noms simplifiés, le sien d'abord. Gardés : la même liste est relue à chaque lettre tapée. */
export function namesOf(destination: Destination): readonly string[] {
  const before = known.get(destination);
  if (before) return before;
  const names = [destination.name, ...(destination.aliases ?? [])].map(normalizeDestination);
  known.set(destination, names);
  return names;
}

/**
 * Ce que la personne a tapé, sans le pays ajouté après une virgule (« Split, Croatie » → « split »).
 * Road trip (« Lisbonne → Porto ») : la première étape.
 */
export function destinationCityPart(text: string): string {
  return normalizeDestination(mainDestination(text).split(',')[0] ?? '');
}

// ---------------------------------------------------------------------------
// Ce qui est tapé : un nom, et ce qui le précise
// ---------------------------------------------------------------------------

/** Le pays d'une précision (« Portugal », « Texas », « Drôme »), `null` quand ce n'en est pas une. */
export type CountryOf = (hint: string) => string | null;

export interface PlaceQuery {
  /** Le nom cherché : « lagos ». */
  name: string;
  /** Entre parenthèses, « faro » ; '' sinon. */
  inside: string;
  /** Après une virgule, « portugal ». */
  after: readonly string[];
}

/** Outre-mer : ces villes sont rangées en France, avec ou sans leur propre code de pays. */
const OVERSEAS = new Set(['FR', 'BL', 'GF', 'GP', 'MF', 'MQ', 'NC', 'PF', 'PM', 'RE', 'WF', 'YT']);
export const sameCountry = (a: string, b: string): boolean => a === b || (OVERSEAS.has(a) && OVERSEAS.has(b));

/** « la réunion » et « réunion », « l'italie » et « italie » : le petit mot de devant ne compte pas. */
export const withoutArticle = (name: string): string => name.replace(/^(?:le|la|les|l) (?=\S)/, '');

function readQuery(text: string): PlaceQuery {
  const [first = '', ...after] = mainDestination(text).split(',');
  const [, name, inside] = /^(.*\S)\s*\(([^()]*)\)\s*$/.exec(first) ?? [];
  return {
    name: normalizeDestination(name ?? first),
    inside: normalizeDestination(inside ?? ''),
    after: after.map(normalizeDestination).filter(Boolean),
  };
}

/**
 * Les façons de lire un texte, la plus fidèle d'abord : tel quel, puis avec un pays collé au bout (« Lagos Portugal »), puis sans la
 * préposition (« en Corse »).
 */
export function placeQueries(text: string, countryOf: CountryOf = () => null): PlaceQuery[] {
  const query = readQuery(text);
  const queries = [query];
  const words = query.name.split(' ');
  for (let count = 1; count <= 3 && count < words.length && queries.length === 1; count += 1) {
    const hint = words.slice(-count).join(' ');
    if (countryOf(hint)) queries.push({ ...query, name: words.slice(0, -count).join(' '), after: [hint, ...query.after] });
  }
  const bare = query.name.replace(/^(?:en|au|aux|a|dans|sur) (?=\S)/, '');
  return bare === query.name ? queries : [...queries, { ...query, name: bare }];
}

/** Comme tout le monde les appelle : « Rio » n'est pas le village de Grèce, ni « Vegas » celui de Cuba (essai du 01/01/2027). */
const EVERYDAY: Readonly<Record<string, string>> = {
  rio: 'rio de janeiro',
  vegas: 'las vegas',
  cdmx: 'mexico',
  philly: 'philadelphie',
  'washington dc': 'washington',
  'salvador de bahia': 'salvador',
  saigon: 'ho chi minh ville',
  'ho chi minh': 'ho chi minh ville',
  hcm: 'ho chi minh ville',
  hcmc: 'ho chi minh ville',
  hochiminh: 'ho chi minh ville',
  hongkong: 'hong kong',
  hk: 'hong kong',
  bkk: 'bangkok',
  kl: 'kuala lumpur',
  taipeh: 'taipei',
  xian: 'xi an',
  jogja: 'yogyakarta',
  jogjakarta: 'yogyakarta',
  alula: 'al ula',
};

/** « st malo » → « saint malo » : les abréviations d'une adresse et les petits noms, écrits en entier. */
export const spelledOut = (name: string): string =>
  EVERYDAY[name] ?? name.replace(/(^| )(st|ste|mt)(?= \S)/g, (_, before: string, short: string) => `${before}${{ st: 'saint', ste: 'sainte', mt: 'mont' }[short] ?? short}`);

/** `true` : la précision dit bien ce pays ou cette région ; `false` : elle en dit un autre ; `null` : elle ne dit rien de connu. */
export function agrees(hint: string, country: string, region: string, countryOf: CountryOf): boolean | null {
  if (region && withoutArticle(normalizeDestination(region)) === withoutArticle(hint)) return true;
  const said = countryOf(hint);
  return said === null ? null : sameCountry(said, country);
}

/**
 * La destination qui correspond EXACTEMENT au texte (nom ou autre écriture), sinon `null`.
 * « split », « Split, Croatie » et « SPLIT » trouvent Split ; « Spl » ne trouve rien. Avec `countryOf`, « Valence (Drôme) » n'est pas
 * celle d'Espagne ; après une virgule, un mot inconnu ne gêne pas (« Lyon, chez Mamie »).
 */
export function findDestination(text: string, list: readonly Destination[], countryOf?: CountryOf): Destination | null {
  if (!countryOf) {
    const needle = destinationCityPart(text);
    return needle ? (list.find((destination) => namesOf(destination).includes(needle)) ?? null) : null;
  }
  for (const { name, inside, after } of placeQueries(text, countryOf)) {
    if (!name) continue;
    const full = spelledOut(name);
    const bare = withoutArticle(full);
    const fits = ({ country }: Destination) =>
      (!inside || agrees(inside, country, '', countryOf) === true) && after.every((hint) => agrees(hint, country, '', countryOf) !== false);
    // « Valence » seul est en France ; « Valencia » et « Valence, Espagne » sont bien en Espagne.
    const said = ({ country }: Destination) => [inside, ...after].some((hint) => hint !== '' && agrees(hint, country, '', countryOf) === true);
    const called = (one: Destination, written: string) => {
      const index = namesOf(one).indexOf(written);
      return index > 0 || (index === 0 && (!one.frenchFirst || said(one)));
    };
    const found =
      list.find((one) => fits(one) && called(one, name)) ??
      list.find((one) => fits(one) && called(one, full)) ??
      // L'article se dit devant une région ou un pays (« la Bretagne », « l'Italie »), pas devant une ville.
      list.find((one) => isZone(one) && fits(one) && namesOf(one).some((other) => withoutArticle(other) === bare));
    if (found) return found;
  }
  return null;
}

/** Fautes de frappe entre deux mots (lettre en trop, oubliée, changée ou deux lettres inversées), au plus `max` ; sinon `max + 1`. */
export function typoDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before: number[] = [];
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1];
      let cost = Math.min((row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1, (row[j - 1] ?? 0) + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cost = Math.min(cost, (before[j - 2] ?? 0) + 1);
      next.push(cost);
    }
    if (Math.min(...next) > max) return max + 1;
    before = row;
    row = next;
  }
  return row[b.length] ?? max + 1;
}

/** Ce qui ressemble à une faute : une lettre dès cinq, deux dès neuf, et la première lettre est toujours bonne. */
export function looksLike(typed: string, name: string): number | null {
  const max = typed.length >= 9 ? 2 : typed.length >= 5 ? 1 : 0;
  if (max === 0 || typed[0] !== name[0]) return null;
  const distance = typoDistance(typed, name, max);
  return distance <= max ? distance : null;
}

/** « la bret », « en cor », « les alp » : le petit mot tapé devant va avec cette région. */
const LEAD = /^(les?|la|l|en|aux?|a|dans les?|dans la|dans l|sur la|sur le|sur l) (?=\S\S)/;
function goesWith(word: string, { at }: Zone): boolean {
  const said = normalizeDestination(at);
  if (word === 'le') return /^(au|dans le) /.test(said);
  if (word === 'les') return /^(aux|dans les) /.test(said);
  if (word === 'la' || word === 'l') return /^(en|a|sur la|sur l|dans la|dans l) /.test(said);
  return said.startsWith(`${word} `);
}

/** Dans chaque groupe : les départements et les pays où l'on part peu après les autres, puis le nom le plus court. */
const byName = (a: Destination, b: Destination) =>
  Number(isZone(a) && a.minor === true) - Number(isZone(b) && b.minor === true) || a.name.length - b.name.length || a.name.localeCompare(b.name, 'fr');

/**
 * Propositions pendant la saisie (2 lettres au moins) : d'abord les noms qui COMMENCENT par le texte, puis les autres écritures, puis
 * ceux dont un mot commence par lui (« york » → New York). Le texte est déjà exactement une destination connue : seulement ses homonymes
 * (« Grenade » : celle des Antilles). Quand rien ne commence ainsi, une faute de frappe est rattrapée (« Marseile » → Marseille).
 */
export function searchDestinations(text: string, list: readonly Destination[], limit = 5, countryOf?: CountryOf): Destination[] {
  const typed = readQuery(text).name;
  if (typed.length < 2) return [];
  const exact = findDestination(text, list, countryOf);
  if (exact && !(isZone(exact) && exact.minor)) {
    const name = withoutArticle(namesOf(exact)[0] ?? '');
    return list.filter((one) => one !== exact && withoutArticle(namesOf(one)[0] ?? '') === name).slice(0, limit);
  }
  const needle = spelledOut(typed);
  const lead = LEAD.exec(typed)?.[1];
  const rest = lead ? needle.slice(lead.length + 1) : '';
  const ranks: Destination[][] = [[], [], []];
  for (const destination of list) {
    if (destination === exact) continue;
    const [own = '', ...others] = namesOf(destination);
    if (own.startsWith(needle) || own.startsWith(typed) || withoutArticle(own).startsWith(needle)) ranks[0]?.push(destination);
    else if (others.some((name) => name.startsWith(needle) || name.startsWith(typed))) ranks[1]?.push(destination);
    else if (lead && isZone(destination) && withoutArticle(own).startsWith(rest) && goesWith(lead, destination)) ranks[1]?.push(destination);
    else if ([own, ...others].some((name) => name.split(' ').some((word) => word.startsWith(needle)))) ranks[2]?.push(destination);
  }
  const found = ranks.flatMap((rank) => rank.sort(byName));
  if (found.length > 0 || exact) return found.slice(0, limit);
  return list
    .flatMap((destination) => {
      const distances = namesOf(destination).flatMap((name) => looksLike(needle, name) ?? []);
      return distances.length > 0 ? [{ destination, distance: Math.min(...distances) }] : [];
    })
    .sort((a, b) => a.distance - b.distance || byName(a.destination, b.destination))
    .slice(0, limit)
    .map(({ destination }) => destination);
}

/** « Split, Croatie » ; le nom seul pour un pays (« Italie »), s'il le dit déjà (« Strasbourg (Canada) ») ou quand le pays est inconnu. */
export function destinationLabel(destination: Destination, countries: Readonly<Record<string, DestinationCountry>>): string {
  const country = countries[destination.country];
  return country && country.name !== destination.name && !destination.name.endsWith(`(${country.name})`) ? `${destination.name}, ${country.name}` : destination.name;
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
