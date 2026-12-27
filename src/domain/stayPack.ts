/**
 * Catalogue du séjour préparé d'avance (`scripts/stay/preparer.mjs`) et livré avec le site, une destination par fichier. Il
 * contient ce que l'app aurait demandé elle-même à OpenStreetMap autour du même centre. Logique PURE.
 */
import { haversineMeters, isValidLatitude, isValidLongitude, type GeoPoint } from './itinerary';
import { DAILY_GROUPS, dailyGroupOf, type Place } from './places';
import { CATALOG_PARTS, DAILY_RINGS_KM, decodeCatalogPlace, lackingDailyGroups, type CatalogPart, type CatalogTask } from './tripCatalog';

/** Commerces utiles : le fichier les a TOUS jusqu'à cette distance du centre. */
export const PACK_DAILY_KM = 6;
/** Au plus tant d'adresses par famille gardées sur le téléphone, les plus proches. */
const DAILY_KEPT = 80;

export interface StayPack {
  center: GeoPoint;
  /** Date des données. */
  at: string;
  parts: Record<CatalogPart, Place[]>;
  daily: Place[];
}

/** Centre écrit dans le nom du fichier (« 45.764,4.836 »). */
export function packCenter(key: string): GeoPoint | null {
  const [latitude, longitude] = key.split(',').map(Number);
  return isValidLatitude(latitude) && isValidLongitude(longitude) ? { latitude, longitude } : null;
}

function decodeAll(rows: unknown): Place[] | null {
  return Array.isArray(rows) ? rows.map(decodeCatalogPlace).filter((place): place is Place => place !== null) : null;
}

/** Relit un fichier. `null` s'il est abîmé ou incomplet : l'app demande alors à OpenStreetMap, comme avant. */
export function readStayPack(key: string, json: unknown): StayPack | null {
  const center = packCenter(key);
  const file = json as { v?: unknown; at?: unknown; parts?: Record<string, unknown>; daily?: unknown } | null;
  if (!center || !file || file.v !== 1 || typeof file.at !== 'string' || !Number.isFinite(Date.parse(file.at))) return null;
  const parts: Partial<Record<CatalogPart, Place[]>> = {};
  for (const job of CATALOG_PARTS) {
    const places = decodeAll(file.parts?.[job]);
    if (!places) return null;
    parts[job] = places;
  }
  const daily = decodeAll(file.daily);
  return daily && { center, at: file.at, parts: parts as Record<CatalogPart, Place[]>, daily };
}

/**
 * Le fichier qui peut servir cette demande : le même centre ; pour les commerces utiles, le centre le plus proche dont le cercle
 * couvre encore les environs du logement. `null` : aucun.
 */
export function packKeyFor(task: Pick<CatalogTask, 'job' | 'key' | 'point' | 'snow'>, keys: readonly string[]): string | null {
  // Les fichiers n'ont pas les loueurs ni les écoles de ski.
  if (task.job === 'fun' && task.snow) return null;
  if (keys.includes(task.key)) return task.key;
  if (task.job !== 'daily') return null;
  let best: string | null = null;
  let bestMeters = (PACK_DAILY_KM - DAILY_RINGS_KM[0]) * 1000;
  for (const key of keys) {
    const center = packCenter(key);
    const meters = center ? haversineMeters(center, task.point) : Infinity;
    if (meters <= bestMeters) {
      best = key;
      bestMeters = meters;
    }
  }
  return best;
}

/** Les lieux du fichier pour cette demande. `null` : il ne suffit pas (trop peu de commerces près du logement). */
export function packPlaces(pack: StayPack, task: Pick<CatalogTask, 'job' | 'point'>): Place[] | null {
  if (task.job !== 'daily') return pack.parts[task.job];
  const away = haversineMeters(pack.center, task.point);
  const near = pack.daily.map((place) => ({ place, meters: haversineMeters(task.point, place) })).sort((a, b) => a.meters - b.meters);
  // Hors du centre, on ne garde que le cercle où il ne manque rien.
  const same = away < 1;
  const known = same ? near : near.filter((item) => item.meters <= PACK_DAILY_KM * 1000 - away);
  const kept = DAILY_GROUPS.flatMap((group) => known.filter((item) => dailyGroupOf(item.place.kind) === group).slice(0, DAILY_KEPT)).map((item) => item.place);
  return same || lackingDailyGroups(kept).length === 0 ? kept : null;
}
