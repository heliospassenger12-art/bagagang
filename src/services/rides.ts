/**
 * Les lignes qui passent près des endroits d'un séjour, pour dire comment aller de l'un à l'autre (`src/domain/rides.ts`).
 *
 * D'abord le fichier de la ville posé avec le site ; sinon OpenStreetMap, une seule demande pour tous les endroits. Ce qui
 * part alors : les lieux publics choisis, arrondis à 100 m, et le logement arrondi à 1 km. Rien d'autre sur la personne.
 * Gardées sur le téléphone, elles se relisent sans réseau. Aucune fonction ne lève d'erreur.
 */
import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { session } from '@/data/session';
import { RIDE_PACK_KM, RIDE_PACKS } from '@/data/ridePacks';
import { debouncedStorage } from '@/data/storage';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import {
  MAX_RIDE_POINTS, mergeRides, NO_RIDES, packRides, readRides, rideFinder, ridesFromOverpass, ridesNear, roundRidePoint, spotRidesQuery, walkOnly,
  type RideNetwork, type RideOption, type RidePoint,
} from '@/domain/rides';

import { askOverpassWith, defaultOsmFetcher, type Fetcher } from './discoverOsm';
import { readOpen, siteFile } from './openFiles';

/** Voyages gardés (les plus anciens sont oubliés). */
const MAX_TRIPS = 3;
/** Une ligne change parfois : au-delà, on relit quand il y a du réseau. */
const FRESH_MS = 45 * 24 * 3_600_000;
/** Au-delà, on repart des endroits d'aujourd'hui. */
const MAX_SPOTS = 80;
const PACK_MS = 20_000;
const SPOT_MS = 25_000;
/** Après un échec, on n'insiste pas tout de suite. */
const RETRY_MS = 3 * 60_000;

interface RideEntry {
  fetchedAt: string;
  /** Endroits dont on connaît les lignes (arrondis). */
  spots: string[];
  file: unknown;
}

interface RideState {
  trips: Record<string, RideEntry>;
}

function sanitize(value: unknown): RideState {
  const trips: Record<string, RideEntry> = {};
  const source = (value as { trips?: unknown } | null)?.trips;
  if (source && typeof source === 'object') {
    for (const [id, raw] of Object.entries(source as Record<string, unknown>)) {
      const entry = raw as Partial<RideEntry> | null;
      if (entry && typeof entry.fetchedAt === 'string' && Array.isArray(entry.spots) && readRides(entry.file)) {
        trips[id] = { fetchedAt: entry.fetchedAt, spots: entry.spots.filter((spot) => typeof spot === 'string'), file: entry.file };
      }
    }
  }
  return { trips };
}

export const useRideStore = create<RideState>()(
  persist(() => ({ trips: {} }) as RideState, {
    name: 'escale.rides.v1',
    version: 1,
    storage: createJSONStorage(() => debouncedStorage),
    merge: (persisted) => sanitize(persisted),
  }),
);

const failedAt = new Map<string, number>();
const running = new Map<string, Promise<void>>();

/** Oublie les lignes gardées (réinitialisation, déconnexion) : elles disent où va la personne. */
export function clearRides(): void {
  failedAt.clear();
  useRideStore.setState({ trips: {} });
}

/** Le fichier de ville le plus proche, s'il couvre ce point. */
function packFor(point: GeoPoint): string | null {
  let best: { key: string; meters: number } | null = null;
  for (const key of RIDE_PACKS) {
    const [latitude, longitude] = key.split(',').map(Number);
    const meters = haversineMeters(point, { latitude, longitude });
    if (meters <= RIDE_PACK_KM * 1000 && (!best || meters < best.meters)) best = { key, meters };
  }
  return best?.key ?? null;
}

async function readPack(key: string): Promise<RideNetwork | null> {
  const url = siteFile(`stay/trajets/${key}.json`);
  return url ? readOpen(url, PACK_MS, 'default', async (answer) => readRides(await answer.json())) : null;
}

function keep(tripId: string, entry: RideEntry): void {
  useRideStore.setState(({ trips }) => {
    const others = Object.entries(trips).filter(([id]) => id !== tripId).sort(([, a], [, b]) => b.fetchedAt.localeCompare(a.fetchedAt));
    return { trips: Object.fromEntries([[tripId, entry], ...others.slice(0, MAX_TRIPS - 1)]) };
  });
}

/** Lit les lignes des endroits que l'on ne connaît pas encore. Un échec ne touche pas à ce qui est gardé. */
export async function loadRides(tripId: string, points: readonly RidePoint[], fetcher: Fetcher | undefined = defaultOsmFetcher(), now: number = Date.now()): Promise<void> {
  const before = useRideStore.getState().trips[tripId];
  const fresh = before && now - Date.parse(before.fetchedAt) < FRESH_MS ? before : null;
  const wanted = new Map(points.map((point) => [roundRidePoint(point), point]));
  // La proposition et le programme n'ont pas les mêmes endroits : ceux de l'autre écran restent connus.
  const old = fresh && fresh.spots.length + wanted.size <= MAX_SPOTS ? fresh : null;
  const known = new Set(old?.spots ?? []);
  const missing = [...wanted].filter(([spot]) => !known.has(spot) && now - (failedAt.get(`${tripId} ${spot}`) ?? -RETRY_MS) >= RETRY_MS);
  if (missing.length === 0) return;

  let network = (old && readRides(old.file)) ?? NO_RIDES;
  const add = (more: RideNetwork, spots: readonly [string, RidePoint][]) => {
    network = mergeRides(network, ridesNear(more, spots.map(([, point]) => point)));
    for (const [spot] of spots) known.add(spot);
  };
  const byPack = new Map<string | null, [string, RidePoint][]>();
  for (const one of missing) {
    const key = packFor(one[1]);
    byPack.set(key, [...(byPack.get(key) ?? []), one]);
  }
  const alone = [...(byPack.get(null) ?? [])];
  for (const [key, spots] of byPack) {
    if (key === null) continue;
    const pack = await readPack(key);
    if (pack) add(pack, spots);
    else alone.push(...spots);
  }
  // Téléchargement automatique coupé dans les Réglages : rien n'est demandé dehors, seuls les fichiers du site servent.
  if (session.get().catalogAutoOff) alone.length = 0;
  for (let from = 0; from < alone.length; from += MAX_RIDE_POINTS) {
    const some = alone.slice(from, from + MAX_RIDE_POINTS);
    const answer = fetcher ? await askOverpassWith(fetcher, spotRidesQuery(some.map(([, point]) => point)), ridesFromOverpass, SPOT_MS) : 'offline';
    if (answer === 'offline' || answer === 'error') {
      for (const [spot] of some) failedAt.set(`${tripId} ${spot}`, now);
      break;
    }
    add(answer, some);
  }
  if (missing.some(([spot]) => known.has(spot))) {
    keep(tripId, { fetchedAt: old?.fetchedAt ?? new Date(now).toISOString(), spots: [...known], file: packRides(network) });
  }
}

export interface RideAnswer {
  options: RideOption[];
  /** Faux : les lignes d'un des deux endroits n'ont pas (encore) pu être lues. */
  known: boolean;
}

/** Répond pour ce voyage ; chaque trajet n'est cherché qu'une fois. */
function finderOf(entry: RideEntry | undefined, needsAccess: boolean): (from: RidePoint, to: RidePoint) => RideAnswer {
  const network = entry ? readRides(entry.file) : null;
  const search = network ? rideFinder(network, needsAccess) : null;
  const spots = new Set(entry?.spots ?? []);
  const seen = new Map<string, RideAnswer>();
  return (from, to) => {
    const key = `${from.latitude},${from.longitude}>${to.latitude},${to.longitude}`;
    const before = seen.get(key);
    if (before) return before;
    const known = !!search && spots.has(roundRidePoint(from)) && spots.has(roundRidePoint(to));
    const answer = { options: known && search ? search(from, to) : walkOnly(from, to), known };
    seen.set(key, answer);
    return answer;
  };
}

/** Comment aller d'un endroit du séjour à un autre (`needsAccess` : sans les arrêts inaccessibles en fauteuil). Lit les lignes manquantes tout seul, une demande à la fois. */
export function useRides(tripId: string, points: readonly RidePoint[], needsAccess = false): { find: (from: RidePoint, to: RidePoint) => RideAnswer; loading: boolean } {
  const [loading, setLoading] = useState(false);
  const wanted = points.map(roundRidePoint).sort().join('|');
  useEffect(() => {
    if (points.length < 2) return undefined;
    let alive = true;
    // Le temps de cocher deux envies de suite : une seule demande.
    const timer = setTimeout(() => {
      setLoading(true);
      const job = (running.get(tripId) ?? Promise.resolve()).then(() => loadRides(tripId, points));
      running.set(tripId, job);
      void job.finally(() => alive && setLoading(false));
    }, 400);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // `points` est suivi par sa clé : mêmes endroits, pas de nouvelle demande.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, wanted]);

  const entry = useRideStore((state) => state.trips[tripId]);
  const find = useMemo(() => finderOf(entry, needsAccess), [entry, needsAccess]);
  return { find, loading };
}
