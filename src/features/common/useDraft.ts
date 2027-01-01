import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { session } from '@/data/session';

/** Au-delà, ce n'est plus la même saisie. */
const KEPT_MS = 24 * 60 * 60 * 1000;

/** Ce qu'on écrivait ici quand le téléphone a rechargé l'app, ou `null`. À lire une fois, à l'ouverture du formulaire. */
export function savedDraft<T extends object>(key: string): Partial<T> | null {
  const draft = session.get().draft;
  return draft?.key === key && Date.now() - draft.at < KEPT_MS ? (draft.value as Partial<T>) : null;
}

/**
 * On quitte l'app une minute (relire un e-mail de réservation), l'iPhone la recharge : la saisie serait perdue. Elle est rangée, chiffrée
 * comme le reste, au moment où l'app passe derrière ; quitter l'écran (enregistré, ou « Quitter sans enregistrer ») l'efface.
 * `value` : `null` tant que rien n'est écrit, ou pour une fiche déjà enregistrée.
 */
export function useDraft(key: string, value: object | null): void {
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  useEffect(() => {
    const clear = () => {
      if (session.get().draft?.key === key) session.set({ draft: null });
    };
    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'active') return;
      if (latest.current) session.set({ draft: { key, at: Date.now(), value: latest.current } });
      else clear();
    });
    return () => {
      watch.remove();
      clear();
    };
  }, [key]);
}
