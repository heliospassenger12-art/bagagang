import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';
import type { ProgramView } from '@/features/trip/ProgramSwitch';

import { ItineraryContent } from './ItineraryContent';

/**
 * Itinéraire du voyage : les étapes visibles par l'identité affichée, jour par jour, sur la carte.
 * `onView` : affiché dans l'onglet « Programme » (pas de retour, la barre d'onglets tient le bas).
 */
export default function ItineraryScreen({ onView }: { onView?: (view: ProgramView) => void }) {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable edges={onView ? ['top'] : undefined} />;
  // `key` : changer d'identité (« Je suis… ») remet à zéro le jour choisi et l'étape sélectionnée.
  return <ItineraryContent key={ctx.me.id} ctx={ctx} onView={onView} />;
}
