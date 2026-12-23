/**
 * « À faire maintenant » : UNE petite suggestion sur la page d'un voyage, PENDANT (une dépense) et APRÈS (les
 * souvenirs). Avant le départ, c'est le fil « Préparer le voyage » qui guide (`prepThread.ts`). Une suggestion
 * fermée ne revient pas pour ce voyage.
 */
import type { TripStatus } from './dates';

export type NextStepKey = 'expense' | 'memories';

export interface NextStepInput {
  status: TripStatus;
  /** Dépenses que l'identité affichée voit. */
  expenseCount: number;
  /** Suggestions déjà fermées pour ce voyage. */
  dismissed: readonly string[];
}

/** La suggestion à montrer, ou `null` s'il n'y a rien d'utile à proposer. */
export function nextTripStep({ status, expenseCount, dismissed }: NextStepInput): NextStepKey | null {
  const key: NextStepKey | null = status === 'past' ? 'memories' : status === 'ongoing' && expenseCount === 0 ? 'expense' : null;
  return key && !dismissed.includes(key) ? key : null;
}
