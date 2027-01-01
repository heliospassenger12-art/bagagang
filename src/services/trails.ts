/** Les sentiers (`public/sentiers/`, docs/sentiers), lus sur notre site. Rien n'est demandé à un tiers, rien sur la personne ne part. */
import { useCallback, useEffect, useMemo, useState } from 'react';

import type { GeoPoint } from '@/domain/itinerary';
import { isTrailZone, TRAIL_CONTINENTS, nearTrails, readNordicAreas, readNordicDetail, readTrailDetail, readTrailIndex, readTrails, readTrailTops, readTrekDetail, trailCells, type NearTrail, type NordicArea, type NordicDetail, type Trail, type TrailDetail, type TrailIndex, type TrailTops, type TrailZone, type TrekDetail } from '@/domain/trails';

import { readOpen, siteFile } from './openFiles';

const WAIT_MS = 20_000;
/** Fichiers gardés en mémoire. */
const KEPT = 30;
const files = new Map<string, Promise<unknown>>();

/** `null` : pas de réponse. */
function load(name: string): Promise<unknown> {
  const job = files.get(name) ?? (() => {
    const url = siteFile(`sentiers/${name}.json`);
    return url ? readOpen<unknown>(url, WAIT_MS, 'default', async (answer) => answer.json()) : Promise.resolve(null);
  })();
  files.delete(name);
  files.set(name, job);
  for (const old of files.keys()) {
    if (files.size <= KEPT) break;
    files.delete(old);
  }
  void job.then((found) => {
    if (found === null && files.get(name) === job) files.delete(name);
  });
  return job;
}

export function clearTrails(): void {
  files.clear();
}

export async function trailIndex(): Promise<TrailIndex | null> {
  return readTrailIndex(await load('index'));
}

/** Balades et itinéraires à ski autour d'un point ; `null` : pas de réponse. */
export async function trailsAround(point: GeoPoint, km: number): Promise<NearTrail[] | null> {
  const index = await trailIndex();
  if (!index) return null;
  const cells = await Promise.all(trailCells(point, km, index.cells).map((cell) => load(`cases/${cell}`)));
  if (cells.some((cell) => cell === null)) return null;
  return nearTrails(cells.flatMap(readTrails), point, km);
}

export interface TrailPage<T> {
  data: T | null;
  failed: boolean;
  retry: () => void;
}

/** `key` change : on relit. */
function useTrailPage<T>(key: string | null, job: () => Promise<T | null>): TrailPage<T> {
  const [state, setState] = useState<{ key: string; data: T | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!key) return undefined;
    let alive = true;
    void job().then((data) => {
      if (alive) setState({ key, data });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);
  const retry = useCallback(() => {
    setState(null);
    setAttempt((count) => count + 1);
  }, []);
  const mine = state && state.key === key ? state : null;
  return { data: mine?.data ?? null, failed: !!mine && mine.data === null, retry };
}

export const useTrailIndex = (): TrailPage<TrailIndex> => useTrailPage('index', trailIndex);
/** Les plus réputés d'un pays ou d'un continent. `null` : rien à lire. */
export const useTrailTops = (zone: TrailZone | null): TrailPage<TrailTops> => useTrailPage(isTrailZone(zone) ? `pays/${zone}` : null, async () => readTrailTops(await load(`pays/${zone}`)));
/** Les plus réputés de tous les continents, pour une recherche. */
export const useWorldTops = (wanted: boolean): TrailPage<TrailTops> =>
  useTrailPage(wanted ? 'monde' : null, async () => {
    const all = (await Promise.all(TRAIL_CONTINENTS.map((zone) => load(`pays/${zone}`)))).map(readTrailTops).filter((one) => one !== null);
    return all.length ? { walks: all.flatMap(({ walks }) => walks), skitours: all.flatMap(({ skitours }) => skitours) } : null;
  });
/** Les domaines de ski de fond, tous pays. */
export const useNordicAreas = (wanted = true): TrailPage<NordicArea[]> =>
  useTrailPage(wanted ? 'fond' : null, async () => {
    const json = await load('fond');
    return json === null ? null : readNordicAreas(json);
  });

export const useTrailsAround = (point: GeoPoint | null, km: number): TrailPage<NearTrail[]> =>
  useTrailPage(point ? `${point.latitude}_${point.longitude}_${km}` : null, () => trailsAround(point!, km));

const CELL = /^-?\d+(\.5)?_-?\d+(\.5)?$/;
/** Un itinéraire et son tracé. `cell` vient de l'adresse de la page : vérifiée, elle choisit le fichier. */
export function useTrail(cell: string, id: string): TrailPage<{ trail: Trail; detail: TrailDetail }> {
  return useTrailPage(CELL.test(cell) && id ? `${cell}/${id}` : null, async () => {
    const [rows, traces] = await Promise.all([load(`cases/${cell}`), load(`traces/${cell}`)]);
    const trail = readTrails(rows).find((one) => one.id === id);
    const detail = readTrailDetail(traces, id);
    return trail && detail ? { trail, detail } : null;
  });
}

const SLUG = /^[a-z0-9-]+$/;
export const useTrek = (id: string): TrailPage<TrekDetail> => useTrailPage(SLUG.test(id) ? `trek/${id}` : null, async () => readTrekDetail(await load(`grands/${id}`)));
export const useNordic = (id: string): TrailPage<NordicDetail> => useTrailPage(SLUG.test(id) ? `fond/${id}` : null, async () => readNordicDetail(await load(`fond/${id}`)));

/** Un endroit écrit dans l'adresse d'une page. */
export function usePointOf(lat: string | undefined, lon: string | undefined): GeoPoint | null {
  return useMemo(() => {
    const point = { latitude: Number(lat ?? NaN), longitude: Number(lon ?? NaN) };
    return Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180 ? point : null;
  }, [lat, lon]);
}
