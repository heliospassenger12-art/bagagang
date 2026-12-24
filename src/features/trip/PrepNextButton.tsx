import { useTripContext, type TripContext } from '@/data/hooks';
import type { PrepStep } from '@/domain/prepThread';
import { t } from '@/i18n';
import { IconButton } from '@/ui';

import { useNextPrepStep } from './PrepReturnFab';
import { usePrepReturn } from './prepReturn';

function Next({ ctx, from }: { ctx: TripContext; from: PrepStep }) {
  const goNext = useNextPrepStep(ctx, from);
  return <IconButton icon="checkmark" onPress={goNext} filled tone="primary" haptic="success" accessibilityLabel={t('trip.prep.validate')} testID="prep-validate" />;
}

/**
 * La coche du fil, version en-tête : pour les écrans dont le bas est déjà pris (« Ça vous tente ? » et ses quatre boutons).
 * Rien si l'écran n'a pas été ouvert depuis « Préparer le voyage ».
 */
export function PrepNextButton() {
  const from = usePrepReturn();
  const ctx = useTripContext();
  if (!from || !ctx || ctx.tripId !== from.tripId) return null;
  return <Next ctx={ctx} from={from.step} />;
}
