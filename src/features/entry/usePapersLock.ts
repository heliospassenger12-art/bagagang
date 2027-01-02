import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { t } from '@/i18n';
import { deviceLockAvailable, unlockWithDevice, type UnlockResult } from '@/services/deviceLock';
import { clearOpenedPapers } from '@/services/paperVault';

/** `no-lock` : ce téléphone n'a ni code ni Face ID, il n'y a rien à demander. L'écran prévient avant d'ouvrir. */
export type PapersUnlock = UnlockResult | 'no-lock';

/** Dans un navigateur, « Mes papiers » n'ont ni coffre ni Face ID (et ne restent pas) : rien n'est demandé. */
const free = () => Platform.OS === 'web';

/**
 * Verrou de « Mes papiers » : les photos des papiers restent cachées tant que la personne ne
 * s'est pas reconnue (Face ID ou code du téléphone). Se referme dès que l'app passe en arrière-plan.
 * Téléphone SANS code : les papiers restent fermés aussi, et ne s'ouvrent qu'après un avertissement (`openAnyway`).
 */
export function usePapersLock() {
  const [unlocked, setUnlocked] = useState(free);
  const [noLock, setNoLock] = useState(false);

  useEffect(() => {
    if (free()) return;
    let alive = true;
    const look = () =>
      void deviceLockAvailable().then((available) => {
        if (alive) setNoLock(!available);
      });
    look();
    const subscription = AppState.addEventListener('change', (state) => {
      // Un code a pu être ajouté (ou enlevé) dans les Réglages du téléphone.
      if (state === 'active') look();
      if (state === 'background') {
        // Plus aucune copie en clair d'un papier une fois l'app quittée.
        clearOpenedPapers();
        setUnlocked(false);
      }
    });
    return () => {
      alive = false;
      subscription.remove();
    };
  }, []);

  /** Vrai si l'on peut montrer les papiers ; sinon demande Face ID d'abord. */
  const ensureUnlocked = useCallback(async (): Promise<PapersUnlock> => {
    if (unlocked) return 'ok';
    // Relu à l'instant d'ouvrir : le code du téléphone a pu changer depuis.
    if (!(await deviceLockAvailable())) return 'no-lock';
    const result = await unlockWithDevice(t('entry.papers.unlockPrompt'), t('entry.papers.unlockCancel'));
    if (result === 'ok') setUnlocked(true);
    return result;
  }, [unlocked]);

  /** Téléphone sans code : la personne a lu l'avertissement et ouvre quand même, jusqu'à ce qu'elle quitte l'app. */
  const openAnyway = useCallback(() => setUnlocked(true), []);

  return { unlocked, noLock, ensureUnlocked, openAnyway };
}
