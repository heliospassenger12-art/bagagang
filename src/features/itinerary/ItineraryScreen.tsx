import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';

import { ItineraryContent } from './ItineraryContent';

/** Itinéraire du voyage : les étapes visibles par l'identité affichée, jour par jour, sur la carte. */
export default function ItineraryScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  // `key` : changer d'identité (« Je suis… ») remet à zéro le jour choisi et l'étape sélectionnée.
  return <ItineraryContent key={ctx.me.id} ctx={ctx} />;
}
