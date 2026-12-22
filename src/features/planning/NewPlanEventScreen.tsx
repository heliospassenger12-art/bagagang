import { useLocalSearchParams } from 'expo-router';

import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';

import { PlanEventForm } from './PlanEventForm';

/**
 * Création d'un événement du planning (privé par défaut).
 * `?stay=1` : « Où dormez-vous ? » — un logement sans réservation (chez des proches), proposé pour tout le séjour.
 */
export default function NewPlanEventScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ stay?: string | string[] }>();
  const stay = (Array.isArray(params.stay) ? params.stay[0] : params.stay) === '1';
  if (!ctx) return <TripUnavailable />;
  if (!stay) return <PlanEventForm ctx={ctx} />;
  return (
    <PlanEventForm
      ctx={ctx}
      preset={{ type: 'lodging', title: t('stay.home.presetTitle'), day: ctx.trip.startDate, endDay: ctx.trip.endDate }}
    />
  );
}
