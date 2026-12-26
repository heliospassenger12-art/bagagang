import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

/**
 * Verrou du téléphone (Face ID, Touch ID ou code) pour les données les plus sensibles
 * (« Mes papiers »). Aucune fonction ne lève d'erreur.
 */

/**
 * Le téléphone a-t-il un verrou à vérifier ? Sans code ni Face ID réglés, il n'y a rien à demander.
 * Dans le doute (le téléphone n'a pas su répondre) : oui. Une panne ne doit jamais ouvrir un verrou.
 */
export async function deviceLockAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    return level !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return true;
  }
}

export type UnlockResult = 'ok' | 'cancelled' | 'failed';

/** Demande Face ID (ou le code du téléphone en secours). `reason` s'affiche dans la fenêtre du système. */
export async function unlockWithDevice(reason: string, cancelLabel: string): Promise<UnlockResult> {
  if (!(await deviceLockAvailable())) return 'ok';
  try {
    const result = await LocalAuthentication.authenticateAsync({ promptMessage: reason, cancelLabel, disableDeviceFallback: false });
    if (result.success) return 'ok';
    return result.error === 'user_cancel' || result.error === 'system_cancel' || result.error === 'app_cancel' ? 'cancelled' : 'failed';
  } catch {
    return 'failed';
  }
}
