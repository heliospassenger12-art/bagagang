/**
 * Catalogue du séjour livré avec le site par cases : toute la France (`public/france/`, scripts/stay/france.mjs) et le reste du monde
 * (`public/monde/`, scripts/stay/monde.mjs). Dans chaque ville, visites, restos, loisirs et commerces sont là sans rien demander à
 * OpenStreetMap. Logique PURE.
 *
 * Une case de départ fait un demi-degré en France (« 45.5_6 »), quatre degrés ailleurs ; trop pleine, elle est coupée en quatre
 * (« 45.5_6-2 », puis « 45.5_6-20 »…) : 0 sud-ouest, 1 sud-est, 2 nord-ouest, 3 nord-est.
 */
import { haversineMeters, type GeoPoint } from './itinerary';
import { dailyGroupOf, EVERYDAY_KINDS, FUN_PARK_KINDS, isThrillKind, SNOW_KINDS, type Place, type PlaceKind } from './places';
import { CATALOG_PARTS, decodeCatalogPlace, lackingDailyGroups, type CatalogJob } from './tripCatalog';

/** `table` : restos et commerces, très nombreux, lus tout près d'abord. `sorties` : tout le reste, lu de plus loin. */
export const SITE_LAYERS = ['sorties', 'table'] as const;
export type SiteLayer = (typeof SITE_LAYERS)[number];
export const layerOf = (job: CatalogJob): SiteLayer => (job === 'eat' || job === 'daily' ? 'table' : 'sorties');

export const FRANCE_CELL = 0.5;
export const WORLD_CELL = 4;
/** Une case est relevée dès qu'une commune française est à moins de cela (en degrés) : tout est donc complet au moins jusque-là. */
export const FRANCE_MARGIN = 0.1;

export interface SiteIndex {
  /** Date des données. */
  at: string;
  /** Côté d'une case de départ, en degrés. */
  size: number;
  /** Cases de départ relevées, même vides (la mer) ; `null` : toute la Terre l'a été. */
  cells: ReadonlySet<string> | null;
  /** Fichiers qui existent. */
  tiles: Readonly<Record<SiteLayer, readonly string[]>>;
}

export type SiteTile = Partial<Record<CatalogJob, Place[]>>;

const JOBS: readonly CatalogJob[] = [...CATALOG_PARTS, 'daily'];
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every((one) => typeof one === 'string');

export function readSiteIndex(json: unknown): SiteIndex | null {
  const file = json as { at?: unknown; world?: unknown; cells?: unknown; sorties?: unknown; table?: unknown } | null;
  if (!file || typeof file.at !== 'string' || !Number.isFinite(Date.parse(file.at)) || !strings(file.sorties) || !strings(file.table)) return null;
  const world = file.world === true;
  if (!world && !strings(file.cells)) return null;
  return { at: file.at, size: world ? WORLD_CELL : FRANCE_CELL, cells: world ? null : new Set(file.cells as string[]), tiles: { sorties: file.sorties, table: file.table } };
}

/** Relit une case ; les lignes abîmées sont laissées. */
export function readSiteTile(json: unknown): SiteTile | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const tile: SiteTile = {};
  for (const job of JOBS) {
    const rows = (json as Record<string, unknown>)[job];
    if (Array.isArray(rows)) tile[job] = rows.map(decodeCatalogPlace).filter((place): place is Place => place !== null);
  }
  return tile;
}

/** La case de départ d'un point. */
export function siteCell(latitude: number, longitude: number, size: number): string {
  return `${Math.floor(latitude / size) * size}_${Math.floor(longitude / size) * size}`;
}

/** `true` : autour de ce point, tout a été relevé. */
export function inSiteCatalog({ cells, size }: SiteIndex, { latitude, longitude }: GeoPoint): boolean {
  return cells === null || [-FRANCE_MARGIN, FRANCE_MARGIN].every((dy) => [-FRANCE_MARGIN, FRANCE_MARGIN].every((dx) => cells.has(siteCell(latitude + dy, longitude + dx, size))));
}

/** Cadre d'une case : sud, ouest, taille. */
export function tileBox(tile: string, start: number): { south: number; west: number; size: number } {
  const cut = tile.indexOf('-', tile.indexOf('_') + 2);
  const [base, path] = cut < 0 ? [tile, ''] : [tile.slice(0, cut), tile.slice(cut + 1)];
  let [south, west] = base.split('_').map(Number);
  let size = start;
  for (const quarter of path) {
    size /= 2;
    if (quarter === '2' || quarter === '3') south += size;
    if (quarter === '1' || quarter === '3') west += size;
  }
  return { south, west, size };
}

/** Les cases qui touchent le cercle (son carré). */
export function siteTiles(index: SiteIndex, layer: SiteLayer, { latitude, longitude }: GeoPoint, km: number): string[] {
  const dy = km / 111;
  const dx = km / (111 * Math.max(0.05, Math.cos((latitude * Math.PI) / 180)));
  return index.tiles[layer].filter((tile) => {
    const { south, west, size } = tileBox(tile, index.size);
    if (south > latitude + dy || south + size < latitude - dy) return false;
    // Un tour de Terre en plus ou en moins : les Fidji sont des deux côtés de la ligne de changement de date.
    return [-360, 0, 360].some((turn) => west + turn <= longitude + dx && west + turn + size >= longitude - dx);
  });
}

/** Jusqu'où l'on va pour cela (km), et combien on en garde : les plus proches. */
type Rule = readonly [family: string, km: number, most: number];
const WATER: readonly PlaceKind[] = ['beach', 'swimming', 'harbor', 'waterSport'];
/** Les lacs à part : une plage ne perd plus sa place pour cinquante étangs. */

function ruleFor(job: CatalogJob, place: Place): Rule {
  const { kind } = place;
  switch (job) {
    case 'visit':
      if (FUN_PARK_KINDS.includes(kind)) return ['parcs', 30, 60];
      if (WATER.includes(kind)) return ['eau', 20, 80];
      if (kind === 'lake') return ['lacs', 20, 30];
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

/** Par régime et par cuisine, ce qu'on garde EN PLUS des tables les plus proches : la fondue ou le végan est souvent un peu plus loin. */
const PER_DIET = 40;
const PER_CUISINE = 10;
const RARE_KM = 15;
/** Les autres raisons de garder un resto : tant qu'une seule a de la place, il reste. */
const alsoFor = (job: CatalogJob, place: Place): (readonly [family: string, most: number])[] =>
  job === 'eat' ? [...(place.diets ?? []).map((diet) => [diet, PER_DIET] as const), ...(place.cuisines ?? []).map((cuisine) => [cuisine, PER_CUISINE] as const)] : [];

/** Restos et commerces : tout près d'abord, plus loin seulement s'il en manque. Le reste se lit en une fois. */
export const siteRounds = (job: CatalogJob): readonly number[] => (layerOf(job) === 'table' ? [3, 8, 15] : [30]);
const TABLES_ENOUGH = 40;
/** Assez de tables À MOINS de `km` (les cuisines rares gardées plus loin ne comptent pas), ou de commerces de chaque sorte. */
export function siteEnough(job: CatalogJob, places: readonly Place[], point: GeoPoint, km: number): boolean {
  return job === 'daily' ? lackingDailyGroups(places).length === 0 : places.filter((place) => haversineMeters(point, place) <= km * 1000).length >= TABLES_ENOUGH;
}

/** Ce que ces cases ont pour cette demande, du plus proche au plus loin. `snow` : avec les loueurs et les écoles de ski. */
export function sitePlaces(tiles: readonly SiteTile[], job: CatalogJob, point: GeoPoint, km: number, snow = false): Place[] {
  const near: { place: Place; meters: number; rule: Rule; inside: boolean }[] = [];
  const ids = new Set<string>();
  for (const place of tiles.flatMap((tile) => tile[job] ?? [])) {
    if (ids.has(place.id) || (!snow && place.kind !== 'iceRink' && SNOW_KINDS.includes(place.kind))) continue;
    ids.add(place.id);
    const rule = ruleFor(job, place);
    const meters = haversineMeters(point, place);
    const inside = meters <= Math.min(km, rule[1]) * 1000;
    // Déjà dans les cases lues : une cuisine ou un régime rare compte même au-delà du cercle des tables.
    if (inside || (meters <= RARE_KM * 1000 && alsoFor(job, place).length > 0)) near.push({ place, meters, rule, inside });
  }
  const kept = new Map<string, number>();
  return near
    // Un grand stade passe avant les petits terrains du quartier : à Paris, il y en a bien plus que la limite.
    .sort((a, b) => (job === 'sport' ? (b.place.capacity ?? 0) - (a.place.capacity ?? 0) : 0) || a.meters - b.meters)
    .filter(({ place, rule: [family, , most], inside }) => {
      const wanted = [...(inside ? [[family, most] as const] : []), ...alsoFor(job, place)];
      const keep = wanted.some(([key, room]) => (kept.get(key) ?? 0) < room);
      if (keep) for (const [key] of wanted) kept.set(key, (kept.get(key) ?? 0) + 1);
      return keep;
    })
    .map(({ place }) => place);
}
