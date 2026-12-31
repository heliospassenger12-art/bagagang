/** Ce qu'un écran peut dire d'un fichier partagé : jusqu'où il va depuis cet appareil, et pourquoi il manque. */
import { Platform } from 'react-native';

import { useIsTripOnline, useSyncState } from '@/data/syncState';
import type { ID } from '@/domain/types';
import { dePrefix, t } from '@/i18n';
import { isHere } from '@/services/files';
import { useIsOffline } from '@/services/network';
import { isElsewhere } from '@/services/sync/siteFiles';

import { useFilesArrival } from './useLocalFileUri';

/**
 * `gang` : les autres le reçoivent. `notOnline` : le voyage n'est que sur cet appareil. `stays` : voyage en clair, d'avant le
 * chiffrement, où le site ne dépose aucun fichier.
 */
export type FilesReach = 'gang' | 'notOnline' | 'stays';

export function useFilesReach(tripId: ID): FilesReach {
  const online = useIsTripOnline(tripId);
  const sealed = useSyncState((state) => !!state.tripKeys[tripId]);
  if (!online) return 'notOnline';
  return Platform.OS === 'web' && !sealed ? 'stays' : 'gang';
}

/** `opening` : il est ici, on le lit. Sinon, ce qu'on attend, ou plus rien (`lost`). */
export type MissingFile = 'opening' | 'arriving' | 'offline' | 'elsewhere' | 'lost';

/** Où en est un fichier que l'écran ne peut pas montrer. */
export function useMissingFile(tripId: ID, relativePath: string | null): MissingFile {
  useFilesArrival();
  // Un échec se note pendant la synchro : on relit à la fin de chaque passage.
  useSyncState((state) => state.lastSyncAt);
  const online = useIsTripOnline(tripId);
  const signedIn = useSyncState((state) => !!state.accountUserId);
  const offline = useIsOffline();
  if (!relativePath) return 'lost';
  if (isHere(relativePath)) return 'opening';
  if (!online || !signedIn) return 'lost';
  if (offline) return 'offline';
  return isElsewhere(tripId, relativePath) ? 'elsewhere' : 'arriving';
}

/** `authorName` : prénom de la personne qui l'a ajouté ; absent, c'est moi. */
export function missingFileText(state: MissingFile, authorName?: string): string {
  if (state !== 'elsewhere') return t(`common.missingFile.${state}`);
  return authorName ? t('common.missingFile.elsewhere', { de: dePrefix(authorName), name: authorName }) : t('common.missingFile.elsewhereMine');
}
