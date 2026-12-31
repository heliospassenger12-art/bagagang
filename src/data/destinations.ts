/**
 * Villes que BagaGang reconnaît quand on crée un voyage (« Où allez-vous ? »).
 *
 * La liste réunit les villes pour lesquelles l'app a déjà des données : guide d'activités
 * (`catalog/`), transports en commun (`transport/`) et aéroports (`airports.ts`), plus quelques
 * grandes destinations dont le fuseau est déjà proposé dans les formulaires.
 * Seulement des faits stables : nom, pays, fuseau officiel, monnaie du pays.
 * Une ville absente n'est PAS bloquante : le voyage se crée quand même avec le texte tapé.
 * Les régions, îles, pays et parcs sont dans `zones.ts` ; toutes les autres villes, dans `public/villes/`.
 */
import {
  agrees,
  findDestination,
  isZone,
  namesOf,
  normalizeDestination,
  placeQueries,
  sameCountry,
  spelledOut,
  withoutArticle,
  type Destination,
  type DestinationCountry,
  type Zone,
} from '@/domain/destinations';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import { atTown, placeFrom, shortPlaceName } from '@/domain/placeNames';
import { formatRoute, mainDestination, parseRoute, ROUTE_ARROW, routeSummary } from '@/domain/roadTrip';

import { AREA_CENTERS } from './catalog/tops/around/centers';
import { skiDestinations } from './ski';
import { townInBook } from './townBook';
import { TOWN_COUNTRIES } from './townCountries';
import { buildZones, CITY_ZONES } from './zones';

export const DESTINATION_COUNTRIES: Readonly<Record<string, DestinationCountry>> = {
  FR: { name: 'France', timezone: 'Europe/Paris', currency: 'EUR' },
  BE: { name: 'Belgique', timezone: 'Europe/Brussels', currency: 'EUR' },
  LU: { name: 'Luxembourg', timezone: 'Europe/Luxembourg', currency: 'EUR' },
  CH: { name: 'Suisse', timezone: 'Europe/Zurich', currency: 'CHF' },
  LI: { name: 'Liechtenstein', timezone: 'Europe/Vaduz', currency: 'CHF' },
  AD: { name: 'Andorre', timezone: 'Europe/Andorra', currency: 'EUR' },
  NL: { name: 'Pays-Bas', timezone: 'Europe/Amsterdam', currency: 'EUR' },
  DE: { name: 'Allemagne', timezone: 'Europe/Berlin', currency: 'EUR' },
  AT: { name: 'Autriche', timezone: 'Europe/Vienna', currency: 'EUR' },
  IT: { name: 'Italie', timezone: 'Europe/Rome', currency: 'EUR' },
  MT: { name: 'Malte', timezone: 'Europe/Malta', currency: 'EUR' },
  ES: { name: 'Espagne', timezone: 'Europe/Madrid', currency: 'EUR' },
  PT: { name: 'Portugal', timezone: 'Europe/Lisbon', currency: 'EUR' },
  GB: { name: 'Royaume-Uni', timezone: 'Europe/London', currency: 'GBP' },
  IE: { name: 'Irlande', timezone: 'Europe/Dublin', currency: 'EUR' },
  JE: { name: 'Jersey', timezone: 'Europe/Jersey', currency: 'GBP' },
  DK: { name: 'Danemark', timezone: 'Europe/Copenhagen', currency: 'DKK' },
  FO: { name: 'Îles Féroé', timezone: 'Atlantic/Faroe', currency: 'DKK' },
  NO: { name: 'Norvège', timezone: 'Europe/Oslo', currency: 'NOK' },
  SE: { name: 'Suède', timezone: 'Europe/Stockholm', currency: 'SEK' },
  FI: { name: 'Finlande', timezone: 'Europe/Helsinki', currency: 'EUR' },
  IS: { name: 'Islande', timezone: 'Atlantic/Reykjavik', currency: 'ISK' },
  EE: { name: 'Estonie', timezone: 'Europe/Tallinn', currency: 'EUR' },
  LV: { name: 'Lettonie', timezone: 'Europe/Riga', currency: 'EUR' },
  LT: { name: 'Lituanie', timezone: 'Europe/Vilnius', currency: 'EUR' },
  PL: { name: 'Pologne', timezone: 'Europe/Warsaw', currency: 'PLN' },
  CZ: { name: 'Tchéquie', timezone: 'Europe/Prague', currency: 'CZK' },
  SK: { name: 'Slovaquie', timezone: 'Europe/Bratislava', currency: 'EUR' },
  HU: { name: 'Hongrie', timezone: 'Europe/Budapest', currency: 'HUF' },
  SI: { name: 'Slovénie', timezone: 'Europe/Ljubljana', currency: 'EUR' },
  HR: { name: 'Croatie', timezone: 'Europe/Zagreb', currency: 'EUR' },
  // Monnaies que l'app ne gère pas encore (mark, dinar, lek, denar, leu) : la devise n'est pas changée.
  BA: { name: 'Bosnie-Herzégovine', timezone: 'Europe/Sarajevo' },
  RS: { name: 'Serbie', timezone: 'Europe/Belgrade' },
  ME: { name: 'Monténégro', timezone: 'Europe/Podgorica', currency: 'EUR' },
  AL: { name: 'Albanie', timezone: 'Europe/Tirane' },
  MK: { name: 'Macédoine du Nord', timezone: 'Europe/Skopje' },
  XK: { name: 'Kosovo', timezone: 'Europe/Belgrade', currency: 'EUR' },
  BG: { name: 'Bulgarie', timezone: 'Europe/Sofia', currency: 'EUR' },
  RO: { name: 'Roumanie', timezone: 'Europe/Bucharest' },
  MD: { name: 'Moldavie', timezone: 'Europe/Chisinau' },
  GR: { name: 'Grèce', timezone: 'Europe/Athens', currency: 'EUR' },
  CY: { name: 'Chypre', timezone: 'Asia/Nicosia', currency: 'EUR' },
  TR: { name: 'Turquie', timezone: 'Europe/Istanbul', currency: 'TRY' },
  // Pays des stations de ski relevées (monnaies que l'app ne gère pas : la devise n'est pas changée).
  UA: { name: 'Ukraine', timezone: 'Europe/Kyiv' },
  BY: { name: 'Biélorussie', timezone: 'Europe/Minsk' },
  RU: { name: 'Russie', timezone: 'Europe/Moscow' },
  GE: { name: 'Géorgie', timezone: 'Asia/Tbilisi' },
  AM: { name: 'Arménie', timezone: 'Asia/Yerevan' },
  AZ: { name: 'Azerbaïdjan', timezone: 'Asia/Baku' },
  MA: { name: 'Maroc', timezone: 'Africa/Casablanca', currency: 'MAD' },
  TN: { name: 'Tunisie', timezone: 'Africa/Tunis', currency: 'TND' },
  AE: { name: 'Émirats arabes unis', timezone: 'Asia/Dubai', currency: 'AED' },
  TH: { name: 'Thaïlande', timezone: 'Asia/Bangkok', currency: 'THB' },
  JP: { name: 'Japon', timezone: 'Asia/Tokyo', currency: 'JPY' },
  US: { name: 'États-Unis', timezone: 'America/New_York', currency: 'USD' },
  CA: { name: 'Canada', timezone: 'America/Toronto', currency: 'CAD' },
};

const city = (key: string, name: string, country: string, aliases: string[] = [], timezone?: string): Destination => ({
  key,
  name,
  country,
  aliases,
  ...(timezone ? { timezone } : {}),
});

export const DESTINATIONS: readonly Destination[] = [
  // France
  city('paris', 'Paris', 'FR'),
  city('marseille', 'Marseille', 'FR'),
  city('nice', 'Nice', 'FR', ['nizza']),
  city('toulon', 'Toulon', 'FR'),
  city('montpellier', 'Montpellier', 'FR'),
  city('lyon', 'Lyon', 'FR'),
  city('bordeaux', 'Bordeaux', 'FR'),
  city('toulouse', 'Toulouse', 'FR'),
  city('nantes', 'Nantes', 'FR'),
  city('lille', 'Lille', 'FR'),
  city('strasbourg', 'Strasbourg', 'FR'),
  city('brest', 'Brest', 'FR'),
  city('perpignan', 'Perpignan', 'FR'),
  city('mulhouse', 'Mulhouse', 'FR'),
  city('ajaccio', 'Ajaccio', 'FR'),
  city('bastia', 'Bastia', 'FR'),
  // Benelux, Suisse
  city('bruxelles', 'Bruxelles', 'BE', ['brussels', 'brussel']),
  city('charleroi', 'Charleroi', 'BE'),
  city('luxembourg', 'Luxembourg', 'LU'),
  city('amsterdam', 'Amsterdam', 'NL'),
  city('eindhoven', 'Eindhoven', 'NL'),
  city('geneve', 'Genève', 'CH', ['geneva', 'genf']),
  city('zurich', 'Zurich', 'CH', ['zuerich']),
  city('berne', 'Berne', 'CH', ['bern']),
  city('bale', 'Bâle', 'CH', ['basel']),
  // Allemagne, Autriche
  city('berlin', 'Berlin', 'DE'),
  city('munich', 'Munich', 'DE', ['munchen', 'muenchen']),
  city('hambourg', 'Hambourg', 'DE', ['hamburg']),
  city('francfort', 'Francfort', 'DE', ['frankfurt', 'frankfurt am main']),
  city('cologne', 'Cologne', 'DE', ['koln', 'koeln']),
  city('bonn', 'Bonn', 'DE'),
  city('dusseldorf', 'Düsseldorf', 'DE', ['duesseldorf']),
  city('stuttgart', 'Stuttgart', 'DE'),
  city('vienne', 'Vienne', 'AT', ['wien', 'vienna']),
  // Italie, Malte
  city('rome', 'Rome', 'IT', ['roma']),
  city('milan', 'Milan', 'IT', ['milano']),
  city('venise', 'Venise', 'IT', ['venezia', 'venice']),
  city('naples', 'Naples', 'IT', ['napoli']),
  city('bologne', 'Bologne', 'IT', ['bologna']),
  city('florence', 'Florence', 'IT', ['firenze']),
  city('pise', 'Pise', 'IT', ['pisa']),
  city('catane', 'Catane', 'IT', ['catania']),
  city('malte', 'Malte', 'MT', ['malta', 'la valette', 'valletta']),
  // Espagne, Portugal
  city('barcelone', 'Barcelone', 'ES', ['barcelona']),
  city('madrid', 'Madrid', 'ES'),
  city('seville', 'Séville', 'ES', ['sevilla']),
  { ...city('valence', 'Valence', 'ES', ['valencia']), frenchFirst: true },
  city('malaga', 'Malaga', 'ES'),
  city('alicante', 'Alicante', 'ES', ['alacant']),
  city('bilbao', 'Bilbao', 'ES', ['bilbo']),
  city('palma', 'Palma de Majorque', 'ES', ['palma', 'majorque', 'mallorca', 'palma de mallorca']),
  city('lisbonne', 'Lisbonne', 'PT', ['lisboa', 'lisbon']),
  city('porto', 'Porto', 'PT', ['oporto']),
  city('faro', 'Faro', 'PT'),
  // Îles britanniques
  city('londres', 'Londres', 'GB', ['london']),
  city('manchester', 'Manchester', 'GB'),
  city('birmingham', 'Birmingham', 'GB'),
  city('edimbourg', 'Édimbourg', 'GB', ['edinburgh']),
  city('dublin', 'Dublin', 'IE'),
  // Nord
  city('copenhague', 'Copenhague', 'DK', ['copenhagen', 'kobenhavn']),
  city('oslo', 'Oslo', 'NO'),
  city('stockholm', 'Stockholm', 'SE'),
  city('goteborg', 'Göteborg', 'SE', ['gothenburg']),
  city('helsinki', 'Helsinki', 'FI', ['helsingfors']),
  city('laponie', 'Laponie', 'FI', ['laponie finlandaise', 'lapland', 'finnish lapland', 'lappi']),
  city('rovaniemi', 'Rovaniemi', 'FI'),
  city('kiruna', 'Kiruna', 'SE'),
  city('tromso', 'Tromsø', 'NO', ['tromsoe', 'tromso']),
  city('reykjavik', 'Reykjavik', 'IS'),
  city('tallinn', 'Tallinn', 'EE'),
  city('riga', 'Riga', 'LV'),
  city('vilnius', 'Vilnius', 'LT'),
  // Centre et Est
  city('varsovie', 'Varsovie', 'PL', ['warsaw', 'warszawa']),
  city('cracovie', 'Cracovie', 'PL', ['krakow', 'cracow']),
  city('prague', 'Prague', 'CZ', ['praha', 'prag']),
  city('bratislava', 'Bratislava', 'SK'),
  city('budapest', 'Budapest', 'HU'),
  city('ljubljana', 'Ljubljana', 'SI'),
  city('zagreb', 'Zagreb', 'HR'),
  city('split', 'Split', 'HR'),
  city('dubrovnik', 'Dubrovnik', 'HR'),
  city('sarajevo', 'Sarajevo', 'BA'),
  city('belgrade', 'Belgrade', 'RS', ['beograd']),
  city('podgorica', 'Podgorica', 'ME'),
  city('tirana', 'Tirana', 'AL', ['tirane']),
  city('skopje', 'Skopje', 'MK'),
  city('pristina', 'Pristina', 'XK', ['prishtina']),
  city('sofia', 'Sofia', 'BG'),
  city('bucarest', 'Bucarest', 'RO', ['bucharest', 'bucuresti']),
  city('chisinau', 'Chișinău', 'MD', ['kichinev']),
  // Méditerranée orientale
  city('athenes', 'Athènes', 'GR', ['athens', 'athina']),
  city('thessalonique', 'Thessalonique', 'GR', ['thessaloniki']),
  city('larnaca', 'Larnaca', 'CY', ['larnaka']),
  city('nicosie', 'Nicosie', 'CY', ['nicosia']),
  city('istanbul', 'Istanbul', 'TR'),
  // Plus loin
  city('marrakech', 'Marrakech', 'MA', ['marrakesh']),
  city('tunis', 'Tunis', 'TN'),
  city('dubai', 'Dubaï', 'AE'),
  city('bangkok', 'Bangkok', 'TH'),
  city('tokyo', 'Tokyo', 'JP'),
  city('new-york', 'New York', 'US', ['nyc', 'manhattan', 'brooklyn']),
  city('los-angeles', 'Los Angeles', 'US', [], 'America/Los_Angeles'),
  city('montreal', 'Montréal', 'CA'),
  // Destinations du « top 100 » d'Europe et Toscane (docs/destinations/top100.json)
  city('santorini', 'Santorin', 'GR', ['santorini', 'thira', 'fira', 'oia']),
  city('mykonos', 'Mykonos', 'GR', []),
  city('ibiza', 'Ibiza', 'ES', ['eivissa']),
  city('tenerife', 'Tenerife', 'ES', [], 'Atlantic/Canary'),
  city('gran-canaria', 'Grande Canarie', 'ES', ['gran canaria'], 'Atlantic/Canary'),
  city('crete', 'Crète', 'GR', []),
  city('rhodes', 'Rhodes', 'GR', ['rodos']),
  city('corfu', 'Corfou', 'GR', ['corfu', 'kerkyra']),
  city('madeira', 'Madère', 'PT', ['madeira'], 'Atlantic/Madeira'),
  city('turin', 'Turin', 'IT', ['torino']),
  city('verona', 'Vérone', 'IT', ['verona']),
  city('amalfi-coast', 'Côte amalfitaine', 'IT', ['costiera amalfitana']),
  city('cinque-terre', 'Cinque Terre', 'IT', ['vernazza', 'manarola']),
  city('palermo', 'Palerme', 'IT', ['palermo']),
  city('granada', 'Grenade', 'ES', ['granada']),
  city('cordoba', 'Cordoue', 'ES', ['cordoba']),
  city('san-sebastian', 'Saint-Sébastien', 'ES', ['san sebastian', 'donostia']),
  city('lanzarote', 'Lanzarote', 'ES', [], 'Atlantic/Canary'),
  city('fuerteventura', 'Fuerteventura', 'ES', [], 'Atlantic/Canary'),
  city('menorca', 'Minorque', 'ES', ['menorca']),
  city('sardinia', 'Sardaigne', 'IT', ['sardegna', 'sardinia']),
  city('dresden', 'Dresde', 'DE', ['dresden']),
  city('salzburg', 'Salzbourg', 'AT', ['salzburg']),
  city('innsbruck', 'Innsbruck', 'AT', []),
  city('bruges', 'Bruges', 'BE', ['brugge']),
  city('antwerp', 'Anvers', 'BE', ['antwerpen', 'antwerp']),
  city('rotterdam', 'Rotterdam', 'NL', []),
  city('lucerne', 'Lucerne', 'CH', ['luzern']),
  city('bergen', 'Bergen', 'NO', []),
  city('paphos', 'Paphos', 'CY', ['pafos']),
  city('antalya', 'Antalya', 'TR', []),
  city('bodrum', 'Bodrum', 'TR', []),
  city('kotor', 'Kotor', 'ME', ['bouches de kotor']),
  city('gdansk', 'Gdańsk', 'PL', ['danzig']),
  city('siena', 'Sienne', 'IT', ['siena', 'monteriggioni']),
  city('lucca', 'Lucques', 'IT', ['lucca']),
  city('san-gimignano', 'San Gimignano', 'IT', []),
  city('arezzo', 'Arezzo', 'IT', []),
  city('volterra', 'Volterra', 'IT', []),
  city('cortona', 'Cortone', 'IT', ['cortona']),
  city('val-dorcia', 'Pienza et le Val d’Orcia', 'IT', ['pienza', 'val d orcia', 'montalcino', 'bagno vignoni', 'san quirico d orcia']),
  city('montepulciano', 'Montepulciano', 'IT', []),
  city('chianti', 'Chianti', 'IT', ['greve in chianti', 'radda in chianti', 'castellina in chianti']),
  city('pistoia', 'Pistoia', 'IT', []),
  city('prato', 'Prato', 'IT', []),
  city('livorno', 'Livourne', 'IT', ['livorno']),
  city('versilia', 'Viareggio et la Versilia', 'IT', ['viareggio', 'versilia', 'forte dei marmi', 'pietrasanta']),
  city('elba', 'Île d’Elbe', 'IT', ['elba', 'portoferraio']),
  city('maremma', 'Grosseto et la Maremme', 'IT', ['grosseto', 'maremme', 'maremma', 'pitigliano', 'saturnia', 'monte argentario']),
  city('carrara', 'Massa et Carrare', 'IT', ['carrare', 'carrara', 'massa']),
  city('tuscany', 'Toscane', 'IT', ['toscana', 'tuscany']),
];

/** Villes qu'une réservation cite souvent et qui ont leur propre point (`public/villes/`) : l'import de billets lit une liste, pas des fichiers. */
export const BOOKING_PLACES: readonly Destination[] = [
  ...DESTINATIONS,
  city('albufeira', 'Albufeira', 'PT'),
  city('funchal', 'Funchal', 'PT', [], 'Atlantic/Madeira'),
  city('las-palmas', 'Las Palmas', 'ES', [], 'Atlantic/Canary'),
  city('heraklion', 'Héraklion', 'GR', ['Heraklion']),
  city('la-canee', 'La Canée', 'GR', ['Chania']),
  city('cagliari', 'Cagliari', 'IT'),
  city('olbia', 'Olbia', 'IT'),
  city('alghero', 'Alghero', 'IT'),
  city('amalfi', 'Amalfi', 'IT'),
  city('positano', 'Positano', 'IT'),
  city('ravello', 'Ravello', 'IT'),
  city('sorrente', 'Sorrente', 'IT', ['Sorrento']),
  city('riomaggiore', 'Riomaggiore', 'IT'),
  city('monterosso', 'Monterosso al Mare', 'IT', ['Monterosso']),
];

/** Comme on les dit ; le relevé officiel écrit « R.A.S. chinoise de Hong Kong ». */
const SAID: Readonly<Record<string, string>> = {
  BB: 'La Barbade',
  DM: 'La Dominique',
  GD: 'La Grenade',
  HK: 'Hong Kong',
  MM: 'Birmanie',
  MO: 'Macao',
  MU: 'Île Maurice',
  SV: 'El Salvador',
  VA: 'Vatican',
};

/** Tous les pays du monde (nom, fuseau, monnaie) : ceux d'au-dessus, puis ceux de toutes les villes (`docs/villes/`). */
export const ALL_COUNTRIES: Readonly<Record<string, DestinationCountry>> = {
  ...Object.fromEntries(
    Object.entries(TOWN_COUNTRIES).map(([code, [name, timezone, currency]]) => [code, { name: SAID[code] ?? name, timezone, ...(currency ? { currency } : null) }]),
  ),
  ...DESTINATION_COUNTRIES,
};

/** Régions, îles, pays et parcs (`zones.ts`). */
export const ZONES: readonly Zone[] = buildZones(ALL_COUNTRIES, DESTINATIONS);

/** Tout ce que « Où allez-vous ? » propose sans lire de fichier. */
export const PLACES: readonly Destination[] = [...DESTINATIONS, ...ZONES];

let hints: Map<string, string | null> | null = null;

/** Le pays que dit une précision : « Portugal », « Texas », « Drôme », « Toscane » ; `null` si elle ne dit rien, ou plusieurs pays. */
export function countryHint(hint: string): string | null {
  if (!hints) {
    hints = new Map();
    // Un pays ou une zone écrits ici passent avant une région des tops ; un nom porté par deux pays (« Centre ») ne dit rien.
    for (const key of Object.keys(AREA_CENTERS)) {
      const name = withoutArticle(normalizeDestination(key.slice(3)));
      if (name) hints.set(name, hints.has(name) && hints.get(name) !== key.slice(0, 2) ? null : key.slice(0, 2));
    }
    const say = (names: readonly string[], country: string) => {
      for (const name of names) hints?.set(withoutArticle(normalizeDestination(name)), country);
    };
    for (const zone of ZONES) if (zone.kind !== 'country') say([zone.name, ...(zone.aliases ?? [])], zone.country);
    for (const [code, { name }] of Object.entries(ALL_COUNTRIES)) say([name], code);
    for (const zone of ZONES) if (zone.kind === 'country') say([zone.name, ...(zone.aliases ?? [])], zone.country);
  }
  return hints.get(withoutArticle(hint)) ?? null;
}

/** Le pays écrit en toutes lettres, jamais une région : « Vienne » est aussi un département. `null` : pas un nom de pays. */
export function countryNamed(text: string): string | null {
  const name = withoutArticle(normalizeDestination(text));
  if (!name) return null;
  const named = Object.entries(ALL_COUNTRIES).find(([, country]) => withoutArticle(normalizeDestination(country.name)) === name)?.[0];
  return named ?? ZONES.find((zone) => zone.kind === 'country' && namesOf(zone).includes(name))?.country ?? null;
}

/** Déjà cherchés : les écrans redemandent sans cesse la même destination. */
const seen = new Map<string, Destination | null>();
const SEEN_MAX = 400;

/** Une destination écrite EN ENTIER que l'app connaît sans lire de fichier : ville, puis région ou pays, puis station de ski. */
export function knownPlace(text: string): Destination | null {
  const before = seen.get(text);
  if (before !== undefined) return before;
  const place =
    findDestination(text, DESTINATIONS, countryHint) ?? findDestination(text, ZONES, countryHint) ?? findDestination(text, skiDestinations(), countryHint);
  if (seen.size >= SEEN_MAX) seen.clear();
  seen.set(text, place);
  return place;
}

/**
 * La destination d'un voyage écrite EN ENTIER : une ville connue, une région ou un pays (`zones.ts`), sinon une station de ski
 * (`src/data/ski/`), sinon une ville déjà lue (`townBook.ts`). Sert à retrouver son pays (fuseau, devise, papiers d'entrée, valise).
 * Jamais pour chercher un nom au milieu d'un texte : des stations portent des noms très courts.
 */
export function knownDestination(text: string): Destination | null {
  return knownPlace(text) ?? townInBook(text);
}

/** Ce qu'on écrit dans un voyage pour cette destination : son nom, avec son pays quand le nom seul en désigne une autre (« Valence, Espagne »). */
export function writtenPlace({ name, country, frenchFirst }: Pick<Destination, 'name' | 'country' | 'frenchFirst'>): string {
  const alone = knownPlace(name);
  const shared = frenchFirst === true || (alone !== null && !sameCountry(alone.country, country));
  return shared && ALL_COUNTRIES[country] ? `${shortPlaceName(name)}, ${ALL_COUNTRIES[country].name}` : name;
}

/** Un endroit choisi ailleurs (globe, idées), avec son pays en toutes lettres : le nom seul s'il y mène, sinon les deux (« Strasbourg, Canada »). */
export function placeInCountry(name: string, country: string): string {
  const alone = knownPlace(name);
  const code = countryNamed(country);
  return !country || name === country || (alone !== null && code !== null && sameCountry(alone.country, code)) ? name : `${name}, ${country}`;
}

/** Où est cette destination : le point d'une région ou d'une ville déjà lue. Les villes de cette liste ont le leur ailleurs (`townPoints.ts`). */
const pointOf = (place: Destination): GeoPoint | null => ('point' in place ? (place as { point: GeoPoint }).point : null);

/** Plus loin, c'est une autre ville. */
const SAME_CITY_M = 12_000;

/** « Porto-Vecchio » est un seul nom : Porto n'y est pas citée. « Paris-Londres » en cite deux, que l'app connaît. */
const joined = (text: string): string =>
  text.replace(/[^\s,()]+-[^\s,()]+/g, (word) => {
    const parts = word.split('-');
    return parts.join(parts.every((part) => knownPlace(part)) ? ' ' : '');
  });

function cites(text: string, names: readonly string[]): boolean {
  const words = ` ${normalizeDestination(joined(text))} `;
  return names.some((name) => words.includes(` ${name} `) || words.includes(` ${name.replace(/ /g, '')} `));
}

/**
 * Cette ville de nos catalogues est-elle bien celle qui est écrite ? « Porto-Vecchio » n'est pas Porto, « Lagos » n'est pas Faro, et
 * « Paris (Texas) » n'est pas Paris. Un texte libre (« Week-end à Lisboa ») garde la ville qu'il cite.
 */
export function isThatCity(text: string, city: { aliases: readonly string[]; center: GeoPoint }): boolean {
  const place = knownDestination(text);
  if (!place) {
    if (!cites(text, city.aliases)) return false;
    // Pas encore lue, ou pas de réseau : le pays écrit à côté suffit à écarter un homonyme.
    const own = findDestination(city.aliases[0] ?? '', DESTINATIONS);
    const country = own?.country;
    const [query] = placeQueries(text, countryHint);
    // « Valence » seul est en France : le guide de celle d'Espagne attend son pays.
    if (own?.frenchFirst && query?.name === namesOf(own)[0]) return false;
    return !country || !query || [query.inside, ...query.after].every((hint) => !hint || agrees(hint, country, '', countryHint) !== false);
  }
  const point = pointOf(place);
  return point ? haversineMeters(point, city.center) <= SAME_CITY_M : namesOf(place).some((name) => city.aliases.includes(name));
}

/**
 * Le nom propre de ce qui a été tapé : « usa » → « États-Unis », « cote d'azur » → « Côte d’Azur », « st malo » → « Saint-Malo ». Une autre
 * écriture voulue reste (« Firenze »), une précision aussi (« Lagos, Portugal »), et un endroit inconnu n'est jamais corrigé.
 */
export function properName(text: string): string {
  const typed = text.replace(/\s+/g, ' ').trim();
  const place = knownDestination(typed);
  if (!place || /[,(]/.test(typed)) return typed;
  if (isZone(place)) return place.name;
  const short = shortPlaceName(place.name);
  const same = spelledOut(normalizeDestination(typed)) === normalizeDestination(short);
  return same ? short : typed;
}

/**
 * Le nom court à montrer (« Sagres », « Côte d’Azur »). `catalog` : la ville du catalogue trouvée ; son nom ne sert que si c'est le même
 * endroit (« Florence » pour « Firenze », pas « Algarve » pour « Faro ») ou si le texte est libre (« Week-end à Lisboa »).
 */
export function placeLabel(text: string, catalog?: string): string {
  const said = mainDestination(text);
  const place = knownDestination(said);
  if (catalog && (!place || namesOf(place).includes(normalizeDestination(catalog)))) return catalog;
  return shortPlaceName(place && isZone(place) ? place.name : said);
}

/** La destination à enregistrer : chaque étape avec son nom propre. */
export function tidyDestination(text: string): string {
  const stops = parseRoute(text);
  return stops.length > 0 ? formatRoute(stops.map((stop) => ({ ...stop, name: properName(stop.name) }))) : properName(text);
}

/** Une région, une île ou un pays n'a pas de centre : ses distances partent d'une de ses villes (« Brest » pour la Bretagne). `null` : pas de ville écrite. */
export const townOfZone = (place: Destination | null): string | null => (place && isZone(place) && place.town ? place.town : null);

/** « à Lyon », « en Corse », « au Japon », « sur l'île de Ré » : la destination, ou l'étape, dans une phrase. */
export function atPlace(text: string): string {
  const said = mainDestination(text);
  const place = knownPlace(said);
  if (!place) return atTown(said);
  if (isZone(place)) return place.at;
  // « Vienne Autriche », « à Lyon » : le nom de la ville ; « Firenze » reste comme la personne l'écrit.
  return CITY_ZONES[place.key] ?? atTown(namesOf(place).includes(normalizeDestination(shortPlaceName(said))) ? said : place.name);
}

/** « de Lyon », « d’Annecy », « du Japon », « de Lisbonne → Faro » : le voyage dans un titre (« Souvenirs de… »), en `max` caractères au plus. */
export function fromPlace(destination: string, max = Infinity): string {
  const summary = routeSummary(destination, max);
  const [first = ''] = summary.split(` ${ROUTE_ARROW} `);
  return first ? placeFrom(atPlace(first)) + summary.slice(first.length) : '';
}
