import { useEffect, useState } from 'react';

import { useDbStore } from './db';
import { useSessionStore } from './session';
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
