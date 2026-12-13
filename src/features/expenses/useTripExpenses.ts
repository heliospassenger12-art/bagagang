import { useMemo } from 'react';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { canView } from '@/domain/permissions';
import type { Expense } from '@/domain/types';

export interface TripExpenses {
  /** Tout ce que l'identité affichée a le droit de voir. */
  visible: Expense[];
  /** Dépenses communes et remboursements : les seuls à entrer dans les comptes du groupe. */
  group: Expense[];
  /** Mes dépenses perso (privées). */
  mine: Expense[];
}

/**
 * Dépenses du voyage visibles par l'identité affichée (« Je suis… »).
 * Le filtre `canView` garantit qu'une dépense perso d'un autre participant
 * n'arrive jamais jusqu'à l'écran.
 */
export function useTripExpenses(ctx: TripContext): TripExpenses {
  const { tripId, trip, me } = ctx;
  const rows = useRows('expenses', (expense) => expense.tripId === tripId, [tripId]);
  return useMemo(() => {
    const visible = rows.filter((expense) => canView(expense, me.id, trip));
    return {
      visible,
      group: visible.filter((expense) => expense.visibility === 'group'),
      mine: visible.filter(
        (expense) => expense.visibility !== 'group' && expense.ownerId === me.id && expense.kind === 'expense',
      ),
    };
  }, [rows, me.id, trip]);
}
