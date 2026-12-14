import { useMemo } from 'react';

import { useRows, useTable } from '@/data/db';
import { finishedMontagesFor } from '@/domain/montage';
import type { ID, Montage, Trip } from '@/domain/types';

export interface FinishedMontage {
  montage: Montage;
  trip: Trip;
}

/**
 * Pour l'espace « Souvenirs » : les montages TERMINÉS (vidéo rapportée) que la personne a le droit
 * de voir, tous voyages confondus, les plus récents d'abord. Les montages privés des autres et
 * ceux des voyages dont elle ne fait pas partie n'y sont jamais.
 */
export function useFinishedMontages(userId: ID | null | undefined): FinishedMontage[] {
  const montages = useRows('montages', (montage) => !!montage.resultFile, []);
  const trips = useTable('trips');
  return useMemo(() => {
    if (!userId) return [];
    return finishedMontagesFor(montages, Object.values(trips), userId)
      .map((montage) => ({ montage, trip: trips[montage.tripId] }))
      .filter((entry): entry is FinishedMontage => !!entry.trip);
  }, [montages, trips, userId]);
}
