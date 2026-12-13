import { useMemo } from 'react';

import { useRow, useRows } from '@/data/db';
import { useCurrentUserId } from '@/data/session';
import { unreadCount } from '@/domain/chat';
import type { ID } from '@/domain/types';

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
