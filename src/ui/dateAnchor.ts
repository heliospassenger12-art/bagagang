/**
 * « Repartir de la dernière date » : un calendrier vide s'ouvre sur la dernière date choisie dans CE voyage, sinon sur
 * le premier jour du voyage, jamais sur aujourd'hui. Gardé en mémoire le temps de la visite, rien n'est enregistré.
 */
import { useEffect, useSyncExternalStore } from 'react';

const picked = new Map<string, Date>();
const bases = new Map<string, number>();
let current: string | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Retient une date choisie dans un calendrier (voyage ouvert). */
export function rememberDate(date: Date): void {
  if (!current) return;
  picked.set(current, new Date(date));
  notify();
}

/** Dernière date choisie dans ce voyage, ou `null`. */
export function lastPickedDate(scope: string): Date | null {
  return picked.get(scope) ?? null;
}

/** Ouvre un voyage : `base` est son premier jour. Des dates de voyage changées font oublier la dernière choisie. */
export function openDateScope(scope: string, base: Date | null): void {
  const time = base?.getTime() ?? NaN;
  if (!Number.isNaN(time)) {
    if (bases.has(scope) && bases.get(scope) !== time) picked.delete(scope);
    bases.set(scope, time);
  }
  current = scope;
  notify();
}

export function closeDateScope(scope: string): void {
  if (current !== scope) return;
  current = null;
  notify();
}

export function useDateScope(scope: string | null, base: Date | null): void {
  const time = base?.getTime() ?? null;
  useEffect(() => {
    if (!scope) return;
    openDateScope(scope, time === null ? null : new Date(time));
    return () => closeDateScope(scope);
  }, [scope, time]);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Instant d'où repartir (`null` hors d'un voyage). */
export function anchorTime(): number | null {
  if (!current) return null;
  return picked.get(current)?.getTime() ?? bases.get(current) ?? null;
}

export function useAnchorTime(): number | null {
  return useSyncExternalStore(subscribe, anchorTime, () => null);
}
