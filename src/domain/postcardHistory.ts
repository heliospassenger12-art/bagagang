/**
 * Historique « annuler / rétablir » de l'éditeur de cartes postales.
 *
 * Fonctions PURES : l'historique est une simple valeur (`past`, `present`, `future`). Chaque
 * modification validée pousse l'état précédent dans `past` ; annuler le ressort, rétablir le rejoue.
 */

export interface History<T> {
  /** États précédents, du plus ancien au plus récent. */
  past: T[];
  present: T;
  /** États annulés, du plus proche au plus lointain. */
  future: T[];
}

/** Nombre d'étapes gardées en mémoire. */
export const HISTORY_LIMIT = 60;

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [] };
}

/**
 * Valide un nouvel état. Sans effet s'il est identique à l'état courant (`same`, par défaut `===`).
 * Tout ce qui avait été annulé est oublié ; au-delà de `limit`, les plus vieilles étapes sortent.
 */
export function commitHistory<T>(
  history: History<T>,
  next: T,
  options: { limit?: number; same?: (a: T, b: T) => boolean } = {},
): History<T> {
  const same = options.same ?? ((a: T, b: T) => a === b);
  if (same(history.present, next)) return history;
  const limit = Math.max(1, options.limit ?? HISTORY_LIMIT);
  const past = [...history.past, history.present];
  return { past: past.slice(Math.max(0, past.length - limit)), present: next, future: [] };
}

export function canUndo<T>(history: History<T>): boolean {
  return history.past.length > 0;
}

export function canRedo<T>(history: History<T>): boolean {
  return history.future.length > 0;
}

export function undoHistory<T>(history: History<T>): History<T> {
  if (!canUndo(history)) return history;
  const past = history.past.slice(0, -1);
  return { past, present: history.past[history.past.length - 1], future: [history.present, ...history.future] };
}

export function redoHistory<T>(history: History<T>): History<T> {
  if (!canRedo(history)) return history;
  const [next, ...future] = history.future;
  return { past: [...history.past, history.present], present: next, future };
}

/**
 * Retire de l'historique les états qui ne sont plus utilisables (ex. une photo dont le fichier a
 * été effacé à l'enregistrement). L'état courant est toujours gardé.
 */
export function pruneHistory<T>(history: History<T>, keep: (state: T) => boolean): History<T> {
  const past = history.past.filter(keep);
  const future = history.future.filter(keep);
  if (past.length === history.past.length && future.length === history.future.length) return history;
  return { past, present: history.present, future };
}
