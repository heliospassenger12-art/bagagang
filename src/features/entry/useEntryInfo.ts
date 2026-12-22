import { useMemo } from 'react';

import { knownDestination } from '@/data/destinations';
import { ENTRY_RULES } from '@/data/entryRules';
import { entryInfoForCountry, type EntryInfo } from '@/domain/entryRules';

/** Papiers d'entrée pour la destination du voyage (ville ou station de ski), ou `null` (inconnue, France…). */
export function useEntryInfo(destination: string): EntryInfo | null {
  return useMemo(() => {
    const country = knownDestination(destination)?.country;
    return country ? entryInfoForCountry(country, ENTRY_RULES) : null;
  }, [destination]);
}
