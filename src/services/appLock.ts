/**
 * Verrou de l'app : quand il est activé, BagaGang demande Face ID (ou le code du téléphone) à chaque
 * ouverture et cache son contenu dans le sélecteur d'apps. Réglé sur CE téléphone, jamais synchronisé.
 * Sans verrou réglé sur le téléphone (ou dans un navigateur), il ne peut pas être activé.
 */
import { session } from '@/data/session';

import { deviceLockAvailable, unlockWithDevice } from './deviceLock';

export type AppLockChange = 'ok' | 'unavailable' | 'refused';

/**
 * Active ou coupe le verrou. Les deux demandent de se reconnaître : on n'active pas un verrou qu'on
 * ne saurait pas ouvrir, et quelqu'un qui emprunte le téléphone déverrouillé ne peut pas le couper.
 */
export async function setAppLock(on: boolean, prompt: string, cancelLabel: string): Promise<AppLockChange> {
  if (!(await deviceLockAvailable())) {
    // Plus de code sur le téléphone : le verrou ne protège plus rien, on le coupe sans rien demander.
    if (!on) session.set({ appLock: false });
    return on ? 'unavailable' : 'ok';
  }
  if ((await unlockWithDevice(prompt, cancelLabel)) !== 'ok') return 'refused';
  session.set({ appLock: on });
  return 'ok';
}
