import { useMemo } from 'react';

import { ENTRY_RULES } from '@/data/entryRules';
import { townPoint } from '@/data/townPoints';
import { entryCountryOf, entryInfoForCountry, type EntryInfo } from '@/domain/entryRules';
import { useDestination } from '@/services/towns';

/** Pays dont il faut les papiers : celui de la destination, ou sa terre d'outre-mer. `null` : ville inconnue. */
export function useEntryCountry(destination: string): string | null {
  const country = useDestination(destination)?.country;
  return country ? entryCountryOf(country, townPoint(destination)) : null;
}

/** Papiers d'entrée pour la destination du voyage (ville, région, pays ou station de ski), ou `null` (inconnue, France…). */
export function useEntryInfo(destination: string): EntryInfo | null {
  const country = useEntryCountry(destination);
  return useMemo(() => (country ? entryInfoForCountry(country, ENTRY_RULES) : null), [country]);
}
