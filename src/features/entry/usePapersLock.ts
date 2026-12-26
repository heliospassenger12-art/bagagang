import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { t } from '@/i18n';
import { deviceLockAvailable, unlockWithDevice, type UnlockResult } from '@/services/deviceLock';
import { clearOpenedPapers } from '@/services/paperVault';

/**
 * Verrou de « Mes papiers » : les photos des papiers restent cachées tant que la personne ne
 * s'est pas reconnue (Face ID ou code du téléphone). Se referme dès que l'app passe en arrière-plan.
 * Sans verrou réglé sur le téléphone (ou sur le web), rien n'est demandé.
 */
export function usePapersLock() {
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    let alive = true;
    void deviceLockAvailable().then((available) => {
      if (alive && !available) setUnlocked(true);
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        // Plus aucune copie en clair d'un papier une fois l'app quittée.
        clearOpenedPapers();
        // Refermé TOUT DE SUITE : le téléphone peut figer l'app avant d'avoir répondu à la question suivante.
        setUnlocked(false);
        void deviceLockAvailable().then((available) => {
          if (alive && !available) setUnlocked(true);
        });
      }
    });
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);

  /** Vrai si l'on peut montrer les papiers ; sinon demande Face ID d'abord. */
  const ensureUnlocked = useCallback(async (): Promise<UnlockResult> => {
    if (unlocked) return 'ok';
    const result = await unlockWithDevice(t('entry.papers.unlockPrompt'), t('entry.papers.unlockCancel'));
    if (result === 'ok') setUnlocked(true);
    return result;
  }, [unlocked]);

  return { unlocked, ensureUnlocked };
}
