import { useSyncState } from '@/data/syncState';
import { uriFor } from '@/services/files';

/**
 * Adresse d'un fichier de l'app pour l'afficher, ou `null` s'il n'est pas (encore) sur ce
 * téléphone : photo ou billet d'un autre participant en cours de réception. L'écran se met à jour
 * tout seul quand le fichier arrive.
 */
export function useLocalFileUri(relativePath: string | null | undefined): string | null {
  // Relu à chaque fichier reçu : le composant se redessine quand la copie arrive.
  useSyncState((state) => state.filesVersion);
  return uriFor(relativePath);
}
