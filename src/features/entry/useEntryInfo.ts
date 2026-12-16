import { useMemo } from 'react';

import { DESTINATIONS } from '@/data/destinations';
import { ENTRY_RULES } from '@/data/entryRules';
import { entryInfoFor, type EntryInfo } from '@/domain/entryRules';

/** Papiers d'entrée pour la destination du voyage, ou `null` (ville inconnue, France…). */
export function useEntryInfo(destination: string): EntryInfo | null {
  return useMemo(() => entryInfoFor(destination, DESTINATIONS, ENTRY_RULES), [destination]);
}
