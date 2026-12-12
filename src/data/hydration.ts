import { useEffect, useState } from 'react';

import { useDbStore } from './db';
import { useSessionStore } from './session';

function allHydrated(): boolean {
  return (
    (useDbStore.persist?.hasHydrated?.() ?? true) && (useSessionStore.persist?.hasHydrated?.() ?? true)
  );
}

/** `true` une fois la base locale et la session relues depuis le téléphone. */
export function useStoresHydrated(): boolean {
  const [hydrated, setHydrated] = useState(allHydrated);

  useEffect(() => {
    const check = () => setHydrated(allHydrated());
    const unsubscribeDb = useDbStore.persist?.onFinishHydration?.(check);
    const unsubscribeSession = useSessionStore.persist?.onFinishHydration?.(check);
    check();
    return () => {
      unsubscribeDb?.();
      unsubscribeSession?.();
    };
  }, []);

  return hydrated;
}
