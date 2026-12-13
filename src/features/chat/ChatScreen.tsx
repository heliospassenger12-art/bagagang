import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';

import { ChatThread } from './ChatThread';

/**
 * Onglet « Chat » d'un voyage. Si le voyage n'existe plus ou si l'identité
 * affichée (« Je suis… ») n'y participe pas, on n'affiche aucun message :
 * seulement un état vide avec un bouton de retour.
 */
export default function ChatScreen() {
  const context = useTripContext();
  if (!context) return <TripUnavailable edges={['top']} />;
  return <ChatThread {...context} />;
}
