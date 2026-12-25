/**
 * Photos des lieux (Wikimedia Commons, gratuit, sans compte ni clé).
 *
 * - Lieu du catalogue : photo déjà choisie et vérifiée (`src/data/placePhotos.ts`, généré) ;
 *   rien n'est demandé au réseau pour la trouver.
 * - Lieu d'OpenStreetMap : seulement s'il porte un lien Wikidata ; le téléphone lit alors l'image
 *   officielle (P18) puis son auteur et sa licence sur Commons. Rien n'est envoyé d'autre que
 *   l'identifiant public du lieu (« Q12345 »).
 *
 * Les réponses (photo ou « pas de photo ») sont gardées sur le téléphone. Aucune fonction ne lève
 * d'erreur : sans réseau, le lieu garde simplement son icône.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { CATALOG_PHOTOS } from '@/data/catalog/photoCredits';
import { PLACE_PHOTOS } from '@/data/placePhotos';
import { debouncedStorage } from '@/data/storage';
import {
  commonsInfoUrl,
  decodeCommonsPhoto,
  imageFileFromWikidata,
  photoFromCommons,
  sanitizePlacePhoto,
  wikidataImageUrl,
  type CommonsPhoto,
  type PlacePhoto,
} from '@/domain/placePhotos';
import type { Place } from '@/domain/places';

const TIMEOUT_MS = 12_000;
/** Réponses gardées (les plus anciennes sont oubliées). */
const MAX_ENTRIES = 300;
/** « Pas de photo » est redemandé au bout de 30 jours ; une photo trouvée est gardée 180 jours. */
const RETRY_NONE_MS = 30 * 24 * 3_600_000;
const KEEP_PHOTO_MS = 180 * 24 * 3_600_000;

interface Entry {
  fetchedAt: string;
  photo: PlacePhoto | null;
}

interface PhotoCacheState {
  entries: Record<string, Entry>;
}

export const usePlacePhotoCache = create<PhotoCacheState>()(
  persist(() => ({ entries: {} }) as PhotoCacheState, {
    name: 'escale.place-photos.v1',
    version: 1,
    storage: createJSONStorage(() => debouncedStorage),
  }),
);

export type PhotoFetcher = (url: string, init: { signal?: AbortSignal; headers?: Record<string, string> }) => Promise<{
  ok: boolean;
  json: () => Promise<unknown>;
}>;

/** Photos créditées arrivées avec un fichier chargé à la demande (idées d'une destination hors catalogue). */
const laterPhotos = new Map<string, readonly [photo: CommonsPhoto, illustration?: string]>();

export function addCatalogPhotos(entries: Iterable<readonly [id: string, photo: CommonsPhoto, illustration?: string]>): void {
  for (const [id, photo, illustration] of entries) {
    laterPhotos.set(id, [photo, illustration]);
    decodedPhotos.delete(id);
  }
}

const decodedPhotos = new Map<string, PlacePhoto | null>();

/** Photo déjà relevée (lieu du catalogue, « event-… », « ski-Q… »), sinon `null`. Rien n'est demandé au réseau. */
export function catalogPhoto(id: string): PlacePhoto | null {
  const known = decodedPhotos.get(id);
  if (known !== undefined) return known;
  const checked = PLACE_PHOTOS[id];
  const later = laterPhotos.get(id);
  const credited = CATALOG_PHOTOS[id] ?? later?.[0];
  const decoded = checked ? sanitizePlacePhoto(checked) : credited ? decodeCommonsPhoto(credited) : null;
  const photo = decoded && later?.[1] ? { ...decoded, illustration: later[1] } : decoded;
  decodedPhotos.set(id, photo);
  return photo;
}

/** Ce que le téléphone sait déjà pour un lieu, sans réseau (`undefined` : jamais demandé). */
export function knownPlacePhoto(place: Pick<Place, 'id' | 'source' | 'wikidata' | 'commonsFile'>): PlacePhoto | null | undefined {
  if (place.source === 'catalog') {
    const checked = catalogPhoto(place.id);
    if (checked || !photoKey(place)) return checked;
  }
  const key = photoKey(place);
  if (!key) return null;
  const entry = usePlacePhotoCache.getState().entries[key];
  return entry ? entry.photo : undefined;
}

/** Clé du cache : la photo Commons donnée par OpenStreetMap d'abord, sinon la fiche Wikidata. */
function photoKey(place: Pick<Place, 'wikidata' | 'commonsFile'>): string | null {
  if (place.commonsFile) return `file:${place.commonsFile}`;
  return place.wikidata ?? null;
}

function isFresh(entry: Entry): boolean {
  const age = Date.now() - Date.parse(entry.fetchedAt);
  return age < (entry.photo ? KEEP_PHOTO_MS : RETRY_NONE_MS);
}

function remember(key: string, photo: PlacePhoto | null): void {
  const entry: Entry = { fetchedAt: new Date().toISOString(), photo };
  usePlacePhotoCache.setState((state) => {
    const kept = Object.entries(state.entries)
      .filter(([existing]) => existing !== key)
      .sort((a, b) => b[1].fetchedAt.localeCompare(a[1].fetchedAt))
      .slice(0, MAX_ENTRIES - 1);
    return { entries: { ...Object.fromEntries(kept), [key]: entry } };
  });
}

const pending = new Map<string, Promise<PlacePhoto | null>>();

/**
 * Photo d'un lieu : catalogue, cache, puis (lieu OpenStreetMap) la photo Commons qu'il indique, ou
 * l'image de sa fiche Wikidata. `null` s'il n'y en a pas ou si le réseau manque.
 */
export async function loadPlacePhoto(
  place: Pick<Place, 'id' | 'source' | 'wikidata' | 'commonsFile'>,
  options: { fetcher?: PhotoFetcher } = {},
): Promise<PlacePhoto | null> {
  if (place.source === 'catalog') {
    const checked = catalogPhoto(place.id);
    if (checked || !photoKey(place)) return checked;
  }
  const key = photoKey(place);
  if (!key) return null;
  const directFile = place.commonsFile ?? null;
  const cached = usePlacePhotoCache.getState().entries[key];
  if (cached && isFresh(cached)) return cached.photo;
  const fetcher: PhotoFetcher | undefined =
    options.fetcher ?? (typeof fetch === 'function' ? (fetch as unknown as PhotoFetcher) : undefined);
  if (!fetcher) return cached?.photo ?? null;
  const running = pending.get(key);
  if (running) return running;

  const job = (async () => {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = setTimeout(() => controller?.abort(), TIMEOUT_MS);
    try {
      let file = directFile;
      if (!file) {
        const claims = await fetcher(wikidataImageUrl(key), { signal: controller?.signal });
        if (!claims.ok) return cached?.photo ?? null;
        file = imageFileFromWikidata(await claims.json());
      }
      if (!file) {
        remember(key, null);
        return null;
      }
      const info = await fetcher(commonsInfoUrl(file), { signal: controller?.signal });
      if (!info.ok) return cached?.photo ?? null;
      const photo = photoFromCommons(await info.json());
      remember(key, photo);
      return photo;
    } catch {
      // Pas de réseau ou délai dépassé : on réessaiera plus tard.
      return cached?.photo ?? null;
    } finally {
      clearTimeout(timer);
      pending.delete(key);
    }
  })();
  pending.set(key, job);
  return job;
}

/** Oublie les photos gardées (réinitialisation). */
export function clearPlacePhotoCache(): void {
  usePlacePhotoCache.setState({ entries: {} });
}
