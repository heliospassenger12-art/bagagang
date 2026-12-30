/** Les pays d'un voyage (code « FR »), pour ce qui en dépend : numéros d'urgence, valise, préparatifs. */
import { useEffect, useMemo } from 'react';

import { ALL_COUNTRIES, knownDestination } from '@/data/destinations';
import { useTownBook } from '@/data/townBook';
import { normalizeDestination } from '@/domain/destinations';
import { stopNames } from '@/domain/roadTrip';

import { findTown } from './towns';

/** Le pays d'une étape : celui de la ville connue, sinon celui qui est écrit après la virgule (« Japy, France »). */
export function countryOfStop(name: string): string | null {
  const known = knownDestination(name)?.country;
  if (known) return known;
  const written = normalizeDestination(name.split(',').slice(1).pop() ?? '');
  return written ? (Object.entries(ALL_COUNTRIES).find(([, country]) => normalizeDestination(country.name) === written)?.[0] ?? null) : null;
}

/** Un pays par étape connue, dans l'ordre et sans doublon. Une ville encore inconnue est cherchée comme pendant la saisie : l'écran se complète. */
export function useTripCountries(destination: string): readonly string[] {
  const book = useTownBook((state) => state.byName);
  const stops = useMemo(() => stopNames(destination), [destination]);
  useEffect(() => {
    for (const stop of stops) if (stop.trim() && !countryOfStop(stop)) void findTown(stop);
  }, [stops]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- le livre des villes grandit après coup : on relit quand il change
  return useMemo(() => [...new Set(stops.flatMap((stop) => countryOfStop(stop) ?? []))], [stops, book]);
}
