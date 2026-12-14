import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';

import { MontageDetail } from './MontageDetail';
import { MontageUnavailable } from './MontageUnavailable';
import { useMontageParam } from './useMontageParam';

/** Fiche d'un montage (`/trip/[tripId]/montage/[montageId]`) : vidéo, sélection, étapes CapCut. */
export default function MontageDetailScreen() {
  const ctx = useTripContext();
  const montage = useMontageParam(ctx);
  if (!ctx) return <TripUnavailable />;
  // Supprimé, repassé en privé par son auteur, ou identité changée : on explique au lieu de planter.
  if (!montage) return <MontageUnavailable tripId={ctx.tripId} />;
  // `key` : au changement d'identité, messages et actions en cours repartent de zéro.
  return <MontageDetail key={`${ctx.me.id}-${montage.id}`} ctx={ctx} montage={montage} />;
}
