import { useMemo } from 'react';

import { useTable } from '@/data/db';
import { isStoredPaypalMe } from '@/domain/payments';
import { canSeePhone } from '@/domain/phone';
import type { ID, User } from '@/domain/types';

/**
 * Identifiant PayPal.Me d'une personne tel que `viewerId` a le droit de le voir : le sien, ou celui
 * d'un compagnon de voyage (même règle que le numéro). `null` sinon. Se met à jour tout seul.
 */
export function useVisiblePaypalMe(user: User | null | undefined, viewerId: ID | null | undefined): string | null {
  const trips = useTable('trips');
  return useMemo(() => {
    if (!user || !isStoredPaypalMe(user.paypalMe)) return null;
    return canSeePhone(user.id, viewerId, Object.values(trips)) ? user.paypalMe : null;
  }, [user, viewerId, trips]);
}
