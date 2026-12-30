import { router } from 'expo-router';
import type { StyleProp, ViewStyle } from 'react-native';

import type { ID, Ticket } from '@/domain/types';
import { t } from '@/i18n';
import { Button, Text } from '@/ui';

import { ticketPath } from './planDisplay';

export interface EventTicketsProps {
  tripId: ID;
  /** Ceux que je peux voir (`useEventTickets`). */
  tickets: readonly Ticket[];
  /** L'étape cite un billet que son propriétaire garde pour lui. */
  hidden: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Les billets d'une étape : un bouton chacun. Deux voyageurs dans le même train ont chacun le leur, à leur nom. */
export function EventTickets({ tripId, tickets, hidden, style }: EventTicketsProps) {
  if (!tickets.length) {
    return hidden ? (
      <Text variant="footnote" tone="secondary">
        {t('planning.detail.ticketHidden')}
      </Text>
    ) : null;
  }
  return tickets.map((ticket) => (
    <Button
      key={ticket.id}
      title={tickets.length > 1 ? t('planning.detail.seeTicketOf', { name: ticket.passengerName || ticket.title }) : t('planning.detail.seeTicket')}
      icon="ticket-outline"
      variant="tonal"
      onPress={() => router.push(ticketPath(tripId, ticket.id))}
      fullWidth
      style={style}
      testID="plan-event-ticket"
    />
  ));
}
