import { useMemo } from 'react';

import { useRow, useRows } from '@/data/db';
import { useCurrentUserId } from '@/data/session';
import { tripRemainingCount } from '@/domain/checklists';
import type { ID } from '@/domain/types';

/**
 * Nombre d'éléments pas encore cochés dans les listes du voyage que l'identité affichée voit :
 * c'est le chiffre de la pastille de l'onglet « Listes ». Recalculé dès qu'une case est cochée.
 */
export function useListsRemaining(tripId: ID): number {
  const userId = useCurrentUserId();
  const trip = useRow('trips', tripId);
  const lists = useRows('checklists', (list) => list.tripId === tripId, [tripId]);
  const items = useRows('checklistItems', (item) => item.tripId === tripId, [tripId]);
  return useMemo(() => tripRemainingCount(lists, items, userId, trip), [lists, items, userId, trip]);
}
