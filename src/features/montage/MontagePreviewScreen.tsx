import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';

import { MontageUnavailable } from './MontageUnavailable';
import { MontagePreview } from './preview/MontagePreview';
import { useMontageParam } from './useMontageParam';

/** Aperçu animé plein écran d'un montage (`/trip/[tripId]/montage/[montageId]/preview`). */
export default function MontagePreviewScreen() {
  const ctx = useTripContext();
  const montage = useMontageParam(ctx);
  if (!ctx) return <TripUnavailable />;
  if (!montage) return <MontageUnavailable tripId={ctx.tripId} />;
  // `key` : au changement d'identité, l'aperçu repart du début avec ce que la nouvelle personne a le droit de voir.
  return <MontagePreview key={`${ctx.me.id}-${montage.id}`} ctx={ctx} montage={montage} />;
}
