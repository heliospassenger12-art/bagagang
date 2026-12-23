import type { ID } from '@/domain/types';

import { useEntryInfo } from './useEntryInfo';
import { useMissingPapers } from './useMyPapers';

/**
 * Pastille rouge « ! » : il manque dans l'app un papier demandé par le pays du voyage. Sans relevé pour le pays,
 * aucune alerte. À n'appeler qu'avec l'identité affichée.
 */
export function usePapersAlert(destination: string, userId: ID): boolean {
  const info = useEntryInfo(destination);
  return useMissingPapers(userId, info?.rule ?? null);
}
