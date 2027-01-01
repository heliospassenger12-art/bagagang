import { usePreventRemove } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { t } from '@/i18n';
import { confirm } from '@/ui/confirm';

/** Départ voulu (voyage supprimé, quitté) : les questions « Quitter sans enregistrer ? » se taisent un instant. */
let silentUntil = 0;

/** À appeler juste avant de quitter exprès un écran dont le formulaire peut contenir du texte non enregistré. */
export function leaveUnsaved() {
  silentUntil = Date.now() + 2000;
}

function ask(): Promise<boolean> {
  return confirm({
    title: t('common.unsaved.title'),
    message: t('common.unsaved.message'),
    confirmLabel: t('common.unsaved.leave'),
    cancelLabel: t('common.unsaved.stay'),
    destructive: true,
  });
}

/**
 * Un formulaire ne se referme jamais sur ce qu'on vient d'écrire sans demander : flèche, geste, bouton du téléphone ou
 * du navigateur. `values` : ce que la personne peut avoir changé (le reste, l'app le retrouve seule).
 *
 * `resumed` : la saisie vient d'un brouillon (`useDraft`), elle n'est donc enregistrée nulle part.
 *
 * Remplace le `saving` du formulaire : `setSaving(true)` avant d'enregistrer laisse sortir aussitôt, `setSaving(false)`
 * (échec) reprend la garde. `askFirst(leave)` : pour un retour qui ne change pas d'écran (fiche en cours de modification).
 */
export function useUnsavedGuard(values: readonly unknown[], resumed = false) {
  const now = JSON.stringify(values);
  const [first] = useState(now);
  const [saving, setBusy] = useState(false);
  const free = useRef(false);
  const dirty = (resumed || now !== first) && !saving;

  const setSaving = useCallback((next: boolean) => {
    free.current = next;
    setBusy(next);
  }, []);

  const askFirst = useCallback(
    async (leave: () => void) => {
      if (dirty && !free.current && !(await ask())) return;
      free.current = true;
      leave();
    },
    [dirty],
  );

  usePreventRemove(dirty, ({ repeat }) => {
    if (free.current || Date.now() < silentUntil) return repeat();
    void ask().then((ok) => {
      if (!ok) return;
      free.current = true;
      repeat();
    });
  });

  return { saving, setSaving, askFirst };
}
