/**
 * Catalogue du séjour : dès qu'un voyage est prévu, l'app télécharge D'AVANCE ce qu'OpenStreetMap
 * connaît autour de chaque étape (visites, restaurants, loisirs, stades, commerces utiles) et le
 * garde sur le téléphone : tout est ensuite là, tout de suite, même sans réseau.
 *
 * Le serveur (Overpass) est gratuit et partagé par tout le monde : UNE demande à la fois, une pause
 * entre deux, et après un échec on attend avant de recommencer. Ce qui est arrivé reste ; le reste
 * est repris à la prochaine ouverture (« Revenez plus tard… »).
 *
 * Les destinations connues sont préparées d'avance et livrées avec le site (`public/stay/`, voir `scripts/stay/preparer.mjs`) :
 * pour elles, rien n'est demandé à ce serveur, sauf une mise à jour ou un logement éloigné du centre. Autour de toutes les
 * autres villes, il y a les cases du site (`services/siteCatalog.ts`).
 *
 * Ce qui part du téléphone : le centre de l'étape (une ville : rien de personnel) et, pour les
 * commerces utiles, le point du logement ARRONDI à ~1 km. Rien d'autre, rien sur la personne.
 * Aucune fonction de ce fichier ne lève d'erreur.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { session } from '@/data/session';
import { STAY_PACKS } from '@/data/stayPacks';
import { mergePlaces, overpassBlocksQuery, type Place } from '@/domain/places';
import { packKeyFor, packPlaces, readStayPack, type StayPack } from '@/domain/stayPack';
import {
  catalogBlocks,
  catalogKey,
  catalogTasks,
  datedWhenRead,
  EMPTY_CATALOG,
  findCatalogPlace,
  JOB_MODE,
  sanitizeCatalog,
  siteKnowsBest,
  touchCatalog,
  trimCatalog,
  withCatalogResult,
  type CatalogState,
  type CatalogTarget,
  type CatalogTask,
} from '@/domain/tripCatalog';

import { askOverpass, defaultOsmFetcher, type Fetcher } from './discoverOsm';
import { markHomeFood, sitePart } from './siteCatalog';
import { readOpen, siteFile } from './openFiles';

const STORAGE_KEY = 'escale.trip-catalog.v1';
/** Le serveur a 25 s pour répondre (écrit dans la demande) : on attend un peu plus avant d'abandonner. */
const TIMEOUT_MS = 30_000;
/** Pause entre deux demandes. */
const PAUSE_MS = 1_500;
/** Après un échec, puis deux, puis trois ou plus : attente avant une nouvelle tentative automatique. */
const RETRY_MS = [30_000, 120_000, 600_000];
/** Garde-fou : jamais plus de demandes que cela d'affilée (8 étapes × 5 parties, avec de la marge). */
const MAX_STEPS = 100;
/**
 * Lieux gardés au plus. Dans un navigateur, le stockage du site est petit et partagé avec les
 * voyages eux-mêmes : le catalogue y prend moins de place.
 */
const MAX_PLACES = Platform.OS === 'web' ? 5000 : 9000;

// ---------------------------------------------------------------------------
// Stockage : écriture regroupée ; si la place manque, le catalogue cède la sienne
// ---------------------------------------------------------------------------

let pendingWrite: string | null = null;
let writeTimer: ReturnType<typeof setTimeout> | null = null;

async function flushCatalog(): Promise<void> {
  if (writeTimer) {
    clearTimeout(writeTimer);
    writeTimer = null;
  }
  if (pendingWrite === null) return;
  const value = pendingWrite;
  pendingWrite = null;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, value);
  } catch (error) {
    // Plus de place sur le téléphone (ou dans le navigateur) : le catalogue se retélécharge, pas les
    // voyages. On libère donc SA place plutôt que de bloquer le reste de l'app.
    console.warn('[catalogue] écriture impossible, catalogue retiré du stockage', error);
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // Rien de plus à faire : le catalogue reste en mémoire jusqu'à la fermeture de l'app.
    }
  }
}

const catalogStorage: StateStorage = {
  getItem: async (key) => (pendingWrite !== null ? pendingWrite : AsyncStorage.getItem(key)),
  setItem: (_key, value) => {
    pendingWrite = value;
    if (writeTimer) clearTimeout(writeTimer);
    writeTimer = setTimeout(() => void flushCatalog(), 800);
  },
  removeItem: async (key) => {
    pendingWrite = null;
    await AsyncStorage.removeItem(key);
  },
};

AppState.addEventListener('change', (state) => {
  if (state !== 'active') void flushCatalog();
});

interface TripCatalogStore {
  catalog: CatalogState;
}

export const useTripCatalogStore = create<TripCatalogStore>()(
  persist(() => ({ catalog: EMPTY_CATALOG }) as TripCatalogStore, {
    name: STORAGE_KEY,
    version: 1,
    storage: createJSONStorage(() => catalogStorage),
    // Ce qui est relu sur le téléphone est remis en forme : jamais de plantage sur des données abîmées.
    merge: (persisted, current) => ({ ...current, catalog: sanitizeCatalog((persisted as { catalog?: unknown } | null)?.catalog) }),
  }),
);

/** `idle` : rien en cours ; `offline` / `error` : la dernière tentative a échoué (le reste attend). */
export type CatalogRunStatus = 'idle' | 'running' | 'offline' | 'error';

interface CatalogRunState {
  status: CatalogRunStatus;
  /** Le catalogue gardé sur le téléphone est relu (avant, on ne sait pas encore ce qui manque). */
  hydrated: boolean;
}

export const useCatalogRun = create<CatalogRunState>(() => ({ status: 'idle', hydrated: false }));

function whenHydrated(): Promise<void> {
  const api = useTripCatalogStore.persist;
  const done = () => useCatalogRun.setState({ hydrated: true });
  if (api.hasHydrated()) {
    done();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const stop = api.onFinishHydration(() => {
      stop();
      done();
      resolve();
    });
  });
}
void whenHydrated();

// ---------------------------------------------------------------------------
// Téléchargement
// ---------------------------------------------------------------------------

export interface CatalogDownloadOptions {
  /** Tout redemander, même ce qui est récent (« Mettre à jour »). */
  force?: boolean;
  /** Demandé par la personne (un bouton) : on n'attend pas la fin du délai qui suit un échec. */
  manual?: boolean;
  fetcher?: Fetcher;
  /** Pause entre deux demandes (0 dans les tests). */
  pauseMs?: number;
  now?: () => number;
}

let running = false;
let request: { targets: CatalogTarget[]; force: boolean } | null = null;
let failures = 0;
let retryAt = 0;

const sleep = (ms: number) => (ms > 0 ? new Promise<void>((resolve) => setTimeout(resolve, ms)) : Promise.resolve());
/** Fichiers déjà lus pendant ce téléchargement (les sept parties d'une étape sont dans le même). `null` : illisible. */
const packs = new Map<string, StayPack | null>();
const PACK_MS = 20_000;
const taskId = (task: CatalogTask) => `${task.job}|${task.key}`;

interface TaskResult {
  /** Lieux trouvés (`null` : rien n'est arrivé). */
  places: Place[] | null;
  /** Le premier cercle a répondu, pas le suivant. */
  partial: boolean;
  failure: 'offline' | 'error' | null;
}

/** Préparé d'avance et livré avec le site (cette destination, sinon les cases du monde entier) : rien n'est demandé à OpenStreetMap. `null` : ni l'un ni l'autre. */
async function fromSite(task: CatalogTask): Promise<{ places: Place[]; at: string } | null> {
  const pack = await fromPack(task);
  if (!pack) return sitePart(task.job, task.point, task.snow);
  return task.job === 'eat' ? { ...pack, places: await markHomeFood(pack.places, task.point) } : pack;
}

async function fromPack(task: CatalogTask): Promise<{ places: Place[]; at: string } | null> {
  const key = packKeyFor(task, STAY_PACKS);
  const url = key && siteFile(`stay/${key}.json`);
  if (!key || !url) return null;
  let pack = packs.get(key);
  if (pack === undefined) {
    pack = await readOpen(url, PACK_MS, 'default', async (response) => readStayPack(key, await response.json()));
    packs.set(key, pack);
  }
  if (!pack) return null;
  const places = packPlaces(pack, task);
  return places && { places, at: pack.at };
}

/** Une partie : une ou plusieurs demandes (cercles de plus en plus larges tant qu'il en manque). */
async function runTask(task: CatalogTask, fetcher: Fetcher, pauseMs: number): Promise<TaskResult> {
  let found: Place[] = [];
  for (let round = 0; ; round += 1) {
    const blocks = catalogBlocks(task.job, round, found, { snow: task.snow });
    if (!blocks) return { places: found, partial: false, failure: null };
    if (round > 0) await sleep(pauseMs);
    const answer = await askOverpass(fetcher, overpassBlocksQuery(task.point, blocks), JOB_MODE[task.job], TIMEOUT_MS);
    if (typeof answer === 'string') {
      // Le plus proche est déjà là : on le garde, le cercle suivant sera redemandé plus tard.
      return round > 0 ? { places: found, partial: true, failure: answer } : { places: null, partial: false, failure: answer };
    }
    found = mergePlaces(found, answer);
  }
}

function save(task: CatalogTask, places: readonly Place[], partial: boolean, keep: ReadonlySet<string>, nowISO: string): void {
  useTripCatalogStore.setState((store) => {
    const existing = task.job === 'daily' ? store.catalog.daily[task.key] : store.catalog.areas[task.key]?.parts[task.job];
    // Un rafraîchissement incomplet ne remplace pas une version complète.
    if (partial && existing && !existing.partial) return store;
    return { catalog: trimCatalog(withCatalogResult(store.catalog, task, places, nowISO, partial), keep, MAX_PLACES) };
  });
}

function keysOf(targets: readonly CatalogTarget[]): Set<string> {
  return new Set(targets.flatMap((target) => [catalogKey(target.center), catalogKey(target.daily)]));
}

/**
 * Télécharge ce qui manque pour ces étapes (puis rafraîchit ce qui a plus de 30 jours). Un seul
 * téléchargement à la fois : appelé pendant qu'un autre tourne, il lui donne simplement les
 * nouvelles étapes à servir. Renvoie l'état final ; ne lève jamais d'erreur.
 */
export async function downloadTripCatalog(targets: readonly CatalogTarget[], options: CatalogDownloadOptions = {}): Promise<CatalogRunStatus> {
  if (targets.length === 0) return useCatalogRun.getState().status;
  const now = options.now ?? Date.now;
  if (running) {
    request = { targets: [...targets], force: request?.force ?? false };
    return 'running';
  }
  // Après un échec, les tentatives automatiques patientent (le serveur est peut-être saturé).
  if (!options.manual && now() < retryAt) return useCatalogRun.getState().status;
  const fetcher = options.fetcher ?? defaultOsmFetcher();
  if (!fetcher) {
    useCatalogRun.setState({ status: 'offline' });
    return 'offline';
  }
  running = true;
  request = { targets: [...targets], force: options.force === true };
  const pauseMs = options.pauseMs ?? PAUSE_MS;
  const done = new Set<string>();
  let status: CatalogRunStatus = 'idle';
  let failed = 0;
  let asked = false;
  try {
    await whenHydrated();
    // Ces étapes servent : elles seront oubliées en dernier si la place vient à manquer.
    const before = useTripCatalogStore.getState().catalog;
    const touched = touchCatalog(before, targets, new Date(now()).toISOString());
    if (touched !== before) useTripCatalogStore.setState({ catalog: touched });
    for (let step = 0; step < MAX_STEPS; step += 1) {
      const current: { targets: CatalogTarget[]; force: boolean } = request;
      const task = catalogTasks(useTripCatalogStore.getState().catalog, current.targets, now(), current.force).find((one) => !done.has(taskId(one)));
      if (!task) break;
      done.add(taskId(task));
      useCatalogRun.setState({ status: 'running' });
      // Ce qui MANQUE vient du fichier préparé s'il existe ; une mise à jour demande à OpenStreetMap, sauf les stades : le fichier du
      // site en connaît plus (Wikidata).
      const ready = task.refresh && !task.reread && !siteKnowsBest(task.job, task.snow) ? null : await fromSite(task);
      if (ready) {
        save(task, ready.places, false, keysOf(current.targets), datedWhenRead(ready.at) ? new Date(now()).toISOString() : ready.at);
        continue;
      }
      if (asked) await sleep(pauseMs);
      asked = true;
      const result = await runTask(task, fetcher, pauseMs);
      if (result.places) save(task, result.places, result.partial, keysOf(current.targets), new Date(now()).toISOString());
      if (result.failure) {
        // Un rafraîchissement raté ne manque à personne : la version d'avant est toujours là.
        if (!task.refresh) status = result.failure;
        failed += 1;
        // Sans aucune réponse (pas de réseau), inutile d'insister ; sinon les autres parties sont tentées
        // (une demande lourde refusée ne doit pas priver des commerces ou des restos).
        if (result.failure === 'offline' || failed >= 3) break;
        continue;
      }
    }
    if (failed > 0) {
      failures += 1;
      retryAt = now() + RETRY_MS[Math.min(failures, RETRY_MS.length) - 1];
    } else {
      failures = 0;
      retryAt = 0;
    }
  } catch (error) {
    console.warn('[catalogue] arrêt inattendu', error);
    status = 'error';
  } finally {
    running = false;
    request = null;
    packs.clear();
    useCatalogRun.setState({ status });
  }
  return status;
}

/** Lieu du catalogue du séjour retrouvé par son identifiant (fiche d'un lieu). */
export function tripCatalogPlace(id: string): Place | null {
  return findCatalogPlace(useTripCatalogStore.getState().catalog, id);
}

/** Réglages : couper ou remettre le téléchargement automatique (il reste possible à la demande). */
export async function setCatalogAuto(on: boolean): Promise<void> {
  session.set({ catalogAutoOff: !on });
}

/** Oublie tout le catalogue et libère sa place tout de suite. */
export async function dropTripCatalog(): Promise<void> {
  clearTripCatalog();
  await flushCatalog();
}

/** Oublie tout le catalogue (réinitialisation). */
export function clearTripCatalog(): void {
  failures = 0;
  retryAt = 0;
  useTripCatalogStore.setState({ catalog: EMPTY_CATALOG });
  useCatalogRun.setState({ status: 'idle' });
}
