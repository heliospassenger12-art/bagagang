import { useRows } from '@/data/db';
import type { ID, UserProfile } from '@/domain/types';

/**
 * Fiche personnelle (privée) de `userId` — à n'appeler QU'AVEC l'identité affichée : la fiche
 * d'un autre participant ne se lit jamais.
 */
export function useMyProfile(userId: ID | null | undefined): UserProfile | undefined {
  const rows = useRows('profiles', (row) => row.userId === userId, [userId]);
  return rows[0];
}
