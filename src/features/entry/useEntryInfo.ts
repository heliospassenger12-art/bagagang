import { useMemo } from 'react';

import { ENTRY_RULES } from '@/data/entryRules';
import { entryInfoForCountry, type EntryInfo } from '@/domain/entryRules';
import { useDestination } from '@/services/towns';

/** Papiers d'entrée pour la destination du voyage (ville, région, pays ou station de ski), ou `null` (inconnue, France…). */
export function useEntryInfo(destination: string): EntryInfo | null {
  const country = useDestination(destination)?.country;
  return useMemo(() => (country ? entryInfoForCountry(country, ENTRY_RULES) : null), [country]);
}
