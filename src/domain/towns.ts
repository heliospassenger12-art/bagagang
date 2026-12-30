/**
 * Toutes les villes de France et les villes du monde de plus de 1 000 habitants, rangées en petits fichiers par leurs deux
 * premières lettres (docs/villes/villes.py). Logique PURE. Une ville a un point, un pays et un fuseau : rien n'est deviné.
 */
import {
  agrees,
  looksLike,
  namesOf,
  normalizeDestination,
  placeQueries,
  sameCountry,
  spelledOut,
  type CountryOf,
  type Destination,
  type PlaceQuery,
  type Zone,
} from './destinations';
import { haversineMeters, isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';
import { shortPlaceName } from './placeNames';

export interface Town extends Destination {
  /** Département, État… (« Haute-Savoie »), '' si inconnu. */
  region: string;
  point: GeoPoint;
  population: number;
}

/** Fichiers où chercher ce qui est tapé : « Annecy » → « an », « st malo » → « st » et « sa » ; rien sous deux lettres. */
export function townShards(text: string): string[] {
  const names = placeQueries(text).flatMap(({ name }) => [name, spelledOut(name)]);
  const keys = names.filter((name) => name.length >= 2).map((name) => [...name.slice(0, 2)].map((letter) => (/[a-z0-9]/.test(letter) ? letter : '_')).join(''));
  return [...new Set(keys)];
}

const isText = (value: unknown): value is string => typeof value === 'string';

/** Nom du fichier du dessin d'une ville : le même calcul que `slug` dans docs/villes/planches.py. */
export function townArtKey(country: string, name: string): string {
  return `${country.toLowerCase()}-${normalizeDestination(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
}

/** La région à écrire sous un nom, sauf s'il la dit déjà : « Gordes (Vaucluse) ». */
export const regionBeside = (name: string, region: string): string => (name.includes(region) ? '' : region);

/** Où l'on part le plus souvent d'ici. */
const EUROPE = new Set(
  'AD AL AT BA BE BG CH CY CZ DE DK EE ES FI FO GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SK SM VA XK'.split(' '),
);

/** « Bayonne » veut d'abord dire celle de France et « Sagres » celle du Portugal, sauf si l'autre est bien plus grande. */
const weight = ({ country, population }: Town) => (country === 'FR' ? 10 : EUROPE.has(country) ? 3 : 1) * population;

/** Relit un fichier ; une ligne abîmée est sautée. Les plus peuplées d'abord, celles de France et d'Europe un peu avant. */
export function readTowns(json: unknown): Town[] {
  if (!Array.isArray(json)) return [];
  const towns = json.flatMap((row: unknown): Town[] => {
    if (!Array.isArray(row)) return [];
    const [name, country, region, latitude, longitude, population, timezone, ...aliases] = row as unknown[];
    if (!isText(name) || !isText(country) || !isText(region) || !isValidLatitude(latitude) || !isValidLongitude(longitude)) return [];
    return [
      {
        key: `town-${normalizeDestination(name).replace(/[^a-z0-9]+/g, '-')}`,
        name,
        country,
        region,
        point: { latitude, longitude },
        population: typeof population === 'number' ? population : 0,
        aliases: aliases.filter(isText),
        ...(isText(timezone) && timezone ? { timezone } : null),
      },
    ];
  });
  return towns.sort((a, b) => weight(b) - weight(a));
}

/** Plusieurs fichiers lus ensemble (« st malo » : « st » et « sa »), rangés comme un seul. */
export const joinTowns = (lists: readonly (readonly Town[])[]): readonly Town[] =>
  lists.length === 1 ? (lists[0] ?? []) : lists.flat().sort((a, b) => weight(b) - weight(a));

/** Son nom sans la région qui la distingue de ses homonymes : « Lagos (Faro) » → « lagos ». */
const plain = new WeakMap<Town, string>();
function plainName(town: Town): string {
  const before = plain.get(town);
  if (before !== undefined) return before;
  const name = normalizeDestination(shortPlaceName(town.name));
  plain.set(town, name);
  return name;
}

/** Ne garde que les villes que la précision désigne. Une précision qui n'est ni un pays ni une de leurs régions ne compte pas. */
function precise(found: readonly Town[], hints: readonly string[], countryOf: CountryOf): readonly Town[] {
  const said = hints.filter((hint) => countryOf(hint) !== null || found.some((town) => agrees(hint, town.country, town.region, countryOf)));
  return said.length === 0 ? found : found.filter((town) => said.every((hint) => agrees(hint, town.country, town.region, countryOf) === true));
}

/** Le nom de tous les jours d'une ville d'Europe bien plus grande que le village qui s'écrit ainsi : « Cherbourg », « Évry », « Le Puy ». */
const everydayName = (name: string, town: Town, towns: readonly Town[]): Town | undefined =>
  name.length < 4
    ? undefined
    : towns.find((one) => (one.country === 'FR' || EUROPE.has(one.country)) && weight(one) >= 50 * weight(town) && plainName(one).startsWith(`${name} `));

function townNamed({ name, inside, after }: PlaceQuery, towns: readonly Town[], countryOf: CountryOf): Town | null {
  const written = inside ? `${name} ${inside}` : name;
  // « Sagres (Faro) », ou « Sagres Faro » d'un voyage déjà écrit : le nom entier d'une seule ville.
  const itself = towns.find((town) => town.name.includes('(') && namesOf(town)[0] === written);
  if (itself) return itself;
  const hints = inside ? [inside, ...after] : after;
  const full = spelledOut(name);
  const own = precise(towns.filter((town) => plainName(town) === name || plainName(town) === full), hints, countryOf);
  const others = precise(towns.filter((town) => namesOf(town).some((one, index) => index > 0 && (one === name || one === full))), hints, countryOf);
  if (full === name) {
    const town = own[0] ?? others[0] ?? null;
    return town && hints.length === 0 ? (everydayName(name, town, towns) ?? town) : town;
  }
  // « st malo », « st louis » : la plus grande, mais ce qui s'écrit vraiment ainsi compte triple.
  const score = (town: Town) => weight(town) * (namesOf(town).includes(name) ? 3 : 1);
  return [...own, ...others].reduce<Town | null>((best, town) => (best && score(best) >= score(town) ? best : town), null);
}

/**
 * La ville écrite en entier ; son propre nom passe avant une autre écriture, et la plus peuplée avant les autres. Ce qui la précise est
 * respecté : « Lagos, Portugal », « Strasbourg (Canada) », « Paris, Texas ».
 */
export function exactTown(text: string, towns: readonly Town[], countryOf: CountryOf = () => null): Town | null {
  for (const query of placeQueries(text, countryOf)) {
    const town = query.name ? townNamed(query, towns, countryOf) : null;
    if (town) return town;
  }
  return null;
}

const ARTICLE = /^(le|la|les|l|los|las|el|the) /;
/** Un homonyme se propose s'il est assez grand pour qu'on y parte, ou presque autant que la ville reconnue. */
const NOTABLE = 10_000;

/**
 * Les autres villes du même nom qu'on a pu vouloir dire (« Valence » : celle de la Drôme). `itself` : la ville reconnue ; sans elle, la
 * plus grande de `country` est la ville que l'app connaît déjà.
 */
export function homonyms(name: string, country: string, towns: readonly Town[], itself: Town | null = null, limit = 3): Town[] {
  const wanted = normalizeDestination(shortPlaceName(name));
  const all = towns.filter((town) => plainName(town) === wanted && town.population > 0);
  const own = itself ?? all.find((town) => sameCountry(town.country, country)) ?? null;
  const seen = new Set(own ? [`${own.country}|${own.region}`] : []);
  return all
    .filter((town) => {
      const place = `${town.country}|${town.region}`;
      if (town === own || seen.has(place)) return false;
      seen.add(place);
      return town.population >= NOTABLE || (own !== null && weight(town) >= weight(own) / 10);
    })
    .slice(0, limit);
}

/** Moins loin, ce n'est pas une étape de plus ; plus loin, un nom partagé ne prouve rien. */
const NEXT_STOP_KM = [20, 300] as const;

/**
 * Road trip : la ville du même nom qui est vraiment sur la route, quand celle à laquelle on pense d'abord (`usual`) est bien plus loin des
 * autres étapes. « Sagres → Lagos » reste au Portugal, « Lyon → Valence » va dans la Drôme, « Barcelone → Valence » en Espagne.
 */
export function onTheWay(name: string, usual: GeoPoint, others: readonly GeoPoint[], towns: readonly Town[]): Town | null {
  const km = (point: GeoPoint) => Math.min(...others.map((other) => haversineMeters(point, other))) / 1000;
  const wanted = normalizeDestination(name);
  const usually = km(usual);
  const [nearest, farthest] = NEXT_STOP_KM;
  // Les plus grandes d'abord (`readTowns`).
  return (
    towns.find((town) => {
      if (plainName(town) !== wanted || town.population === 0) return false;
      const away = km(town.point);
      return away >= nearest && away <= farthest && usually > away * 3;
    }) ?? null
  );
}

/** Une ville porte aussi le nom d'une région ou d'un pays (« Ontario ») : proposée si elle est grande et ailleurs que son point. */
export function townsNamedLike(zone: Zone, towns: readonly Town[], limit = 2): Town[] {
  const name = normalizeDestination(zone.name);
  return towns
    .filter((town) => plainName(town) === name && weight(town) >= NOTABLE * 10 && haversineMeters(town.point, zone.point) > 5_000)
    .slice(0, limit);
}

/**
 * Villes qui commencent par ce qui est tapé, les plus peuplées d'abord (« grand bornand » trouve « Le Grand-Bornand »). Quand rien ne
 * commence ainsi, une faute de frappe est rattrapée (« Anecy » → Annecy).
 */
export function searchTowns(text: string, towns: readonly Town[], limit = 5): Town[] {
  const [query] = placeQueries(text);
  const typed = query?.inside ? `${query.name} ${query.inside}` : (query?.name ?? '');
  if (typed.length < 2) return [];
  const full = spelledOut(typed);
  const starts = towns.filter((town) =>
    namesOf(town).some((one) => one.startsWith(typed) || one.startsWith(full) || one.replace(ARTICLE, '').startsWith(full)),
  );
  if (starts.length > 0) return starts.slice(0, limit);
  return towns
    .flatMap((town) => {
      const distance = town.population > 0 ? looksLike(full, plainName(town)) : null;
      return distance === null ? [] : [{ town, distance }];
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit)
    .map(({ town }) => town);
}
