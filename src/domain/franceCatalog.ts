/**
 * Catalogue du séjour de TOUTE la France, livré avec le site par cases (`public/france/`, scripts/stay/france.mjs) : dans chaque
 * commune, visites, restos, loisirs et commerces sont là sans rien demander à OpenStreetMap. Logique PURE.
 *
 * Une case de départ fait un demi-degré (« 45.5_6 ») ; trop pleine, elle est coupée en quatre (« 45.5_6-2 », puis « 45.5_6-20 »…) :
 * 0 sud-ouest, 1 sud-est, 2 nord-ouest, 3 nord-est.
 */
import { haversineMeters, type GeoPoint } from './itinerary';
import { dailyGroupOf, EVERYDAY_KINDS, FUN_PARK_KINDS, isThrillKind, SNOW_KINDS, type Place, type PlaceKind } from './places';
import { CATALOG_PARTS, decodeCatalogPlace, lackingDailyGroups, type CatalogJob } from './tripCatalog';

/** `table` : restos et commerces, très nombreux, lus tout près d'abord. `sorties` : tout le reste, lu de plus loin. */
export const FRANCE_LAYERS = ['sorties', 'table'] as const;
export type FranceLayer = (typeof FRANCE_LAYERS)[number];
export const layerOf = (job: CatalogJob): FranceLayer => (job === 'eat' || job === 'daily' ? 'table' : 'sorties');

export const FRANCE_CELL = 0.5;
/** Une case est relevée dès qu'une commune française est à moins de cela (en degrés) : tout est donc complet au moins jusque-là. */
export const FRANCE_MARGIN = 0.1;

export interface FranceIndex {
  /** Date des données. */
  at: string;
  /** Cases de départ relevées, même vides (la mer). */
  cells: ReadonlySet<string>;
  /** Fichiers qui existent. */
  tiles: Readonly<Record<FranceLayer, readonly string[]>>;
}

export type FranceTile = Partial<Record<CatalogJob, Place[]>>;

const JOBS: readonly CatalogJob[] = [...CATALOG_PARTS, 'daily'];
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every((one) => typeof one === 'string');

export function readFranceIndex(json: unknown): FranceIndex | null {
  const file = json as { at?: unknown; cells?: unknown; sorties?: unknown; table?: unknown } | null;
  if (!file || typeof file.at !== 'string' || !Number.isFinite(Date.parse(file.at)) || !strings(file.cells) || !strings(file.sorties) || !strings(file.table)) return null;
  return { at: file.at, cells: new Set(file.cells), tiles: { sorties: file.sorties, table: file.table } };
}

/** Relit une case ; les lignes abîmées sont laissées. */
export function readFranceTile(json: unknown): FranceTile | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const tile: FranceTile = {};
  for (const job of JOBS) {
    const rows = (json as Record<string, unknown>)[job];
    if (Array.isArray(rows)) tile[job] = rows.map(decodeCatalogPlace).filter((place): place is Place => place !== null);
  }
  return tile;
}

/** La case de départ d'un point. */
export function franceCell(latitude: number, longitude: number): string {
  return `${Math.floor(latitude / FRANCE_CELL) * FRANCE_CELL}_${Math.floor(longitude / FRANCE_CELL) * FRANCE_CELL}`;
}

/** `true` : autour de ce point, tout a été relevé. Une ville étrangère loin de la frontière n'en est pas. */
export function inFranceCatalog(index: FranceIndex, { latitude, longitude }: GeoPoint): boolean {
  return [-FRANCE_MARGIN, FRANCE_MARGIN].every((dy) => [-FRANCE_MARGIN, FRANCE_MARGIN].every((dx) => index.cells.has(franceCell(latitude + dy, longitude + dx))));
}

/** Cadre d'une case : sud, ouest, taille. */
export function tileBox(tile: string): { south: number; west: number; size: number } {
  const cut = tile.indexOf('-', tile.indexOf('_') + 2);
  const [base, path] = cut < 0 ? [tile, ''] : [tile.slice(0, cut), tile.slice(cut + 1)];
  let [south, west] = base.split('_').map(Number);
  let size = FRANCE_CELL;
  for (const quarter of path) {
    size /= 2;
    if (quarter === '2' || quarter === '3') south += size;
    if (quarter === '1' || quarter === '3') west += size;
  }
  return { south, west, size };
}

/** Les cases qui touchent le cercle (son carré). */
export function franceTiles(index: FranceIndex, layer: FranceLayer, { latitude, longitude }: GeoPoint, km: number): string[] {
  const dy = km / 111;
  const dx = km / (111 * Math.max(0.05, Math.cos((latitude * Math.PI) / 180)));
  return index.tiles[layer].filter((tile) => {
    const { south, west, size } = tileBox(tile);
    return south <= latitude + dy && south + size >= latitude - dy && west <= longitude + dx && west + size >= longitude - dx;
  });
}

/** Jusqu'où l'on va pour cela (km), et combien on en garde : les plus proches. */
type Rule = readonly [family: string, km: number, most: number];
const WATER: readonly PlaceKind[] = ['beach', 'swimming', 'harbor', 'waterSport'];

function ruleFor(job: CatalogJob, place: Place): Rule {
  const { kind } = place;
  switch (job) {
    case 'visit':
      if (FUN_PARK_KINDS.includes(kind)) return ['parcs', 30, 60];
      if (WATER.includes(kind)) return ['eau', 20, 80];
      if (kind === 'park') return ['jardins', 8, 60];
      // À part : une grande ville a quarante églises avant son premier musée.
      return kind === 'church' || kind === 'market' ? [kind, 15, 40] : ['visites', 15, 200];
    case 'eat':
      return place.themes.includes('localFood') ? ['du coin', 15, 80] : ['tables', 15, 250];
    case 'fun':
      if ((EVERYDAY_KINDS as readonly PlaceKind[]).includes(kind)) return [kind, 15, 25];
      return kind === 'gym' ? ['sport', 8, 60] : ['loisirs', 25, 200];
    case 'sport':
      return ['stades', 20, 60];
    case 'extra':
      if (isThrillKind(kind)) return ['sensations', 25, 100];
      return kind === 'dogPark' ? ['chiens', 10, 30] : ['jeux', 6, 80];
    case 'guide':
      return kind === 'guide' ? ['guides', 30, 60] : ['agences', 15, 40];
    case 'daily':
      return [dailyGroupOf(kind) ?? 'autre', 15, 80];
  }
}

/** Restos et commerces : tout près d'abord, plus loin seulement s'il en manque. Le reste se lit en une fois. */
export const franceRounds = (job: CatalogJob): readonly number[] => (layerOf(job) === 'table' ? [3, 8, 15] : [30]);
const TABLES_ENOUGH = 40;
export function franceEnough(job: CatalogJob, places: readonly Place[]): boolean {
  return job === 'daily' ? lackingDailyGroups(places).length === 0 : places.length >= TABLES_ENOUGH;
}

/** Ce que ces cases ont pour cette demande, du plus proche au plus loin. `snow` : avec les loueurs et les écoles de ski. */
export function francePlaces(tiles: readonly FranceTile[], job: CatalogJob, point: GeoPoint, km: number, snow = false): Place[] {
  const near: { place: Place; meters: number; rule: Rule }[] = [];
  const ids = new Set<string>();
  for (const place of tiles.flatMap((tile) => tile[job] ?? [])) {
    if (ids.has(place.id) || (!snow && place.kind !== 'iceRink' && SNOW_KINDS.includes(place.kind))) continue;
    ids.add(place.id);
    const rule = ruleFor(job, place);
    const meters = haversineMeters(point, place);
    if (meters <= Math.min(km, rule[1]) * 1000) near.push({ place, meters, rule });
  }
  const kept = new Map<string, number>();
  return near
    .sort((a, b) => a.meters - b.meters)
    .filter(({ rule: [family, , most] }) => {
      const count = (kept.get(family) ?? 0) + 1;
      kept.set(family, count);
      return count <= most;
    })
    .map(({ place }) => place);
}
