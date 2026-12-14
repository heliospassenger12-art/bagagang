import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { useTripContext } from '@/data/hooks';
import type { MontagePreselection } from '@/domain/montage';
import { TripUnavailable } from '@/features/trip';

import { MontageForm } from './MontageForm';

/** Un paramètre d'adresse peut arriver en double (`?a=1&a=2`) : on garde le premier. */
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Création d'un montage, privé par défaut (`/trip/[tripId]/montage/new`).
 * Ouvert depuis un album : `?albumId=<id>` (tout l'album) ou `?mediaIds=a,b,c` (médias cochés) ;
 * ces médias sont alors déjà dans la sélection, si l'identité affichée a le droit de les diffuser.
 */
export default function NewMontageScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ albumId?: string | string[]; mediaIds?: string | string[] }>();
  const albumId = first(params.albumId);
  const mediaIds = first(params.mediaIds);
  const preselection = useMemo<MontagePreselection | undefined>(() => {
    const ids = mediaIds ? mediaIds.split(',').filter((id) => id !== '') : [];
    return albumId || ids.length > 0 ? { albumId: albumId ?? null, mediaIds: ids } : undefined;
  }, [albumId, mediaIds]);

  if (!ctx) return <TripUnavailable />;
  // `key` : si l'identité affichée change, sélection et case d'accord repartent de zéro.
  return <MontageForm key={ctx.me.id} ctx={ctx} preselection={preselection} />;
}
