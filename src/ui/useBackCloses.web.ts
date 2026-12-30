import { useEffect, useRef } from 'react';

import { BackStack } from './backStack';

let stack: BackStack | null = null;

/**
 * Un seul écouteur pour tout le site. Il doit passer AVANT celui du routeur, sinon la page a déjà changé (et ce qui y était écrit
 * est perdu) quand on la ramène. Chrome appelle ces écouteurs dans l'ordre où ils ont été posés, sans regarder `capture` :
 * d'où la pose dès le chargement du fichier, plus bas ; le routeur, lui, attend son premier affichage.
 */
function backStack(): BackStack | null {
  if (stack || typeof window === 'undefined' || !window.history) return stack;
  const { history } = window;
  const go = history.go.bind(history);
  const made = new BackStack({ go, here: () => (history.state as { id?: string } | null)?.id ?? null });
  history.go = (delta?: number) => {
    made.own();
    go(delta);
  };
  window.addEventListener(
    'popstate',
    (event) => {
      if (made.moved()) event.stopImmediatePropagation();
    },
    { capture: true },
  );
  stack = made;
  return stack;
}

backStack();

/** Site : le geste « retour » ferme la fenêtre ouverte sans quitter la page (`BackStack`). */
export function useBackCloses(open: boolean, close: () => void) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => (open ? backStack()?.add(() => latest.current()) : undefined), [open]);
}
