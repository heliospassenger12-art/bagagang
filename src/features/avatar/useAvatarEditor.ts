import { useCallback, useState } from 'react';

import { randomLook, readAvatar, STARTERS, wear, writeAvatar, type AvatarLook, type AvatarPart } from '@/domain/avatar';
import { canUndo, commitHistory, createHistory, undoHistory } from '@/domain/postcardHistory';

const same = (a: AvatarLook, b: AvatarLook) => writeAvatar(a) === writeAvatar(b);

/** L'avatar en cours de création : ce qu'il porte, et de quoi revenir en arrière. */
export function useAvatarEditor(saved: string | null | undefined) {
  const before = readAvatar(saved);
  // Sans avatar : un modèle au hasard, pour ne pas partir d'une page blanche. Rien n'est enregistré tant qu'on ne le demande pas.
  const [first] = useState(() => before ?? (STARTERS[Math.floor(Math.random() * STARTERS.length)] as AvatarLook));
  const [history, setHistory] = useState(() => createHistory(first));
  const show = useCallback((next: (look: AvatarLook) => AvatarLook) => setHistory((now) => commitHistory(now, next(now.present), { same })), []);
  const look = history.present;
  return {
    look,
    /** Il y a quelque chose à perdre en partant. */
    changed: canUndo(history) && !(before && same(before, look)),
    canUndo: canUndo(history),
    choose: useCallback((part: AvatarPart, choice: string) => show((now) => wear(now, part, choice)), [show]),
    pick: useCallback((next: AvatarLook) => show(() => next), [show]),
    random: useCallback(() => show((now) => randomLook(Math.random, now)), [show]),
    undo: useCallback(() => setHistory(undoHistory), []),
    /** Revient à l'avatar de l'ouverture (et cela aussi s'annule). */
    startAgain: useCallback(() => show(() => first), [first, show]),
  };
}
