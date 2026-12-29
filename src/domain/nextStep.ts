/**
 * « À faire maintenant » : UNE petite suggestion sur la page d'un voyage, PENDANT (une dépense) et APRÈS (le livre du
 * voyage s'il y a des photos, sinon les photos à ajouter). Avant le départ, c'est le fil « Préparer le voyage » qui
 * guide (`prepThread.ts`). Une suggestion fermée ne revient pas pour ce voyage, et aucune autre ne la remplace.
 */
import type { TripStatus } from './dates';

export type NextStepKey = 'expense' | 'book' | 'memories';

export interface NextStepInput {
  status: TripStatus;
  /** Dépenses que l'identité affichée voit. */
  expenseCount: number;
  /** Photos du voyage que l'identité affichée voit. */
  photoCount: number;
  /** Suggestions déjà fermées pour ce voyage. */
  dismissed: readonly string[];
}

/** La suggestion à montrer, ou `null` s'il n'y a rien d'utile à proposer. */
export function nextTripStep({ status, expenseCount, photoCount, dismissed }: NextStepInput): NextStepKey | null {
  if (status === 'past') {
    if (dismissed.includes('book') || dismissed.includes('memories')) return null;
    return photoCount > 0 ? 'book' : 'memories';
  }
  return status === 'ongoing' && expenseCount === 0 && !dismissed.includes('expense') ? 'expense' : null;
}
