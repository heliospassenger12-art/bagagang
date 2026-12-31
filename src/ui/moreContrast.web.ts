import { useSyncExternalStore } from 'react';

const query = () => (typeof window === 'undefined' || !window.matchMedia ? null : window.matchMedia('(prefers-contrast: more)'));

/** Le réglage « Augmenter le contraste » du téléphone, tel que le navigateur le dit. */
export function useSystemContrast(): boolean {
  return useSyncExternalStore(
    (changed) => {
      const media = query();
      media?.addEventListener?.('change', changed);
      return () => media?.removeEventListener?.('change', changed);
    },
    () => query()?.matches ?? false,
    () => false,
  );
}
