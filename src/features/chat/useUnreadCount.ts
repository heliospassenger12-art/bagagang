import { useMemo } from 'react';

import { useRows } from '@/data/db';
import { useCurrentUserId } from '@/data/session';
import { unreadCount } from '@/domain/chat';
import type { ID } from '@/domain/types';

/**
 * Nombre de messages du voyage que l'identité affichée (« Je suis… ») n'a pas
 * encore lus : c'est le chiffre de la pastille de l'onglet Chat.
 */
export function useUnreadCount(tripId: ID): number {
  const userId = useCurrentUserId();
  const messages = useRows('messages', (message) => message.tripId === tripId, [tripId]);
  return useMemo(() => (userId ? unreadCount(messages, userId) : 0), [messages, userId]);
}
