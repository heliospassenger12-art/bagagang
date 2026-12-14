import { useMemo } from 'react';

import { useTable } from '@/data/db';
import { canSeePhone, isStoredPhone } from '@/domain/phone';
import type { ID, User } from '@/domain/types';

/**
 * Numéro d'un utilisateur tel que `viewerId` a le droit de le voir : le sien, ou celui d'une
 * personne qui partage un voyage avec lui. `null` sinon (même réponse que s'il n'y avait pas de
 * numéro). Le service `callTraveler` refait ce contrôle au moment d'appeler.
 */
export function useVisiblePhone(user: User | null | undefined, viewerId: ID | null | undefined): string | null {
  const trips = useTable('trips');
  return useMemo(() => {
    if (!user || !isStoredPhone(user.phone)) return null;
    return canSeePhone(user.id, viewerId, Object.values(trips)) ? user.phone : null;
  }, [user, viewerId, trips]);
}
