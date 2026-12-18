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

import { PLACE_PHOTOS } from '@/data/placePhotos';
import { debouncedStorage } from '@/data/storage';
import {
  commonsInfoUrl,
  imageFileFromWikidata,
  photoFromCommons,
  sanitizePlacePhoto,
  wikidataImageUrl,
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

/** Photo d'un lieu du catalogue (déjà vérifiée), sinon `null`. */
export function catalogPhoto(placeId: string): PlacePhoto | null {
  const photo = PLACE_PHOTOS[placeId];
  return photo ? sanitizePlacePhoto(photo) : null;
}

/** Ce que le téléphone sait déjà pour un lieu, sans réseau (`undefined` : jamais demandé). */
export function knownPlacePhoto(place: Pick<Place, 'id' | 'source' | 'wikidata'>): PlacePhoto | null | undefined {
  if (place.source === 'catalog') return catalogPhoto(place.id);
  if (!place.wikidata) return null;
  const entry = usePlacePhotoCache.getState().entries[place.wikidata];
  return entry ? entry.photo : undefined;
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
 * Photo d'un lieu : catalogue, cache, puis (lieu OpenStreetMap avec lien Wikidata) Wikidata et
 * Commons. `null` s'il n'y en a pas ou si le réseau manque.
 */
export async function loadPlacePhoto(
  place: Pick<Place, 'id' | 'source' | 'wikidata'>,
  options: { fetcher?: PhotoFetcher } = {},
): Promise<PlacePhoto | null> {
  if (place.source === 'catalog') return catalogPhoto(place.id);
  const key = place.wikidata;
  if (!key) return null;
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
      const claims = await fetcher(wikidataImageUrl(key), { signal: controller?.signal });
      if (!claims.ok) return cached?.photo ?? null;
      const file = imageFileFromWikidata(await claims.json());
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
