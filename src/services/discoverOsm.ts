/**
 * Recherche de lieux dans OpenStreetMap (API Overpass : gratuite, sans compte ni clé), appelée
 * depuis le téléphone. Les résultats sont gardés sur le téléphone : une recherche déjà faite marche
 * ensuite sans réseau.
 *
 * Aucune fonction de ce fichier ne lève d'erreur : l'écran reçoit toujours un statut à expliquer
 * (`ok`, `cached`, `offline`, `error`). OpenStreetMap ne donne pas d'avis : les lieux trouvés n'ont
 * pas de note (l'écran le dit).
 */
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { debouncedStorage } from '@/data/storage';
import type { GeoPoint } from '@/domain/itinerary';
import {
  buildExtrasQuery,
  buildLeisureQuery,
  EXTRA_KINDS,
  buildOverpassQuery,
  LEISURE_KINDS,
  mergePlaces,
  osmCacheKey,
  OVERPASS_URLS,
  placesFromOverpass,
  type OsmMode,
  type Place,
} from '@/domain/places';

/** Au-delà, on arrête d'attendre (réseau faible en voyage). */
const TIMEOUT_MS = 20_000;
/** Recherches gardées sur le téléphone (les plus anciennes sont oubliées). */
const MAX_ENTRIES = 12;
/** Une recherche de plus de 30 jours est refaite si le réseau est là. */
const FRESH_MS = 30 * 24 * 3_600_000;

interface CacheEntry {
  fetchedAt: string;
  places: Place[];
}

interface OsmCacheState {
  entries: Record<string, CacheEntry>;
}

export const useOsmCache = create<OsmCacheState>()(
  persist(() => ({ entries: {} }) as OsmCacheState, {
    name: 'escale.discover-osm.v1',
    version: 1,
    storage: createJSONStorage(() => debouncedStorage),
  }),
);

export type OsmSearchStatus = 'ok' | 'cached' | 'offline' | 'error';

export interface OsmSearchResult {
  status: OsmSearchStatus;
  places: Place[];
  /** Date de la recherche en ligne dont viennent les lieux (`null` si aucune). */
  fetchedAt: string | null;
}

export type Fetcher = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal; referrerPolicy?: 'origin' }) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

/** Lieux déjà trouvés pour ce point et ce rayon (sans réseau). */
export function cachedOsmPlaces(center: GeoPoint, radiusKm: number): CacheEntry | null {
  return useOsmCache.getState().entries[osmCacheKey(center, radiusKm)] ?? null;
}

function remember(key: string, places: Place[]): CacheEntry {
  const entry: CacheEntry = { fetchedAt: new Date().toISOString(), places };
  useOsmCache.setState((state) => {
    const kept = Object.entries(state.entries)
      .filter(([existing]) => existing !== key)
      .sort((a, b) => b[1].fetchedAt.localeCompare(a[1].fetchedAt))
      .slice(0, MAX_ENTRIES - 1);
    return { entries: { ...Object.fromEntries(kept), [key]: entry } };
  });
  return entry;
}

/** Le `fetch` du téléphone, s'il existe. */
export function defaultOsmFetcher(): Fetcher | undefined {
  return typeof fetch === 'function' ? (fetch as unknown as Fetcher) : undefined;
}

/**
 * Une demande à Overpass : les lieux lus, ou la raison de l'échec (`offline` : pas de réponse ;
 * `error` : le serveur a refusé ou n'a pas fini). Ne lève jamais d'erreur.
 */
export async function askOverpass(
  fetcher: Fetcher,
  query: string,
  mode: OsmMode = 'places',
  timeoutMs: number = TIMEOUT_MS,
): Promise<Place[] | 'offline' | 'error'> {
  return askOverpassWith(fetcher, query, (json) => placesFromOverpass(json, mode), timeoutMs);
}

/** La même demande, lue par `read` (autre chose que des lieux : les lignes de métro). `read` ne renvoie jamais un texte. */
export async function askOverpassWith<T extends object>(
  fetcher: Fetcher,
  query: string,
  read: (json: unknown) => T,
  timeoutMs: number = TIMEOUT_MS,
): Promise<T | 'offline' | 'error'> {
  // Un serveur peut être saturé : on essaie l'autre avant de renoncer, en commençant par le dernier qui a répondu.
  let worst: 'offline' | 'error' = 'offline';
  const issues: string[] = [];
  const urls = lastGood ? [lastGood, ...OVERPASS_URLS.filter((url) => url !== lastGood)] : OVERPASS_URLS;
  for (const url of urls) {
    const answer = await askOneServer(fetcher, url, query, read, timeoutMs);
    if (!isFailure(answer)) {
      lastIssue = null;
      lastGood = url;
      return answer;
    }
    issues.push(`${url.split('/')[2] ?? url} : ${answer.issue}`);
    if (answer.failure === 'error') worst = 'error';
  }
  lastGood = null;
  lastIssue = issues.join(' · ');
  return worst;
}

/** Le dernier serveur qui a répondu (le temps que l'app reste ouverte). */
let lastGood: string | null = null;
let lastIssue: string | null = null;
/** Ce que chaque serveur a répondu au dernier échec (« overpass-api.de : 429 · … »). `null` : tout va bien. */
export function lastOverpassIssue(): string | null {
  return lastIssue;
}

/**
 * Se présenter : le serveur principal REFUSE une demande anonyme (406), et sa réponse arrive alors dans
 * le navigateur comme une panne de réseau. La page interdit tout « Referer » (`scripts/web-security.mjs`) :
 * pour ce service seulement, on donne l'adresse du SITE (`origin`), jamais celle de la page ouverte.
 * Dans l'app, un navigateur n'est pas là pour le faire : on donne le nom de l'app.
 */
const IDENTITY: { headers: Record<string, string>; referrerPolicy?: 'origin' } =
  Platform.OS === 'web' ? { headers: {}, referrerPolicy: 'origin' } : { headers: { 'User-Agent': 'BagaGang/1.0' } };

function isFailure(answer: object): answer is ServerFailure {
  return 'failure' in answer && 'issue' in answer;
}

interface ServerFailure {
  failure: 'offline' | 'error';
  /** « 429 », « pas de réponse »… */
  issue: string;
}

async function askOneServer<T>(fetcher: Fetcher, url: string, query: string, read: (json: unknown) => T, timeoutMs: number): Promise<T | ServerFailure> {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = setTimeout(() => controller?.abort(), timeoutMs);
  try {
    const response = await fetcher(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...IDENTITY.headers },
      ...(IDENTITY.referrerPolicy ? { referrerPolicy: IDENTITY.referrerPolicy } : {}),
      body: `data=${encodeURIComponent(query)}`,
      signal: controller?.signal,
    });
    if (!response.ok) {
      return { failure: 'error', issue: String(response.status) };
    }
    let json: unknown;
    try {
      json = await response.json();
    } catch {
      // Le serveur a répondu, mais par une page d'erreur : c'est lui qui est en panne, pas le réseau.
      return { failure: 'error', issue: 'réponse illisible' };
    }
    // Le serveur répond « 200 » même quand il s'arrête en route (délai, mémoire) : il le dit dans
    // `remark`. Une réponse coupée n'est pas une réponse : on ne la garde pas.
    const remark = (json as { remark?: unknown } | null)?.remark;
    if (typeof remark === 'string' && /error|timed out/i.test(remark)) {
      return { failure: 'error', issue: remark.slice(0, 80) };
    }
    return read(json);
  } catch {
    // Pas de réseau, serveur injoignable ou délai dépassé. Sur le site, le navigateur sait s'il est
    // connecté : s'il l'est, c'est le serveur qui ne répond pas, et on ne dit pas « pas de réseau ».
    const connected = Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.onLine !== false;
    return { failure: connected ? 'error' : 'offline', issue: 'pas de réponse' };
  } finally {
    clearTimeout(timer);
  }
}

const isLeisure = (place: Place) => (LEISURE_KINDS as readonly string[]).includes(place.kind);
const isExtra = (place: Place) => EXTRA_KINDS.includes(place.kind);

/**
 * Cherche les lieux autour d'un point. Réponse du cache si elle est récente ; sinon appel en ligne,
 * et en cas d'échec, l'ancien résultat s'il existe (`cached`) ou rien (`offline` / `error`).
 *
 * Deux demandes à la suite : les lieux à visiter et les restaurants d'abord (gardés et affichés tout
 * de suite), puis les loisirs (bowling, spa, salle de sport…). Si la seconde échoue, la première
 * reste entière et les loisirs déjà connus sont gardés. Une troisième, pareil : sensations fortes (jusqu'à
 * 25 km), aires de jeux et parcs à chiens.
 */
export async function searchOsmPlaces(
  center: GeoPoint,
  radiusKm: number,
  options: { force?: boolean; fetcher?: Fetcher; /** Station de ski ou voyage « Ski » : loueurs, écoles, luge en plus. */ snow?: boolean } = {},
): Promise<OsmSearchResult> {
  const key = osmCacheKey(center, radiusKm);
  const cached = useOsmCache.getState().entries[key] ?? null;
  if (cached && !options.force && Date.now() - Date.parse(cached.fetchedAt) < FRESH_MS) {
    return { status: 'cached', places: cached.places, fetchedAt: cached.fetchedAt };
  }
  const fetcher: Fetcher | undefined = options.fetcher ?? defaultOsmFetcher();
  if (!fetcher) return fallback(cached, 'offline');

  const main = await askOverpass(fetcher, buildOverpassQuery(center, radiusKm));
  if (typeof main === 'string') return fallback(cached, main);
  const known = (cached?.places ?? []).filter(isLeisure);
  const knownExtras = (cached?.places ?? []).filter(isExtra);
  // Affichés sans attendre la seconde demande (l'écran relit ce qui est gardé).
  remember(key, mergePlaces(mergePlaces(main, known), knownExtras));
  const leisure = await askOverpass(fetcher, buildLeisureQuery(center, radiusKm, { snow: options.snow }));
  const withLeisure = mergePlaces(main, typeof leisure === 'string' ? known : leisure);
  remember(key, mergePlaces(withLeisure, knownExtras));
  const extras = await askOverpass(fetcher, buildExtrasQuery(center, radiusKm));
  const entry = remember(key, mergePlaces(withLeisure, typeof extras === 'string' ? knownExtras : extras));
  return { status: 'ok', places: entry.places, fetchedAt: entry.fetchedAt };
}

function fallback(cached: CacheEntry | null, status: 'offline' | 'error'): OsmSearchResult {
  return cached
    ? { status: 'cached', places: cached.places, fetchedAt: cached.fetchedAt }
    : { status, places: [], fetchedAt: null };
}

/** Oublie les recherches gardées (réinitialisation). */
export function clearOsmCache(): void {
  useOsmCache.setState({ entries: {} });
}
