/**
 * L'adresse d'un hôtel ou d'une location HORS de France : ce que l'on demande à Nominatim (OpenStreetMap), et ce que l'on croit de sa
 * réponse. Logique PURE ; la demande elle-même est dans `services/foreignAddress.ts`.
 *
 * Ce service demande de ne pas lui envoyer de données personnelles : il ne reçoit que la rue (ou le nom de l'hôtel) et la ville. Un bout que
 * l'on ne reconnaît pas (peut-être un nom) ne part jamais ; il sert ensuite à vérifier la réponse.
 */
import { MOST_TEXT, namesTown, NAMED_PLACE, isSaid, STREET, usefulParts, words, type FoundAddress } from './addressSearch';
import { normalizeDestination } from './destinations';
import { toGeoPoint } from './itinerary';

export interface ForeignQuestion {
  /** Ce qui part, et rien d'autre. */
  text: string;
  /** Une rue, ou un endroit qui a un nom (hôtel, camping). */
  index: 'address' | 'poi';
}
export interface ForeignQuestions {
  /** Une ou deux, dans l'ordre : la rue, sinon le nom de l'endroit. */
  asked: readonly ForeignQuestion[];
  /** Écrit à la fin et pas reconnu (une autre ville ? un nom ?) : pas envoyé, mais la réponse doit en parler. */
  doubt: string | null;
}

const ABROAD =
  /(?:^|[^\p{L}])(?:calle|carrer|plaza|placa|paseo|passeig|ronda|camino|via|viale|piazza|piazzale|corso|vicolo|largo|rua|avenida|travessa|praca|estrada|alameda|street|st|road|rd|lane|ln|drive|square|sq|court|close|terrace|highway|row|mews|ulica|ul|aleja|trg|jalan|jl|soi|thanon|derb|cadde(?:si)?|cd|sokak|sk|sokagi|odos|leoforos|nabrezi|namesti|ulitsa|bulevard|bulevar|utca|ut|strada)(?![\p{L}])|\p{L}(?:strasse|straße|str|gasse|platz|allee|weg|straat|laan|gracht|plein|kade|gatan|gata|vagen|vej|gade|veien|katu|tie|utca)(?![\p{L}])/u;
const HOUSING =
  /(?:^|[^\p{L}])(?:hotels?|hostel|hostal|ostello|motel|resort|riad|ryokan|lodge|inn|guest ?house|guesthouse|pension|pensione|albergo|agriturismo|posada|parador|pousada|campsite|campground|b&b|bed and breakfast|suites|residencial)(?![\p{L}])/u;
/** « room 12 », « habitación 4 », « Zimmer 8 », « code de la boîte » : inutile pour trouver l'immeuble. */
const INDOORS =
  /(?<![\p{L}\d])(?:room|flat|unit|suite|floor|apartment|zimmer|wohnung|habitaci[oó]n|piso|planta|puerta|camera|interno|piano|quarto|andar|door|key|pin|lockbox)\s*(?:n[°o]?\.?|#)?\s*\d+\s?[a-z]?(?![\p{L}\d])|(?<![\p{L}\d])\d{1,2}(?:st|nd|rd|th)\s+floor(?![\p{L}\d])/giu;
/** Numéro de réservation, personne à appeler : la partie entière reste ici. */
const PRIVATE = /(?<!\p{L})(?:reservation|booking|confirmation|reference|ref|dossier|contact|guest|host|hote|nom|name|sig|sra|senora?|herr|frau|mrs?|ms)(?!\p{L})/u;
const HOUSE_NUMBER = /^\d{1,5}\s?(?:[a-z]|bis)?$/i;

const isStreet = (part: string) => STREET.test(part) || ABROAD.test(part);
const isPlace = (part: string) => NAMED_PLACE.test(part) || HOUSING.test(part);
/** Un chiffre et des lettres, en plusieurs mots : « Gran Vía 12 ». Un seul mot (« HX42QP ») est peut-être une réservation ; en japonais, non. */
const numbered = (part: string) => /\d/.test(part) && /\p{L}/u.test(part) && (/\s/.test(part) || /[^\p{Script=Latin}\d\s\p{P}]/u.test(part));

/** `town` : la ville du voyage ce jour-là. `countries` : les noms du pays, dans les langues où on l'écrit. `null` : rien ne ressemble à une adresse. */
export function foreignQuestions(text: string, town: string, countries: readonly string[] = []): ForeignQuestions | null {
  const here = town.trim();
  if (!here) return null;
  const lands = countries.map(normalizeDestination);
  const parts = usefulParts(text)
    .map((part) => part.replace(INDOORS, ' ').replace(/\s+/g, ' ').trim())
    .filter((part) => part !== '' && !PRIVATE.test(normalizeDestination(part)) && !lands.includes(normalizeDestination(part)));
  const said = parts.map(normalizeDestination);
  const inTown = (i: number) => namesTown(parts[i] ?? '', here);
  const street = said.findIndex(isStreet);
  const at = street >= 0 ? street : parts.findIndex((part, i) => numbered(part) && !inTown(i) && !isPlace(said[i] ?? '') && !/^\d{4,7}/.test(part));
  const place = said.findIndex((part, i) => i !== at && isPlace(part));
  if (at < 0 && place < 0) return null;

  // « Calle Mayor, 12 » ou « 12, rue Mayor » : le numéro est à côté.
  const main = parts[at] ?? '';
  const beside = at < 0 || /\d/.test(main) ? undefined : [parts[at + 1], parts[at - 1]].find((part) => part && HOUSE_NUMBER.test(part));
  const line = beside ? `${main} ${beside}` : main;
  // « 56100 Pisa » : la ville est dite, avec son code postal. Sinon, celle du voyage.
  const coded = parts.findIndex((part, i) => i !== at && i !== place && /^(?:[A-Z]{1,2}-)?\d{3,6}(?:-\d{2,4})?\s?(?:[A-Z]{2}\s)?\s*\p{L}[\p{L}\s'’.-]{1,30}$/u.test(part));
  const own = parts.findIndex((_, i) => i !== at && i !== place && inTown(i));
  const city = (own >= 0 ? parts[own] : coded >= 0 ? parts[coded] : undefined) ?? here;
  const withCity = (what: string) => (namesTown(what, here) ? what : `${what}, ${city}`).slice(0, MOST_TEXT);

  const last = parts.length - 1;
  const known = last === at || last === place || last === own || last === coded || parts[last] === beside;
  const asked: ForeignQuestion[] = [];
  if (line) asked.push({ text: withCity(line), index: isPlace(said[at] ?? '') && street < 0 ? 'poi' : 'address' });
  if (place >= 0) asked.push({ text: withCity(parts[place] ?? ''), index: 'poi' });
  return { asked, doubt: known || !/\p{L}/u.test(parts[last] ?? '') ? null : (parts[last] ?? null) };
}

const text = (value: unknown): string => (typeof value === 'string' ? value.slice(0, 400).replace(/[\p{Cc}\p{Cf}]+/gu, ' ').trim() : '');
/** « Marrakech ⵎⵕⵕⴰⴽⵯⵛ مراكش » : on montre ce que l'on sait lire. */
const readable = (value: string): string =>
  value
    .split(/\s+/)
    .filter((word) => !/[^\p{Script=Latin}\d\p{P}\p{M}]/u.test(word))
    .join(' ');

/** Mots qui ne distinguent pas un endroit d'un autre. */
const COMMON: ReadonlySet<string> = new Set(['the', 'le', 'la', 'les', 'de', 'du', 'des', 'of', 'el', 'los', 'las', 'il', 'da', 'do', 'dos', 'and', 'et', 'di', 'del', 'della', 'san', 'saint', 'st']);
const strong = (value: string): string[] => words(value).filter((word) => !COMMON.has(word) && !ABROAD.test(word) && !STREET.test(word) && !HOUSING.test(word));

/** La réponse, vérifiée : une rue, un numéro ou l'endroit lui-même, jamais une ville ; et le nom trouvé doit avoir été écrit. */
export function bestForeign(answer: unknown, { text: question, index }: ForeignQuestion, doubt: string | null = null): FoundAddress | null {
  if (!Array.isArray(answer)) return null;
  const asked = words(question);
  for (const row of answer.slice(0, 3) as unknown[]) {
    if (typeof row !== 'object' || row === null) continue;
    const { lat, lon, place_rank: rank, name, display_name: whole, address, category } = row as Record<string, unknown>;
    const point = toGeoPoint(typeof lat === 'string' ? Number.parseFloat(lat) : Number.NaN, typeof lon === 'string' ? Number.parseFloat(lon) : Number.NaN);
    // 26 : une rue ; 30 : une maison, un hôtel. En dessous : un quartier, une ville.
    if (!point || typeof rank !== 'number' || rank < 26 || category === 'boundary') continue;
    const near = (typeof address === 'object' && address !== null ? address : {}) as Record<string, unknown>;
    const road = text(near.road);
    const number = text(near.house_number);
    const title = index === 'poi' ? text(name) : road || text(name);
    if (doubt && !strong(doubt).every((word) => isSaid(word, words(text(whole))))) continue;
    // Écrit dans un autre alphabet, le nom ne se compare pas : on s'en remet au service, et la personne voit la carte.
    const distinct = readable(title) === title ? strong(title) : [];
    if (distinct.length > 0 && !distinct.some((word) => isSaid(word, asked))) continue;
    const city = readable(text(near.city) || text(near.town) || text(near.village) || text(near.municipality));
    const head = readable(title) && (index === 'poi' || !number || title !== road ? title : `${title} ${number}`);
    return { point, label: head ? [head, city].filter(Boolean).join(', ') : question, exact: index === 'poi' || (rank >= 30 && (number !== '' || !road)) };
  }
  return null;
}
