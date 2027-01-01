/**
 * Le catalogue du séjour livré avec le site : la France (`public/france/`), sinon le reste du monde (`public/monde/`). Quelques cases
 * lues autour d'un point, rien n'est demandé à un tiers. Au ski, le fichier de la station (`public/neige/`) s'y ajoute.
 */
import { skiResorts } from '@/data/ski';
import {
  siteEnough,
  sitePlaces,
  siteRounds,
  siteTiles,
  inSiteCatalog,
  layerOf,
  readSiteIndex,
  readSiteTile,
  type SiteIndex,
  type SiteLayer,
  type SiteTile,
} from '@/domain/siteCatalog';
import { countryIn, readCountryGrid, withHomeFood, type CountryGrid } from '@/domain/homeFood';
import type { GeoPoint } from '@/domain/itinerary';
import { mergePlaces, type Place } from '@/domain/places';
import { resortAt } from '@/domain/resortStay';
import { decodeCatalogPlace, type CatalogJob } from '@/domain/tripCatalog';

import { readOpen, siteFile } from './openFiles';

const WAIT_MS = 20_000;
/** Cases gardées en mémoire : de quoi passer d'une ville à l'autre sans tout relire. */
const KEPT = 40;

/** Une vue de ville touche rarement plus de cases par sorte. */
const MOST_TILES = 9;

type Region = 'france' | 'monde';
/** Métropole, puis les régions d'outre-mer : ailleurs, l'index de la France n'est même pas demandé. [sud, ouest, nord, est] */
const FRANCE_BOXES: readonly (readonly [number, number, number, number])[] = [
  [41, -5.7, 51.6, 10],
  [14, -62, 18.3, -60.5],
  [1.5, -55, 6.5, -51],
  [-21.7, 55, -20.6, 56.2],
  [-13.3, 44.7, -12.3, 45.6],
];

const indexes = new Map<Region, Promise<SiteIndex | null>>();
const tiles = new Map<string, Promise<SiteTile | null>>();

/** `absent` : ce que veut dire un fichier qui n'existe pas (par défaut : pas de réponse). */
function read<T>(path: string, take: (json: unknown) => T | null, absent: T | null = null): Promise<T | null> {
  const url = siteFile(`${path}.json`);
  return url ? readOpen(url, WAIT_MS, 'default', async (answer) => take(await answer.json()), undefined, absent) : Promise.resolve(null);
}

async function siteIndex(region: Region): Promise<SiteIndex | null> {
  const job = indexes.get(region) ?? read(`${region}/index`, readSiteIndex);
  indexes.set(region, job);
  const found = await job;
  // Sans réseau : on réessaiera.
  if (!found) indexes.delete(region);
  return found;
}

async function tile(region: Region, layer: SiteLayer, name: string): Promise<SiteTile | null> {
  const key = `${region}/${layer}/${name}`;
  const job = tiles.get(key) ?? read(key, readSiteTile);
  tiles.delete(key);
  tiles.set(key, job);
  for (const old of tiles.keys()) {
    if (tiles.size <= KEPT) break;
    tiles.delete(old);
  }
  const found = await job;
  if (!found) tiles.delete(key);
  return found;
}

/** Le relevé qui couvre ce point. `null` : pas de réponse. */
async function catalogOf(point: GeoPoint): Promise<{ region: Region; index: SiteIndex } | null> {
  if (FRANCE_BOXES.some(([south, west, north, east]) => point.latitude >= south && point.latitude <= north && point.longitude >= west && point.longitude <= east)) {
    const france = await siteIndex('france');
    if (!france) return null;
    if (inSiteCatalog(france, point)) return { region: 'france', index: france };
  }
  const index = await siteIndex('monde');
  return index && { region: 'monde', index };
}

let village: { id: string; job: Promise<Place[] | null> } | null = null;
/** Boutiques et activités au pied de la station (`scripts/stay/stations.mjs`), les plus proches d'abord. `[]` : pas de station ici ; `null` : pas de réponse. */
async function resortVillage(point: GeoPoint): Promise<Place[] | null> {
  const resort = resortAt(point, skiResorts());
  if (!resort) return [];
  if (village?.id !== resort.id)
    village = {
      id: resort.id,
      job: read(`neige/${resort.id}`, (json) => {
        const rows = (json as { rows?: unknown } | null)?.rows;
        return Array.isArray(rows) ? rows.map(decodeCatalogPlace).filter((place): place is Place => place !== null) : null;
        // Station pas encore relevée : les loisirs des cases suffisent.
      }, []),
    };
  const found = await village.job;
  if (!found) village = null;
  return found;
}

let grid: Promise<CountryGrid | null> | null = null;
/** « Plats typiques » : la cuisine du pays, mangée dans ce pays. Sans la grille (pas de réseau), la liste est rendue telle quelle. */
export async function markHomeFood(places: Place[], point: GeoPoint): Promise<Place[]> {
  if (!places.some((place) => place.cuisines)) return places;
  grid ??= read('monde/pays', readCountryGrid);
  const found = await grid;
  if (!found) grid = null;
  return found ? withHomeFood(places, countryIn(found, point)) : places;
}

/** Les lieux de cette partie du catalogue autour d'un point. `null` : une case n'est pas arrivée. */
export async function sitePart(job: CatalogJob, point: GeoPoint, snow = false): Promise<{ places: Place[]; at: string } | null> {
  const known = await catalogOf(point);
  if (!known) return null;
  const { region, index } = known;
  const beside = snow && job === 'fun' ? await resortVillage(point) : [];
  if (!beside) return null;
  let places: Place[] = [];
  for (const km of siteRounds(job)) {
    const read = await Promise.all(siteTiles(index, layerOf(job), point, km).map((name) => tile(region, layerOf(job), name)));
    if (read.some((one) => one === null)) return null;
    places = sitePlaces(read as SiteTile[], job, point, km, snow);
    if (siteEnough(job, places, point, km)) break;
  }
  if (job === 'eat' && region === 'monde') places = await markHomeFood(places, point);
  return { places: mergePlaces(beside, places), at: index.at };
}

/** Tout ce que les fichiers ont dans ce coin, sans tri : le globe choisit lui-même ce qu'il montre. `tables` : avec les restos. */
export async function siteCorner(point: GeoPoint, km: number, tables: boolean): Promise<Place[]> {
  const known = await catalogOf(point);
  if (!known) return [];
  const { region, index } = known;
  const layers: readonly SiteLayer[] = tables ? ['sorties', 'table'] : ['sorties'];
  const found = await Promise.all(layers.flatMap((layer) => siteTiles(index, layer, point, km).slice(0, MOST_TILES).map((name) => tile(region, layer, name))));
  const places = found.flatMap((one) => (one ? [...(one.visit ?? []), ...(one.fun ?? []), ...(one.extra ?? []), ...(one.sport ?? []), ...(one.eat ?? [])] : []));
  return tables && region === 'monde' ? markHomeFood(places, point) : places;
}

/** Ce qu'il y a à faire et où manger autour d'une ville, avant même d'avoir un voyage. `snow` : une station de ski. Vide sans réseau. */
export async function siteAround(point: GeoPoint, snow = false): Promise<Place[]> {
  const parts = await Promise.all((['visit', 'fun', 'extra', 'eat'] as const).map((job) => sitePart(job, point, snow)));
  return parts.reduce<Place[]>((all, part) => mergePlaces(all, part?.places ?? []), []);
}
