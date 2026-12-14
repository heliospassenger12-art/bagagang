import { useLocalSearchParams } from 'expo-router';

import { useRow } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { canView } from '@/domain/permissions';
import type { Montage } from '@/domain/types';

/**
 * Le montage désigné par l'adresse (`…/montage/[montageId]`), seulement s'il appartient au voyage
 * ET si l'identité affichée a le droit de le voir. Sinon `undefined` : l'écran montre « indisponible ».
 */
export function useMontageParam(ctx: TripContext | null): Montage | undefined {
  const params = useLocalSearchParams<{ montageId?: string | string[] }>();
  const montageId = Array.isArray(params.montageId) ? params.montageId[0] : params.montageId;
  const montage = useRow('montages', montageId ?? '');
  if (!ctx || !montage || montage.tripId !== ctx.tripId) return undefined;
  return canView(montage, ctx.me.id, ctx.trip) ? montage : undefined;
}
