/**
 * Placer une adresse écrite à la main : ce que l'on demande au service d'adresses de l'État (Géoplateforme, IGN), et ce que l'on croit de
 * sa réponse. Logique PURE ; la demande elle-même est dans `services/addressSearch.ts`.
 *
 * Il ne reçoit que l'adresse : ni le code de la porte, ni l'étage, ni « chez Malik », ni téléphone. Et il répond toujours quelque chose (« Résidence des
 * Cimes » → « Allée des Mélèzes ») : on ne garde qu'un endroit dont le NOM et la VILLE étaient écrits. Mieux vaut « introuvable » qu'une
 * épingle au mauvais endroit.
 */
import { looksLike, normalizeDestination } from './destinations';
import { toGeoPoint, type GeoPoint } from './itinerary';

/** Les pays où ce service connaît les rues (essayé le 31/12/2026) : la France et ses outre-mer. */
const COVERED: ReadonlySet<string> = new Set(['FR', 'GP', 'MQ', 'GF', 'RE', 'YT', 'PM', 'PF', 'NC']);
export const knowsAddressesOf = (country: string | null | undefined): boolean => COVERED.has(country ?? '');

export interface AddressQuestion {
  /** Ce qui part, et rien d'autre. */
  text: string;
  /** Une rue, ou un lieu qui a un nom (gare, camping, musée…) : le service les range à part. */
  index: 'address' | 'poi';
}

export interface FoundAddress {
  point: GeoPoint;
  /** Comme le service l'écrit : « 10 Rue de la République 69001 Lyon ». */
  label: string;
  /** Le numéro, ou le lieu lui-même. `false` : seulement la rue, au milieu. */
  exact: boolean;
}

/** Longueur que le service accepte (le champ « Lieu » en a 120). */
export const MOST_TEXT = 200;
/** On ne lit pas plus de réponses que l'on n'en a demandé. */
export const MOST_ANSWERS = 5;

export const STREET =
  /\b(?:rue|r|avenue|av|ave|boulevard|bd|bld|blvd|bvd|chemin|impasse|imp|allees?|all|place|pl|placette|quai|route|rte|cours|square|sq|passage|lotissement|hameau|lieu ?dit|montee|faubourg|fbg|fg|voie|sentier|sente|cite|promenade|esplanade|traverse|venelle|ruelle|rond point|parvis|chaussee|corniche|carrefour|rampe)\b/;
export const NAMED_PLACE =
  /\b(?:gare|halte|aeroport|aerodrome|port|embarcadere|camping|hotel|auberge|refuge|gite|chalet|residence|domaine|village|villages|center parcs?|parc|musee|stade|arena|zenith|palais|chateau|abbaye|cathedrale|basilique|eglise|theatre|opera|cinema|zoo|aquarium|hopital|mairie|plage|lac|col|station|telepherique|piscine|thermes|universite)\b/;
const POSTCODE = /\b\d{5}\b/;

/** Un mot entier, accents compris : pour `\b`, « Hôtel » et « Châtel » contiennent le mot « tel ». */
const wholeWord = (inside: string, after = ''): RegExp => new RegExp(`(?<![\\p{L}\\d])(?:${inside})(?![\\p{L}\\d])${after}`, 'giu');

/** Ce qui ne sert qu'une fois devant l'immeuble. Écrit au milieu de l'adresse, il en est retiré ; seul entre deux virgules, il n'est pas gardé. */
const INSIDE: readonly RegExp[] = [
  // « code 4512B », « digicode : 12A34 » : jusqu'à la virgule, on ne sait pas où il finit.
  wholeWord('(?:digi)?codes?|interphone|sonnette|sonner|wi-?fi|t[ée]l(?:[ée]phone)?|cl[ée]s?|clefs?', '.*$'),
  wholeWord('rez[- ]de[- ]chauss[ée]e|rdc'),
  wholeWord('\\d{1,2}\\s*(?:er|[èe]re|[èe]me|nde?|[èe])?\\s*[ée]tage|[ée]tage\\s*\\d{1,2}', '(?:\\s+(?:[àa]\\s+)?(?:gauche|droite|face))?'),
  wholeWord("(?:porte|\\d{1,2}\\s*(?:er|[èe]me|nde?|[èe]))\\s+(?:[àa]\\s+)?(?:gauche|droite|(?:d['’]?\\s?en )?face)"),
  wholeWord('(?:appartement|appart|appt|apt|porte|b[âa]timent|b[âa]t|escalier|esc|chambre)\\.?\\s*(?:n°|no?\\.?)?\\s*(?:\\d{1,4}\\s?[a-z]?|[a-z]\\d{0,3})', "(?!['’])"),
  // Un numéro de téléphone, une adresse e-mail, un lien.
  /\+\d[\d\s.()/-]{7,}\d|\b(?:00\d{2}|0)[\s./-]?\d(?:[\s./-]?\d{2}){4}\b/g,
  /\S+@\S+|\bhttps?:\S+/gi,
];

/** Juste avant « chez », ces mots en font un vrai nom : « route de Chez Dufour », « Hôtel Chez Swann ». */
const NAMED = /^(?:route|rte|chemin|rue|impasse|allee|hameau|dit|lieu ?dit|sentier|voie|montee|hotel|auberge|refuge|gite|camping|restaurant)$/;

/** « Chez Malik Benali 12 rue des Lilas » : le nom s'arrête au premier chiffre, ou au mot « rue ». */
function withoutHost(part: string): string {
  const all = part.split(' ');
  const at = all.findIndex((word) => /^chez$/i.test(word));
  if (at < 0) return part;
  const before = all.slice(0, at).filter((word) => !/^(?:de|du|des)$/i.test(word));
  if (NAMED.test(normalizeDestination(before[before.length - 1] ?? ''))) return part;
  const next = all.findIndex((word, i) => i > at && (/\d/.test(word) || STREET.test(normalizeDestination(word))));
  return [...all.slice(0, at), ...(next < 0 ? [] : all.slice(next))].join(' ');
}

/** Le texte coupé aux virgules, sans ce qui ne sert qu'une fois devant l'immeuble ni le nom de qui y habite. */
export const usefulParts = (text: string): string[] =>
  text
    .slice(0, MOST_TEXT)
    .split(/[,;\n\r\t]+|\s[-–—·|]\s/)
    .map((part) => withoutHost(INSIDE.reduce((kept, pattern) => kept.replace(pattern, ' '), part).replace(/\s+/g, ' ').trim()))
    .filter((part) => part !== '' && !/^(?:mme|mlle|mr|m\.|madame|monsieur|mademoiselle|famille)\s/i.test(part));

/** L'adresse à donner à l'appli de cartes ou à un chauffeur, dans tous les pays : telle qu'écrite, mais ni le code de la porte, ni l'étage, ni « chez Malik ». */
export const mapAddress = (text: string): string =>
  usefulParts(text)
    .filter((part) => /[\p{L}\d]/u.test(part))
    .join(', ');

export const words = (text: string): string[] =>
  normalizeDestination(text)
    .split(/[^a-z0-9]+/)
    .map((word) => (word === 'st' ? 'saint' : word === 'ste' ? 'sainte' : word))
    .filter(Boolean);

/** Petits mots : ni la rue ni la ville ne se reconnaît à eux. */
const SMALL: ReadonlySet<string> = new Set(['le', 'la', 'les', 'l', 'de', 'du', 'des', 'd', 'a', 'au', 'aux', 'en', 'et', 'sur', 'sous', 'lez', 'bis', 'ter', 'quater']);
/** Dans un nom de rue, on les oublie souvent : « rue Frébault » est la rue du Général Frébault. */
const TITLES: ReadonlySet<string> = new Set(['general', 'docteur', 'dr', 'president', 'marechal', 'colonel', 'commandant', 'capitaine', 'lieutenant', 'amiral', 'professeur', 'abbe', 'monseigneur', 'sergent']);

/** La ville est-elle écrite dans ce texte ? */
export function namesTown(text: string, town: string): boolean {
  const asked = new Set(words(text));
  const all = words(town);
  const strong = all.filter((word) => !SMALL.has(word) && !/^\d|^arrondissement$/.test(word));
  const needed = strong.length > 0 ? strong : all;
  return needed.length > 0 && needed.every((word) => asked.has(word));
}

/**
 * Ce que l'on peut demander, ou `null` : rien là-dedans ne ressemble à une adresse (« Appart de Léo »), et rien ne part.
 * `town` : la ville du voyage ce jour-là, pour la reconnaître quand elle est écrite seule entre deux virgules.
 */
export function askedAddress(text: string, town: string | null = null): AddressQuestion | null {
  const parts = usefulParts(text);
  const said = parts.map(normalizeDestination);
  const street = said.findIndex((part) => STREET.test(part));
  const index = street >= 0 ? 'address' : 'poi';
  const at = street >= 0 ? street : said.findIndex((part) => NAMED_PLACE.test(part));
  // Un seul code postal, de préférence avec sa ville : cinq chiffres seuls, c'est peut-être le code de la porte.
  const coded = said.flatMap((part, i) => (POSTCODE.test(part) ? [i] : []));
  const postcode = coded.includes(at) ? at : (coded.find((i) => /[a-z]/.test(said[i] ?? '')) ?? coded[0]);
  const isTown = (part: string) => town !== null && namesTown(part, town);
  // « 74000 Annecy » : la ville est dite. Ce qui suit encore est un nom de personne.
  const townSaid = parts.some(isTown) || said.some((part) => /\b\d{5} [a-z]/.test(part));
  const kept = parts.filter((part, i) => {
    if (i === at || i === postcode || isTown(part)) return true;
    // « 7, rue des Frères » : le numéro ; « …, Doussard » : la ville, écrite à la fin.
    if (i === at - 1) return /^\d{1,4}\s?(?:[a-z]|bis|ter|quater)?$/i.test(part);
    return !townSaid && at >= 0 && i > at && i === parts.length - 1 && /^[a-z ]{2,40}$/.test(said[i] ?? '');
  });
  const question = kept.join(', ').replace(/^[^\p{L}\d]+/u, '');
  if ((at < 0 && !POSTCODE.test(question)) || question.length < 3) return null;
  return { text: question, index };
}

/** Un mot écrit, à une faute près : « garibaldy » pour « garibaldi ». */
export const isSaid = (word: string, asked: readonly string[]): boolean => asked.some((one) => one === word || looksLike(one, word) !== null);

interface Candidate {
  type: string;
  name: string;
  label: string;
  cities: string[];
  postcodes: string[];
  point: GeoPoint;
}

const text = (value: unknown): string => (typeof value === 'string' && value.length <= MOST_TEXT ? value.replace(/[\p{Cc}\p{Cf}]+/gu, ' ').trim() : '');
/** Un lieu a plusieurs villes et plusieurs codes postaux, une rue n'en a qu'un. */
const texts = (value: unknown): string[] => (Array.isArray(value) ? value.slice(0, 20) : [value]).map(text).filter(Boolean);

function readCandidate(value: unknown): Candidate | null {
  if (typeof value !== 'object' || value === null) return null;
  const { geometry, properties } = value as { geometry?: { coordinates?: unknown } | null; properties?: Record<string, unknown> | null };
  const at = geometry?.coordinates;
  const point = Array.isArray(at) ? toGeoPoint(at[1], at[0]) : null;
  if (!point || typeof properties !== 'object' || properties === null) return null;
  const poi = properties._type === 'poi';
  const cities = texts(properties.city);
  const name = poi ? (text(properties.toponym) || (texts(properties.name)[0] ?? '')) : text(properties.street) || text(properties.name);
  // « Lyon » plutôt que « Lyon 2e Arrondissement », quand il donne les deux.
  const town = cities.find((city) => !/\d/.test(city)) ?? cities[0];
  const label = poi ? [name, town].filter(Boolean).join(', ') : text(properties.label);
  return name && label ? { type: poi ? 'poi' : text(properties.type), name, label, cities, postcodes: texts(properties.postcode), point } : null;
}

/** Combien de mots du nom trouvé n'étaient pas dans la question ; `null` : trop, ce n'est pas lui. */
function strangers({ type, name, cities }: Candidate, asked: readonly string[]): number | null {
  // « Place de la Libération (Annecy) » : la ville n'est pas un mot du nom.
  const all = words(name.replace(/\([^)]*\)/g, ' ')).filter((word) => !SMALL.has(word));
  const strong = type === 'poi' ? all : all.filter((word) => !TITLES.has(word) && !/^\d/.test(word) && !STREET.test(word));
  const needed = strong.length > 0 ? strong : all;
  const town = new Set(cities.flatMap(words));
  const known = needed.filter((word) => isSaid(word, asked));
  const missing = needed.length - known.length;
  if (missing === 0) return needed.length > 0 ? 0 : null;
  // Un seul mot de trop (« rue du Général Charles de Gaulle ») passe si un autre, qui n'est pas la ville, était bien écrit.
  return missing === 1 && known.filter((word) => !town.has(word)).length >= (type === 'poi' ? 2 : 1) ? 1 : null;
}

/** La réponse du service, vérifiée : le meilleur endroit dont le nom et la ville étaient dans la question, ou `null`. */
export function bestAddress(answer: unknown, question: string): FoundAddress | null {
  const features = (answer as { features?: unknown } | null)?.features;
  if (!Array.isArray(features)) return null;
  const asked = words(question);
  let second: Candidate | null = null;
  let best: Candidate | null = null;
  for (const feature of features.slice(0, MOST_ANSWERS)) {
    const candidate = readCandidate(feature);
    // Une ville entière n'est pas une adresse.
    if (!candidate || candidate.type === 'municipality') continue;
    if (!candidate.cities.some((city) => namesTown(question, city)) && !candidate.postcodes.some((code) => asked.includes(code))) continue;
    const missing = strangers(candidate, asked);
    if (missing === 0) {
      best = candidate;
      break;
    }
    if (missing === 1) second ??= candidate;
  }
  const chosen = best ?? second;
  return chosen && { point: chosen.point, label: chosen.label, exact: chosen.type === 'poi' || chosen.type === 'housenumber' };
}
