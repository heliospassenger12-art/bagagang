import { useSyncExternalStore } from 'react';

import { useSyncState } from '@/data/syncState';
import { uriFor } from '@/services/files';
import { onWebFilesReady, webFilesVersion } from '@/services/webFiles';

/**
 * Redessine le composant quand un fichier arrive : reçu d'un autre participant (téléphone) ou lu dans la
 * base du navigateur (site). À poser dans tout composant qui appelle `uriFor` pour afficher. Rend un compteur, qui change à
 * chaque arrivée.
 */
export function useFilesArrival(): number {
  const received = useSyncState((state) => state.filesVersion);
  // Un compteur relu à l'abonnement : au démarrage, un fichier peut être prêt AVANT que l'écran n'écoute.
  return received + useSyncExternalStore(onWebFilesReady, webFilesVersion, webFilesVersion);
}

/**
 * Adresse d'un fichier de l'app pour l'afficher, ou `null` s'il n'est pas (encore) là. L'écran se met à
 * jour tout seul quand le fichier arrive.
 */
export function useLocalFileUri(relativePath: string | null | undefined): string | null {
  useFilesArrival();
  return uriFor(relativePath);
}
