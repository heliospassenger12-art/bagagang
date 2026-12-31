import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import ItineraryScreen from '@/features/itinerary/ItineraryScreen';
import PlanningScreen from '@/features/planning/PlanningScreen';

/**
 * Onglet « Programme » : le planning jour par jour et la carte des trajets sont deux vues du même
 * onglet. L'adresse `/itinerary` reste un écran à part, ouvert par les liens vers une étape précise.
 */
export default function ProgramTab() {
  const [view, setView] = useState<'days' | 'map'>('days');
  // « Quoi de neuf » ouvre un jour précis (`?day=`) : c'est la liste qui le montre.
  const { day } = useLocalSearchParams<{ day?: string }>();
  const [asked, setAsked] = useState(day);
  if (day !== asked) {
    setAsked(day);
    if (day) setView('days');
  }
  return view === 'map' ? <ItineraryScreen onView={setView} /> : <PlanningScreen onView={setView} />;
}
