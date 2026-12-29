import { useState } from 'react';

import type { TripCover } from '@/domain/memories';
import { useFilesArrival } from '@/features/common/useLocalFileUri';
import { uriFor } from '@/services/files';

/**
 * Adresse de la photo de couverture d'un voyage, ou `null` pour afficher l'illustration du voyage.
 * Si la photo ne se charge pas (fichier supprimé du téléphone, image importée dans un navigateur
 * puis perdue…), `onError` la met de côté : on revient à l'illustration au lieu d'un cadre vide.
 */
export function useCoverUri(cover: TripCover | undefined): { uri: string | null; onError: () => void } {
  useFilesArrival();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const uri = cover ? uriFor(cover.file) : null;
  return {
    uri: uri && uri !== failedUri ? uri : null,
    onError: () => setFailedUri(uri),
  };
}
