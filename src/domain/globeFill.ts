/**
 * Ce que le globe montre ENTRE la Terre entière et la rue : lieux et villes du monde entier, de plus en plus nombreux à mesure que l'on
 * s'approche (`public/globe/`, scripts/stay/globe.mjs). Logique PURE. De près, le globe lit les mêmes fichiers que les voyages.
 */
import { PLACE_FAMILIES, type PlaceFamily } from './globe';
import { isValidLatitude, isValidLongitude } from './itinerary';
import type { Place } from './places';
import { readSight } from './sights';
import { decodeCatalogPlace } from './tripCatalog';

/** Un étage : jusqu'à quel zoom il sert, le côté de ses fichiers et, à l'écriture, celui des cases où chaque famille garde ses plus connus (degrés). */
interface FillTier {
  below: number;
  /** 0 : toute la Terre dans un seul fichier. */
  tile: number;
  cell: number;
  /** Combien par famille et par case. */
  most: number;
}
export const FILL_TIERS: readonly FillTier[] = [
  { below: 4.3, tile: 0, cell: 3, most: 2 },
  { below: 6.6, tile: 10, cell: 0.6, most: 1 },
  { below: 10.5, tile: 3, cell: 0.11, most: 2 },
];

/** L'étage de ce zoom ; `-1` : on voit déjà les rues. */
export const fillTier = (zoom: number): number => FILL_TIERS.findIndex(({ below }) => zoom < below);

const round = (degrees: number, size: number): number => Math.floor(degrees / size) * size;
const turned = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180;

/** Le fichier où ce point est rangé : « 0 », « 1/40_0 », « 2/45_6 ». */
export function fillTile(tier: number, lat: number, lon: number): string {
  const size = FILL_TIERS[tier].tile;
  return size === 0 ? '0' : `${tier}/${round(lat, size)}_${round(turned(lon), size)}`;
}

/** Ce que l'on voit : le milieu, puis la demi-hauteur et la demi-largeur en degrés. */
export interface FillView {
  lon: number;
  lat: number;
  dLat: number;
  dLon: number;
}

const KM_PER_DEGREE = 111.19;
/** `tall` : hauteur de l'écran pour une largeur de 1. Penchée, la carte montre plus loin : une marge couvre le tout. */
export function fillView(lon: number, lat: number, spanKm: number, tall: number): FillView {
  const half = (spanKm / 2 / KM_PER_DEGREE) * 1.25;
  return { lon, lat, dLat: Math.min(90, half * tall), dLon: Math.min(180, half / Math.max(0.15, Math.cos((lat * Math.PI) / 180))) };
}

const apart = (a: number, b: number): number => Math.abs(turned(a - b));
export const inView = ({ lon, lat, dLat, dLon }: FillView, at: { latitude: number; longitude: number }): boolean => Math.abs(at.latitude - lat) <= dLat && apart(at.longitude, lon) <= dLon;

/** Les fichiers à lire pour cette vue, les plus proches du milieu d'abord, jamais plus de `most`. */
export function fillTiles(tier: number, { lon, lat, dLat, dLon }: FillView, most = 12): string[] {
  const size = FILL_TIERS[tier].tile;
  if (size === 0) return ['0'];
  const found = new Map<string, number>();
  for (let y = round(Math.max(-89, lat - dLat), size); y <= Math.min(89, lat + dLat); y += size)
    for (let x = round(lon - dLon, size); x <= lon + dLon; x += size)
      found.set(fillTile(tier, y + size / 2, x + size / 2), Math.abs(y + size / 2 - lat) + Math.abs(x + size / 2 - lon));
  return [...found].sort((a, b) => a[1] - b[1]).slice(0, most).map(([name]) => name);
}

/** Une ville du globe : de quoi la nommer, y créer un voyage, et ce qu'elle a à moins de `TOWN_KM`. */
export interface FillTown {
  name: string;
  country: string;
  region: string;
  latitude: number;
  longitude: number;
  population: number;
  counts: Readonly<Record<PlaceFamily, number>>;
}
/** « À moins de 10 km » : ce que comptent les pastilles d'une ville. */
export const TOWN_KM = 10;

export interface FillPlace {
  place: Place;
  weight: number;
}
export interface FillFile {
  places: FillPlace[];
  towns: FillTown[];
  /** Le fichier de la Terre entière : combien de lieux les catalogues ont en tout, par famille. */
  totals?: Readonly<Record<PlaceFamily, number>>;
}

/** Un lieu de Wikidata est rangé sous son genre (« museum »), un lieu d'OpenStreetMap sous « .museum ». */
function readPlace(code: string, row: unknown): FillPlace[] {
  if (!Array.isArray(row)) return [];
  const [id, name, lat, lon, weight] = row as unknown[];
  if (typeof weight !== 'number') return [];
  const place = code.startsWith('.') ? decodeCatalogPlace([id, name, code.slice(1), lat, lon]) : (readSight([code, id, name, lat, lon, Math.round(weight), 0])?.place ?? null);
  // Ce poids range les épingles ; la vraie renommée vient avec la fiche du lieu, quand on le touche.
  return place ? [{ place: { ...place, fame: undefined, escaleStars: null }, weight }] : [];
}

const perFamily = (numberOf: (family: PlaceFamily, at: number) => unknown): Record<PlaceFamily, number> =>
  Object.fromEntries(
    PLACE_FAMILIES.map((family, at) => {
      const found = numberOf(family, at);
      return [family, typeof found === 'number' ? found : 0];
    }),
  ) as Record<PlaceFamily, number>;

function readTown(row: unknown): FillTown[] {
  if (!Array.isArray(row)) return [];
  const [name, country, region, latitude, longitude, population, counts] = row as unknown[];
  if (typeof name !== 'string' || typeof country !== 'string' || typeof region !== 'string' || typeof population !== 'number') return [];
  if (!isValidLatitude(latitude) || !isValidLongitude(longitude) || !Array.isArray(counts)) return [];
  const byFamily = perFamily((_, at) => (counts as unknown[])[at]);
  return [{ name, country, region, latitude, longitude, population, counts: byFamily }];
}

/** Relit un fichier ; une ligne abîmée est sautée. */
export function readFill(json: unknown): FillFile | null {
  const file = json as { places?: unknown; towns?: unknown; totals?: unknown } | null;
  if (!file || typeof file !== 'object' || typeof file.places !== 'object' || !file.places || !Array.isArray(file.towns)) return null;
  const places = Object.entries(file.places).flatMap(([code, rows]) => (Array.isArray(rows) ? rows.flatMap((row: unknown) => readPlace(code, row)) : []));
  const totals = file.totals && typeof file.totals === 'object' ? (file.totals as Record<string, unknown>) : null;
  return { places, towns: file.towns.flatMap(readTown), ...(totals ? { totals: perFamily((family) => totals[family]) } : null) };
}

/** Une ville passe après ce qu'on y va voir : de loin, on lit « Tour Eiffel » autant que « Lyon ». */
export const townWeight = ({ population }: Pick<FillTown, 'population'>): number => Math.sqrt(population) / 25;

/** Genres que le globe ne montre pas : le quotidien et les services, utiles une fois sur place. */
const EVERYDAY: ReadonlySet<string> = new Set([
  'supermarket', 'grocery', 'bakery', 'pharmacy', 'vet', 'petShop', 'adaptedToilets', 'medicalShop', 'travelAgency', 'gym', 'dogPark', 'playground', 'library', 'skiShop', 'skiSchool',
]);
export const onGlobe = (kind: string): boolean => !EVERYDAY.has(kind);

const KIND_WEIGHT: Partial<Record<Place['kind'], number>> = { beach: 12, swimming: 6, themePark: 12, waterPark: 12, zoo: 12, aquarium: 14, museum: 9, market: 8, winery: 5, harbor: 5, opera: 10, theatre: 5, park: 2, church: 2, monument: 3, viewpoint: 4, lake: 4 };
/** De près : un lieu connu par sa renommée ; sinon les mieux décrits de leur genre passent devant. Jamais une note. */
export function closeWeight(place: Place): number {
  const told = (place.wikidata ? 3 : 0) + (place.website ? 2 : 0) + (place.hours ? 1 : 0) + (place.label ? 4 : 0) + (place.themes.includes('localFood') ? 2 : 0);
  return (place.fame ?? 0) + (KIND_WEIGHT[place.kind] ?? 3) + told;
}

/** Au plus `each` lieux par petit carré de la vue, les plus lourds d'abord : autant à voir partout, sans noyer la carte. */
export function spreadOut<T extends { weight: number; lat: number; lon: number }>(list: readonly T[], view: FillView, columns: number, each: number, most: number): T[] {
  const cell = (view.dLon * 2) / columns;
  const flat = cell * Math.max(0.15, Math.cos((view.lat * Math.PI) / 180));
  const taken = new Map<string, number>();
  const kept: T[] = [];
  for (const one of [...list].sort((a, b) => b.weight - a.weight)) {
    if (kept.length >= most) break;
    const key = `${Math.floor(one.lat / flat)}_${Math.floor(one.lon / cell)}`;
    const count = taken.get(key) ?? 0;
    if (count >= each) continue;
    taken.set(key, count + 1);
    kept.push(one);
  }
  return kept;
}
