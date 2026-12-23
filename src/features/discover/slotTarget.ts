/**
 * La case de la « Proposition de séjour » que la personne veut remplir (« mardi matin »). Elle la
 * touche, choisit une idée dans Explorer, et l'ajout se fait à ce moment-là, avec le partage de la
 * proposition. Gardée en mémoire le temps du parcours seulement : rien n'est enregistré ni envoyé.
 */
import { useSyncExternalStore } from 'react';

import { formatDayLong } from '@/domain/dates';
import type { SlotTarget } from '@/domain/programDraft';
import type { ID, Visibility } from '@/domain/types';
import { t } from '@/i18n';

export interface PendingSlot extends SlotTarget {
  tripId: ID;
  /** Qui a touché la case : une autre identité (« Je suis… ») ne la reprend pas. */
  userId: ID;
  /** Partage choisi dans la proposition (« Pour tout le groupe » ou non). */
  visibility: Extract<Visibility, 'private' | 'group'>;
}

let pending: PendingSlot | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setSlotTarget(next: PendingSlot): void {
  pending = next;
  emit();
}

export function clearSlotTarget(): void {
  if (!pending) return;
  pending = null;
  emit();
}

/** La case en attente pour CE voyage et CETTE personne, sinon `null`. */
export function useSlotTarget(tripId: ID, userId: ID): PendingSlot | null {
  const current = useSyncExternalStore(subscribe, () => pending, () => pending);
  return current && current.tripId === tripId && current.userId === userId ? current : null;
}

/** « Pour mardi matin ». */
export function slotTargetLabel(target: SlotTarget): string {
  const weekday = formatDayLong(target.day).split(' ')[0] ?? '';
  return t(`wishes.organizeScreen.forSlot.${target.moment}`, { day: weekday });
}
