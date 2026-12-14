import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';

import { OfflineContent } from './OfflineContent';

/**
 * Écran « Hors ligne » d'un voyage : ce qui est enregistré sur le téléphone (vu par l'identité
 * affichée), le carnet de voyage en PDF et les rares actions qui demandent du réseau.
 */
export default function OfflineScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  // `key` : changer d'identité (« Je suis… ») repart d'un contrôle neuf, fait pour cette personne.
  return <OfflineContent key={ctx.me.id} ctx={ctx} />;
}
