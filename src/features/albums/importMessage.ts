import { Platform } from 'react-native';

import { t } from '@/i18n';
import type { PickResult } from '@/services/media';

export type ImportSource = 'library' | 'photo' | 'video';

/**
 * Phrase à afficher quand l'import n'a rien donné. `null` = rien à dire
 * (import réussi, ou la personne a simplement refermé le sélecteur).
 */
export function importFailureMessage(result: PickResult, source: ImportSource): string | null {
  switch (result.status) {
    case 'ok':
    case 'cancelled':
      return null;
    case 'denied':
      if (source === 'library') return t('albums.add.libraryDenied');
      // `canAskAgain` faux : iOS ne reposera plus la question, il faut passer par les Réglages.
      return result.canAskAgain ? t('albums.add.cameraDenied') : t('albums.add.cameraBlocked');
    case 'unavailable':
      if (source === 'library') return t('albums.add.libraryUnavailable');
      return Platform.OS === 'web' ? t('common.notAvailableOnWeb') : t('albums.add.cameraUnavailable');
    default:
      return t('albums.add.failed');
  }
}
