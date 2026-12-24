import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useRow } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { isExcursion } from '@/domain/excursion';
import { canManage, canView } from '@/domain/permissions';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';

import { ExcursionForm } from './ExcursionForm';
import { ItemUnavailable } from './ItemUnavailable';
import { goBackOr, planningPath } from './planDisplay';
import { PlanEventForm } from './PlanEventForm';
import { PlanEventView } from './PlanEventView';

/** Fiche d'un événement du planning : lecture pour tous ceux qui le voient, modification pour son propriétaire. */
export default function PlanEventDetailScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <PlanEventDetail ctx={ctx} />;
}

function PlanEventDetail({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me } = ctx;
  const params = useLocalSearchParams<{ eventId?: string | string[] }>();
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;
  const event = useRow('planEvents', eventId);
  const [editing, setEditing] = useState(false);

  // Supprimé, repassé en privé par son propriétaire, ou identité changée : on explique au lieu de planter.
  if (!event || event.tripId !== tripId || !canView(event, me.id, trip)) {
    return (
      <ItemUnavailable
        headerTitle={t('planning.title')}
        title={t('planning.unavailable.title')}
        message={t('planning.unavailable.message')}
        backLabel={t('planning.unavailable.back')}
        onBack={() => goBackOr(planningPath(tripId))}
        testID="plan-event-unavailable"
      />
    );
  }

  if (editing && canManage(event, me.id)) {
    if (isExcursion(event)) return <ExcursionForm ctx={ctx} event={event} onDone={() => setEditing(false)} />;
    return <PlanEventForm ctx={ctx} event={event} onDone={() => setEditing(false)} />;
  }
  return <PlanEventView ctx={ctx} event={event} onEdit={() => setEditing(true)} />;
}
