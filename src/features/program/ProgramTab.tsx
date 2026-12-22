import { useState } from 'react';

import ItineraryScreen from '@/features/itinerary/ItineraryScreen';
import PlanningScreen from '@/features/planning/PlanningScreen';

/**
 * Onglet « Programme » : le planning jour par jour et la carte des trajets sont deux vues du même
 * onglet. L'adresse `/itinerary` reste un écran à part, ouvert par les liens vers une étape précise.
 */
export default function ProgramTab() {
  const [view, setView] = useState<'days' | 'map'>('days');
  return view === 'map' ? <ItineraryScreen onView={setView} /> : <PlanningScreen onView={setView} />;
}
