/**
 * La case de la « Proposition de séjour » que la personne veut remplir (« mardi matin »). Elle la
 * touche, choisit une idée dans Explorer, et l'ajout se fait à ce moment-là. Gardée en mémoire le temps
 * du parcours seulement : rien n'est enregistré ni envoyé.
 */
import { useSyncExternalStore } from 'react';

import { formatDayLong } from '@/domain/dates';
import type { SlotTarget } from '@/domain/programDraft';
import type { ID } from '@/domain/types';
import { t } from '@/i18n';

export interface PendingSlot extends SlotTarget {
  tripId: ID;
  /** Qui a touché la case : une autre identité ne la reprend pas. */
  userId: ID;
  /** Road trip : la ville où l'on est ce jour-là. Explorer la montre tant que la case attend, sans changer l'étape choisie à la main. */
  stop: string | null;
}

let pending: PendingSlot | null = null;
/** Combien de cases ont été touchées : à chacune, Explorer repart d'une page neuve (ni la recherche d'avant, ni la carte). */
let turns = 0;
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
  turns += 1;
  emit();
}

export function clearSlotTarget(): void {
  if (!pending) return;
  pending = null;
  emit();
}

/** Road trip : une autre étape touchée pendant que la case attend. C'est là que la personne veut chercher. */
export function moveSlotTarget(tripId: ID, stop: string): void {
  if (pending?.tripId !== tripId) return;
  pending = { ...pending, stop };
  emit();
}

/** La case en attente pour CE voyage et CETTE personne, sinon `null`. */
export function useSlotTarget(tripId: ID, userId: ID | null): PendingSlot | null {
  const current = useSyncExternalStore(subscribe, () => pending, () => pending);
  return current && current.tripId === tripId && current.userId === userId ? current : null;
}

export function useSlotTurn(): number {
  return useSyncExternalStore(subscribe, () => turns, () => turns);
}

/** « Pour mardi matin ». */
export function slotTargetLabel(target: SlotTarget): string {
  const weekday = formatDayLong(target.day).split(' ')[0] ?? '';
  return t(`wishes.organizeScreen.forSlot.${target.moment}`, { day: weekday });
}
