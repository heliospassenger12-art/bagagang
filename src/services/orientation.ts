/**
 * Sens de l'écran. L'app reste en portrait ; seuls quelques écrans (l'agenda de la proposition de séjour) acceptent le
 * paysage. Sans effet dans un navigateur (il tourne tout seul) ; ne lève jamais d'erreur.
 */
import { Platform } from 'react-native';

async function run(effect: (module: typeof import('expo-screen-orientation')) => Promise<void>): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await effect(await import('expo-screen-orientation'));
  } catch {
    // module absent ou appareil qui refuse : l'écran garde son sens
  }
}

export const orientation = {
  /** Le réglage de toute l'app : portrait. */
  lockPortrait(): void {
    void run((module) => module.lockAsync(module.OrientationLock.PORTRAIT_UP));
  },
  /** Cet écran se lit aussi téléphone tourné. */
  allowLandscape(): void {
    void run((module) => module.unlockAsync());
  },
};
