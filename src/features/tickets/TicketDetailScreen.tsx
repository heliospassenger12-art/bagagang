import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { useRow } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { canManage, canView } from '@/domain/permissions';
import { ItemUnavailable } from '@/features/planning/ItemUnavailable';
import { goBackOr, planEventPath, ticketsPath } from '@/features/planning/planDisplay';
import { TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';

import { TicketForm } from './TicketForm';
import { TicketView } from './TicketView';

/** Fiche d'un billet : lecture pour tous ceux qui le voient, modification pour son propriétaire. */
export default function TicketDetailScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <TicketDetail ctx={ctx} />;
}

function TicketDetail({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me } = ctx;
  const params = useLocalSearchParams<{ ticketId?: string | string[] }>();
  const ticketId = Array.isArray(params.ticketId) ? params.ticketId[0] : params.ticketId;
  const ticket = useRow('tickets', ticketId);
  const event = useRow('planEvents', ticket?.planEventId);
  const [editing, setEditing] = useState(false);

  // Supprimé, repassé en privé par son propriétaire, ou identité changée : on explique au lieu de planter.
  if (!ticket || ticket.tripId !== tripId || !canView(ticket, me.id, trip)) {
    return (
      <ItemUnavailable
        headerTitle={t('tickets.title')}
        title={t('tickets.unavailable.title')}
        message={t('tickets.unavailable.message')}
        backLabel={t('tickets.unavailable.back')}
        onBack={() => goBackOr(ticketsPath(tripId))}
        testID="ticket-unavailable"
      />
    );
  }

  // La confirmation d'un logement s'ouvre sur la fiche du logement : une réservation, une seule page.
  if (event?.type === 'lodging' && canView(event, me.id, trip)) return <Redirect href={planEventPath(tripId, event.id)} />;

  if (editing && canManage(ticket, me.id)) {
    return <TicketForm ctx={ctx} ticket={ticket} onDone={() => setEditing(false)} />;
  }
  return <TicketView ctx={ctx} ticket={ticket} onEdit={() => setEditing(true)} />;
}
