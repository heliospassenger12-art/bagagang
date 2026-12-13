import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';

import { PlanEventForm } from './PlanEventForm';

/** Création d'un événement du planning (privé par défaut). */
export default function NewPlanEventScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <PlanEventForm ctx={ctx} />;
}
