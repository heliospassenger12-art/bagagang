import { useMemo } from 'react';

import { useSession } from '@/data/session';
import { useSyncState } from '@/data/syncState';
import type { ID } from '@/domain/types';
import { useIsOffline } from '@/services/network';

/**
 * Mes messages qui n'ont encore jamais quitté ce téléphone. `offline` : il n'y a pas de réseau, dans un voyage partagé en ligne ;
 * `stuck` : l'envoi ne passe pas (l'app le dit alors en toutes lettres ; pendant un envoi normal, la petite horloge suffit).
 */
export function useWaitingMessages(tripId: ID): { waiting: ReadonlySet<ID>; offline: boolean; stuck: boolean } {
  const simulated = useSession((state) => __DEV__ && state.simulateOffline);
  const cut = useIsOffline();
  const shared = useSyncState((state) => state.onlineTripIds.includes(tripId));
  const offline = simulated || (cut && shared);
  const failed = useSyncState((state) => state.status === 'error' || state.lastError !== null);
  // Un texte plutôt qu'une liste : l'écran n'est redessiné que si elle change vraiment.
  const ids = useSyncState((state) => state.outbox.flatMap((entry) => (entry.table === 'messages' && entry.fresh ? [entry.id] : [])).join(' '));
  const waiting = useMemo(() => new Set(ids ? ids.split(' ') : []), [ids]);
  return { waiting, offline, stuck: offline || failed };
}
