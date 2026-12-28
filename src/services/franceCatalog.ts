/** Le catalogue de toute la France, livré avec le site (`public/france/`) : quelques cases lues autour d'un point. Rien n'est demandé à un tiers. */
import {
  franceEnough,
  francePlaces,
  franceRounds,
  franceTiles,
  inFranceCatalog,
  layerOf,
  readFranceIndex,
  readFranceTile,
  type FranceIndex,
  type FranceLayer,
  type FranceTile,
} from '@/domain/franceCatalog';
import type { GeoPoint } from '@/domain/itinerary';
import { mergePlaces, type Place } from '@/domain/places';
import type { CatalogJob } from '@/domain/tripCatalog';

import { readOpen, siteFile } from './openFiles';

const WAIT_MS = 20_000;
/** Cases gardées en mémoire : de quoi passer d'une ville à l'autre sans tout relire. */
const KEPT = 40;

/** Métropole, puis les régions d'outre-mer : ailleurs, l'index n'est même pas demandé. [sud, ouest, nord, est] */
const BOXES: readonly (readonly [number, number, number, number])[] = [
  [41, -5.7, 51.6, 10],
  [14, -62, 18.3, -60.5],
  [1.5, -55, 6.5, -51],
  [-21.7, 55, -20.6, 56.2],
  [-13.3, 44.7, -12.3, 45.6],
];

let index: Promise<FranceIndex | null> | null = null;
const tiles = new Map<string, Promise<FranceTile | null>>();

function read<T>(path: string, take: (json: unknown) => T | null): Promise<T | null> {
  const url = siteFile(`france/${path}.json`);
  return url ? readOpen(url, WAIT_MS, 'default', async (answer) => take(await answer.json())) : Promise.resolve(null);
}

async function franceIndex(): Promise<FranceIndex | null> {
  index ??= read('index', readFranceIndex);
  const found = await index;
  // Sans réseau : on réessaiera.
  if (!found) index = null;
  return found;
}

async function tile(layer: FranceLayer, name: string): Promise<FranceTile | null> {
  const key = `${layer}/${name}`;
  const job = tiles.get(key) ?? read(key, readFranceTile);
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

/** Les lieux de cette partie du catalogue autour d'un point. `null` : hors de France, ou une case n'est pas arrivée. */
export async function francePart(job: CatalogJob, point: GeoPoint, snow = false): Promise<{ places: Place[]; at: string } | null> {
  if (!BOXES.some(([south, west, north, east]) => point.latitude >= south && point.latitude <= north && point.longitude >= west && point.longitude <= east)) return null;
  const known = await franceIndex();
  if (!known || !inFranceCatalog(known, point)) return null;
  let places: Place[] = [];
  for (const km of franceRounds(job)) {
    const read = await Promise.all(franceTiles(known, layerOf(job), point, km).map((name) => tile(layerOf(job), name)));
    if (read.some((one) => one === null)) return null;
    places = francePlaces(read as FranceTile[], job, point, km, snow);
    if (franceEnough(job, places)) break;
  }
  return { places, at: known.at };
}

/** Ce qu'il y a à faire et où manger autour d'une commune française, avant même d'avoir un voyage. Vide ailleurs, ou sans réseau. */
export async function franceAround(point: GeoPoint): Promise<Place[]> {
  const parts = await Promise.all((['visit', 'fun', 'extra', 'eat'] as const).map((job) => francePart(job, point)));
  return parts.reduce<Place[]>((all, part) => mergePlaces(all, part?.places ?? []), []);
}
