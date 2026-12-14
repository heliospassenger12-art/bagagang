import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';

import { MontageUnavailable } from './MontageUnavailable';
import { MontageStudio } from './studio/MontageStudio';
import { useMontageParam } from './useMontageParam';

/** Réglages du film d'un montage, réservés à son auteur (`/trip/[tripId]/montage/[montageId]/studio`). */
export default function MontageStudioScreen() {
  const ctx = useTripContext();
  const montage = useMontageParam(ctx);
  if (!ctx) return <TripUnavailable />;
  // Quelqu'un d'autre que l'auteur (ou un montage disparu) : rien à régler ici.
  if (!montage || montage.ownerId !== ctx.me.id) return <MontageUnavailable tripId={ctx.tripId} />;
  return <MontageStudio key={`${ctx.me.id}-${montage.id}`} ctx={ctx} montage={montage} />;
}
