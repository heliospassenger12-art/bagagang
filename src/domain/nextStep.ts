/**
 * « À faire maintenant » : UNE petite suggestion sur la page d'un voyage, PENDANT (une dépense) et APRÈS (les comptes
 * s'il reste à rembourser, puis le livre du voyage s'il y a des photos ; sinon « À votre tour ? » pour l'invité qui n'a jamais organisé de voyage, ou les photos à
 * ajouter). Avant le départ, c'est le fil « Préparer le voyage » qui guide (`prepThread.ts`). Une suggestion fermée ne
 * revient pas pour ce voyage, et aucune autre ne la remplace.
 */
import type { TripStatus } from './dates';
import type { ID, Trip } from './types';

export type NextStepKey = 'expense' | 'settle' | 'book' | 'memories' | 'own';

const AFTER: readonly NextStepKey[] = ['book', 'memories', 'own'];

export interface NextStepInput {
  status: TripStatus;
  /** Dépenses que l'identité affichée voit. */
  expenseCount: number;
  /** Il reste un virement entre moi et quelqu'un. */
  owing?: boolean;
  /** Photos du voyage que l'identité affichée voit, et qui sont sur cet appareil. */
  photoCount: number;
  /** Vrai pour qui n'a encore organisé aucun voyage (`neverOrganized`). */
  guest?: boolean;
  /** Suggestions déjà fermées pour ce voyage. */
  dismissed: readonly string[];
}

/** La suggestion à montrer, ou `null` s'il n'y a rien d'utile à proposer. */
export function nextTripStep({ status, expenseCount, owing = false, photoCount, guest = false, dismissed }: NextStepInput): NextStepKey | null {
  if (status === 'past') {
    // L'argent d'abord ; une fois réglé (ou rangé), les souvenirs prennent la suite.
    if (owing && !dismissed.includes('settle')) return 'settle';
    if (AFTER.some((key) => dismissed.includes(key))) return null;
    if (photoCount > 0) return 'book';
    return guest ? 'own' : 'memories';
  }
  return status === 'ongoing' && expenseCount === 0 && !dismissed.includes('expense') ? 'expense' : null;
}

/** Vrai si cette personne n'a créé aucun voyage. Celui de l'exemple, créé au nom de chacun, ne compte pas. */
export function neverOrganized(trips: readonly Pick<Trip, 'name' | 'createdBy'>[], userId: ID, exampleName: string): boolean {
  return !trips.some((trip) => trip.createdBy === userId && trip.name !== exampleName);
}
