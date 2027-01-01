/**
 * « Je cherche des idées » : les pages du monde, des continents et des pays, posées avec le site (docs/villes/pays.py). Logique PURE.
 * « Connu » = nombre d'articles, jamais une note. Jamais de prix, d'horaires ni d'adresse.
 */
import { normalizeDestination } from './destinations';
import { isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';
import type { CommonsPhoto } from './placePhotos';
import { readSight, type Sight } from './sights';
import { isTopKind, type Continent, type TopKind } from './tops';

/** Un lieu, son pays, et la ville où poser son voyage. */
export interface Idea extends Sight {
  photo: CommonsPhoto;
  country: string;
  /** '' : aucune ville proche. */
  town: string;
}

export interface IdeaCity {
  name: string;
  country: string;
  region: string;
  point: GeoPoint;
  population: number;
}

export interface IdeaLists {
  /** Les plus connus. */
  sights: Idea[];
  /** Les insolites. */
  odd: Idea[];
}

export interface CountryIdeas extends IdeaLists {
  cities: IdeaCity[];
  /** Les tops qui ont au moins trois lieux ici, les plus fournis d'abord. */
  tops: TopKind[];
}

export interface CountryTile {
  code: string;
  continent: Continent;
  /** Pour ranger les pays : les articles de leurs lieux les plus connus. */
  fame: number;
  photo: Sight['photo'] | null;
}

const text = (value: unknown): string => (typeof value === 'string' ? value : '');
const isCode = (value: unknown): value is string => typeof value === 'string' && /^[A-Z]{2}$/.test(value);
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const field = (json: unknown, key: string): unknown[] => (json && typeof json === 'object' ? list((json as Record<string, unknown>)[key]) : []);

function readIdeas(rows: readonly unknown[]): Idea[] {
  return rows.flatMap((row) => {
    const sight = readSight(row);
    const [country, town] = list(row).slice(8);
    return sight?.photo && isCode(country) ? [{ place: sight.place, photo: sight.photo, country, town: text(town) }] : [];
  });
}

/** Une page du monde ou d'un continent ; une ligne abîmée est sautée. */
export function readLists(json: unknown): IdeaLists {
  return { sights: readIdeas(field(json, 'lieux')), odd: readIdeas(field(json, 'insolites')) };
}

export function readCountry(json: unknown, country: string): CountryIdeas {
  const cities = field(json, 'villes').flatMap((row) => {
    const [name, region, latitude, longitude, population] = list(row);
    if (!text(name) || !isValidLatitude(latitude) || !isValidLongitude(longitude)) return [];
    return [{ name: text(name), country, region: text(region), point: { latitude, longitude }, population: typeof population === 'number' ? population : 0 }];
  });
  const tops = field(json, 'tops').flatMap((row) => {
    const [kind] = list(row);
    return isTopKind(kind) ? [kind] : [];
  });
  return { ...readLists(json), cities, tops };
}

const CONTINENTS: readonly unknown[] = ['EU', 'AF', 'AS', 'NA', 'SA', 'OC'];

export function readCountries(json: unknown): CountryTile[] {
  return list(json).flatMap((row) => {
    const [code, continent, , fame, photo] = list(row);
    if (!isCode(code) || !CONTINENTS.includes(continent)) return [];
    return [{ code, continent: continent as Continent, fame: typeof fame === 'number' ? fame : 0, photo: Array.isArray(photo) ? (photo as unknown as Sight['photo']) : null }];
  });
}

/** Pays d'un continent (ou de tous), les plus riches en lieux connus d'abord. */
export function countriesOf(tiles: readonly CountryTile[], continent: Continent | null): CountryTile[] {
  return tiles.filter((tile) => !continent || tile.continent === continent).sort((a, b) => b.fame - a.fame || a.code.localeCompare(b.code));
}

/** Pays dont le nom, ou un de ses mots, commence par ce qui est tapé : « jap », « unis », « Bas ». */
export function searchCountries(typed: string, names: Readonly<Record<string, string>>, codes: readonly string[], limit = 4): string[] {
  const wanted = normalizeDestination(typed);
  if (wanted.length < 2) return [];
  const score = (code: string) => {
    const name = normalizeDestination(names[code] ?? '');
    return name.startsWith(wanted) ? 0 : ` ${name}`.includes(` ${wanted}`) ? 1 : 2;
  };
  return codes
    .filter((code) => score(code) < 2)
    .sort((a, b) => score(a) - score(b) || (names[a] ?? '').localeCompare(names[b] ?? '', 'fr'))
    .slice(0, limit);
}

/** Ce que l'on écrit dans « Où allez-vous ? » : la ville la plus proche, sinon le pays. */
export function ideaDestination(town: string, country: string): string {
  if (!town) return country;
  return country.includes(town) ? town : `${town}, ${country}`;
}
