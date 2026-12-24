import { useEffect, useMemo, useRef } from 'react';

import { useRow, useRows } from '@/data/db';
import { useCurrentUserId } from '@/data/session';
import { unreadCount } from '@/domain/chat';
import type { ID } from '@/domain/types';
import { sounds } from '@/services/sounds';

/**
 * Nombre de messages du voyage que l'identité affichée (« Je suis… ») n'a pas
 * encore lus : c'est le chiffre de la pastille de l'onglet Chat.
 * Toujours 0 pour quelqu'un qui ne participe pas au voyage (aucun indice sur son contenu).
 */
export function useUnreadCount(tripId: ID): number {
  const userId = useCurrentUserId();
  const trip = useRow('trips', tripId);
  const messages = useRows('messages', (message) => message.tripId === tripId, [tripId]);
  const isMember = !!trip && !!userId && trip.memberIds.includes(userId);
  return useMemo(() => (isMember && userId ? unreadCount(messages, userId) : 0), [isMember, messages, userId]);
}

/** Le son « message reçu » de BagaGang : joué quand le nombre de messages non lus du voyage augmente (pas à l'ouverture). */
export function useMessageSound(unread: number): void {
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (last.current !== null && unread > last.current) sounds.play('message');
    last.current = unread;
  }, [unread]);
}
