import { useEffect, useState, useSyncExternalStore } from 'react';

import { useDbStore } from './db';
import { useSessionStore } from './session';
import { discardLockedStorage, lockedStorageKeys, subscribeStorageLock } from './storage';
import { useSyncStore } from './syncState';

function allHydrated(): boolean {
  return (
    (useDbStore.persist?.hasHydrated?.() ?? true) &&
    (useSessionStore.persist?.hasHydrated?.() ?? true) &&
    (useSyncStore.persist?.hasHydrated?.() ?? true)
  );
}

/** `true` une fois la base locale, la session et l'état de synchro relus depuis le téléphone. */
export function useStoresHydrated(): boolean {
  const [hydrated, setHydrated] = useState(allHydrated);

  useEffect(() => {
    const check = () => setHydrated(allHydrated());
    const unsubscribers = [
      useDbStore.persist?.onFinishHydration?.(check),
      useSessionStore.persist?.onFinishHydration?.(check),
      useSyncStore.persist?.onFinishHydration?.(check),
    ];
    check();
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe?.());
  }, []);

  return hydrated;
}

const STORES = [useDbStore, useSessionStore, useSyncStore];

/**
 * Vrai quand des données chiffrées n'ont pas pu être relues parce que le coffre de l'appareil ne
 * répondait pas. Rien n'est perdu ni écrasé : l'écran propose de réessayer (`retryHydration`).
 */
export function useStorageLocked(): boolean {
  return useSyncExternalStore(
    subscribeStorageLock,
    () => lockedStorageKeys().length > 0,
    () => false,
  );
}

/** Relit ce qui n'a pas pu l'être (les magasins déjà relus ne sont pas touchés). */
export async function retryHydration(): Promise<void> {
  await Promise.all(STORES.filter((store) => !(store.persist?.hasHydrated?.() ?? true)).map((store) => store.persist?.rehydrate?.()));
}

/** Dernier recours : abandonne ce qui ne se relit pas et démarre à neuf pour ces données-là. */
export async function startOverAfterLock(): Promise<void> {
  await discardLockedStorage();
  await retryHydration();
}
