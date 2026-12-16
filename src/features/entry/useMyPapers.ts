import { useMemo } from 'react';

import { useSession } from '@/data/session';
import type { EntryRule } from '@/domain/entryRules';
import { missingPapers, type TravelPaper } from '@/domain/papers';
import type { ID } from '@/domain/types';

const NONE: TravelPaper[] = [];

/** Papiers rangés sur ce téléphone par `userId` (à n'appeler QU'AVEC l'identité affichée). */
export function useMyPapers(userId: ID | null | undefined): TravelPaper[] {
  return useSession((state) => (userId ? state.papersByUser?.[userId] : undefined) ?? NONE);
}

/** Vrai s'il manque un papier demandé par le pays (alerte rouge « ! »). */
export function useMissingPapers(userId: ID | null | undefined, rule: EntryRule | null): boolean {
  const papers = useMyPapers(userId);
  return useMemo(() => missingPapers(rule, papers).length > 0, [rule, papers]);
}
