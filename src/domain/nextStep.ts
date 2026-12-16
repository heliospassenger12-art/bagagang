/**
 * « Prochaine étape » : UNE petite suggestion sur la page d'un voyage, choisie selon le moment
 * (avant / pendant / après) et ce qui est déjà fait. Les autres fonctions se découvrent ainsi au
 * bon moment, sans tout montrer d'un coup. Une suggestion fermée ne revient pas pour ce voyage.
 */
import type { TripStatus } from './dates';

export type NextStepKey = 'invite' | 'wish' | 'organize' | 'expense' | 'memories';

export interface NextStepInput {
  status: TripStatus;
  /** Participants du voyage (soi compris). */
  memberCount: number;
  /** Envies que l'identité affichée voit (les siennes et celles partagées). */
  wishCount: number;
  /** Événements du planning qu'elle voit. */
  plannedCount: number;
  /** Dépenses qu'elle voit. */
  expenseCount: number;
  /** Suggestions déjà fermées pour ce voyage. */
  dismissed: readonly string[];
}

/** La suggestion à montrer, ou `null` s'il n'y a rien d'utile à proposer. */
export function nextTripStep(input: NextStepInput): NextStepKey | null {
  const candidates: NextStepKey[] = [];
  if (input.status === 'upcoming') {
    if (input.memberCount <= 1) candidates.push('invite');
    if (input.wishCount === 0) candidates.push('wish');
    else if (input.plannedCount === 0) candidates.push('organize');
  } else if (input.status === 'ongoing') {
    if (input.expenseCount === 0) candidates.push('expense');
  } else {
    candidates.push('memories');
  }
  return candidates.find((key) => !input.dismissed.includes(key)) ?? null;
}
