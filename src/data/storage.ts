/**
 * Stockage clé/valeur sur le téléphone (AsyncStorage) avec écriture regroupée :
 * on attend un court instant avant d'écrire pour ne pas réécrire toute la base
 * à chaque frappe. Les écritures en attente sont vidées quand l'app passe en
 * arrière-plan.
 *
 * Ce qui est personnel (`SEALED_KEYS` : voyages, dépenses, messages, préférences, file d'envoi) est
 * CHIFFRÉ avant d'être écrit (`cipher.ts`) : sans la clé gardée dans le coffre de l'appareil, ce qui est
 * enregistré est illisible. Règles :
 * - une valeur encore en clair (ancienne version de l'app) est lue telle quelle, puis réécrite chiffrée ;
 * - si l'appareil ne sait pas chiffrer, l'app enregistre comme avant plutôt que de bloquer ;
 * - une valeur chiffrée qu'on ne PEUT PAS relire maintenant (coffre qui ne répond pas) n'est jamais
 *   écrasée : la clé est « verrouillée » (`useStorageLocked`), l'écran propose de réessayer ;
 * - une valeur chiffrée dont la clé n'existe plus (autre appareil, navigateur vidé) est mise de côté
 *   (`<clé>.illisible`) et l'app repart de zéro pour elle.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import type { StateStorage } from 'zustand/middleware';

import { forgetCiphers, loadCipher } from './cipher';
import { isSealed } from './cipherTypes';

const DELAY_MS = 250;

/** Ce qui est chiffré. Les mémoires de recherches publiques (lieux, photos Wikimedia) restent en clair. */
export const SEALED_KEYS: readonly string[] = ['escale.db.v1', 'escale.session.v1', 'escale.sync.v1'];
const UNREADABLE_SUFFIX = '.illisible';

const pending = new Map<string, string>();
/** Valeurs en cours d'écriture (chiffrer prend un instant) : une lecture entre-temps doit les voir. */
const writing = new Map<string, string>();
let timer: ReturnType<typeof setTimeout> | null = null;
/** Les écritures se suivent une par une : une ancienne valeur ne doit jamais arriver après une nouvelle. */
let queue: Promise<void> = Promise.resolve();

/** Clés chiffrées qu'on n'a pas pu relire : on n'y écrit plus tant que la lecture n'a pas réussi. */
const locked = new Set<string>();
const lockListeners = new Set<() => void>();

function notifyLock() {
  lockListeners.forEach((listener) => listener());
}

/** Erreur de lecture : le coffre n'a pas répondu. Les données sont intactes, il faut réessayer. */
export class StorageLockedError extends Error {
  constructor() {
    super('données chiffrées : coffre indisponible');
    this.name = 'StorageLockedError';
  }
}

async function sealIfNeeded(key: string, value: string): Promise<string> {
  if (!SEALED_KEYS.includes(key)) return value;
  const found = await loadCipher('data', true);
  if (found.status !== 'ready') return value;
  try {
    return await found.cipher.seal(value);
  } catch (error) {
    console.warn('[storage] chiffrement impossible', error instanceof Error ? error.message : '');
    return value;
  }
}

async function setAside(key: string, raw: string): Promise<void> {
  try {
    await AsyncStorage.setItem(key + UNREADABLE_SUFFIX, raw);
  } catch {
    // Plus de place : tant pis pour la copie, l'app doit démarrer.
  }
}

async function readStored(key: string): Promise<string | null> {
  const raw = await AsyncStorage.getItem(key);
  if (raw === null || !SEALED_KEYS.includes(key)) return raw;
  if (!isSealed(raw)) {
    // Enregistré en clair par une ancienne version : on le réécrit chiffré dans la foulée.
    if (!pending.has(key)) schedule(key, raw);
    return raw;
  }
  const found = await loadCipher('data', false);
  if (found.status === 'ready') {
    try {
      const value = await found.cipher.open(raw);
      if (locked.delete(key)) notifyLock();
      return value;
    } catch (error) {
      console.warn('[storage] données chiffrées illisibles avec cette clé', error instanceof Error ? error.message : '');
      await setAside(key, raw);
      return null;
    }
  }
  if (found.status === 'missing') {
    await setAside(key, raw);
    return null;
  }
  locked.add(key);
  notifyLock();
  throw new StorageLockedError();
}

async function writeAll(entries: [string, string][]): Promise<void> {
  try {
    await Promise.all(
      entries.map(async ([key, value]) => {
        if (locked.has(key)) return;
        await AsyncStorage.setItem(key, await sealIfNeeded(key, value));
      }),
    );
  } catch (error) {
    console.warn('[storage] écriture impossible', error);
  } finally {
    for (const [key, value] of entries) if (writing.get(key) === value) writing.delete(key);
  }
}

function flush(): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (pending.size > 0) {
    const entries = Array.from(pending.entries());
    pending.clear();
    for (const [key, value] of entries) writing.set(key, value);
    queue = queue.then(() => writeAll(entries));
  }
  return queue;
}

function schedule(key: string, value: string) {
  pending.set(key, value);
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    void flush();
  }, DELAY_MS);
}

export const debouncedStorage: StateStorage = {
  getItem: async (key) => {
    if (pending.has(key)) return pending.get(key) ?? null;
    if (writing.has(key)) return writing.get(key) ?? null;
    return readStored(key);
  },
  setItem: (key, value) => {
    // Jamais d'écriture par-dessus des données qu'on n'a pas réussi à relire.
    if (locked.has(key)) return;
    schedule(key, value);
  },
  removeItem: async (key) => {
    pending.delete(key);
    await queue;
    await AsyncStorage.removeItem(key);
  },
};

/** Force l'écriture immédiate (utilisé avant une réinitialisation ou en arrière-plan). */
export function flushStorage(): Promise<void> {
  return flush();
}

/** Clés dont la lecture a échoué parce que le coffre ne répondait pas. */
export function lockedStorageKeys(): string[] {
  return Array.from(locked);
}

export function subscribeStorageLock(listener: () => void): () => void {
  lockListeners.add(listener);
  return () => {
    lockListeners.delete(listener);
  };
}

/** « Repartir de zéro » depuis l'écran de verrou : abandonne ce qui ne se relit pas. */
export async function discardLockedStorage(): Promise<void> {
  const keys = Array.from(locked);
  await Promise.all(keys.map((key) => AsyncStorage.removeItem(key).catch(() => undefined)));
  locked.clear();
  notifyLock();
}

/**
 * Réinitialisation : nouvelle clé (ce que l'ancienne protégeait devient illisible pour toujours, même
 * retrouvé sur le disque) et plus aucune copie mise de côté. À appeler AVANT de remettre les magasins à zéro.
 */
export async function renewStorageKeys(): Promise<void> {
  await queue;
  await forgetCiphers();
  await Promise.all(SEALED_KEYS.map((key) => AsyncStorage.removeItem(key + UNREADABLE_SUFFIX).catch(() => undefined)));
}

AppState.addEventListener('change', (state) => {
  if (state !== 'active') void flush();
});
