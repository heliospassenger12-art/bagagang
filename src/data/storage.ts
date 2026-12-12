/**
 * Stockage clé/valeur sur le téléphone (AsyncStorage) avec écriture regroupée :
 * on attend un court instant avant d'écrire pour ne pas réécrire toute la base
 * à chaque frappe. Les écritures en attente sont vidées quand l'app passe en
 * arrière-plan.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import type { StateStorage } from 'zustand/middleware';

const DELAY_MS = 250;

const pending = new Map<string, string>();
let timer: ReturnType<typeof setTimeout> | null = null;

async function flush(): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (pending.size === 0) return;
  const entries = Array.from(pending.entries());
  pending.clear();
  try {
    await Promise.all(entries.map(([key, value]) => AsyncStorage.setItem(key, value)));
  } catch (error) {
    console.warn('[storage] écriture impossible', error);
  }
}

export const debouncedStorage: StateStorage = {
  getItem: async (key) => {
    if (pending.has(key)) return pending.get(key) ?? null;
    return AsyncStorage.getItem(key);
  },
  setItem: (key, value) => {
    pending.set(key, value);
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void flush();
    }, DELAY_MS);
  },
  removeItem: async (key) => {
    pending.delete(key);
    await AsyncStorage.removeItem(key);
  },
};

/** Force l'écriture immédiate (utilisé avant une réinitialisation ou en arrière-plan). */
export function flushStorage(): Promise<void> {
  return flush();
}

AppState.addEventListener('change', (state) => {
  if (state !== 'active') void flush();
});
