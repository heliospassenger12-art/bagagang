import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useTripContext } from '@/data/hooks';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';

import { ExcursionForm } from './ExcursionForm';
import { PlanEventForm } from './PlanEventForm';

/**
 * Création d'un événement du planning (privé par défaut).
 * `?stay=1` : « Où dormez-vous ? » — le logement, proposé pour tout le séjour : on choisit sa sorte (proches, location, tente…), pas un type d'événement.
 * `?excursion=1` : une excursion guidée (rendez-vous, retour).
 */
export default function NewPlanEventScreen() {
  const ctx = useTripContext();
  const params = useLocalSearchParams<{ stay?: string | string[]; excursion?: string }>();
  const [asExcursion, setAsExcursion] = useState(params.excursion === '1');
  const stay = (Array.isArray(params.stay) ? params.stay[0] : params.stay) === '1';
  if (!ctx) return <TripUnavailable />;
  if (asExcursion) return <ExcursionForm ctx={ctx} onOther={() => setAsExcursion(false)} />;
  if (!stay) return <PlanEventForm ctx={ctx} />;
  return (
    <PlanEventForm
      ctx={ctx}
      stayMode
      preset={{ type: 'lodging', title: t('stay.home.presetTitle'), day: ctx.trip.startDate, endDay: ctx.trip.endDate }}
    />
  );
}
