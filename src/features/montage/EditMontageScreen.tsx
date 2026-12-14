import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';

import { MontageForm } from './MontageForm';
import { MontageUnavailable } from './MontageUnavailable';
import { useMontageParam } from './useMontageParam';

/** Modification d'un montage, réservée à son auteur (`/trip/[tripId]/montage/[montageId]/edit`). */
export default function EditMontageScreen() {
  const ctx = useTripContext();
  const montage = useMontageParam(ctx);
  if (!ctx) return <TripUnavailable />;
  // Quelqu'un d'autre que l'auteur (ou un montage disparu) : rien à modifier ici.
  if (!montage || montage.ownerId !== ctx.me.id) return <MontageUnavailable tripId={ctx.tripId} />;
  return <MontageForm key={`${ctx.me.id}-${montage.id}`} ctx={ctx} montage={montage} />;
}
