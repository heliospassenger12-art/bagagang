import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { deviceTimeZone } from '@/domain/dates';
import { canView } from '@/domain/permissions';
import { isTransportTicket } from '@/domain/tickets';
import type { Ticket } from '@/domain/types';
import { goBackOr, ticketPath, ticketsPath } from '@/features/planning/planDisplay';
import { EntryDocsCard } from '@/features/entry';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { Button, Card, Fab, Icon, Screen, ScreenHeader, SectionHeader, Text, useTheme } from '@/ui';

import { TicketCard } from './TicketCard';
import { sortTickets } from './ticketModel';

/**
 * « Billets et papiers » : les billets de TRANSPORT visibles par l'identité affichée, puis les papiers d'entrée, à
 * part. Les billets d'un autre genre (concert, musée, hôtel) vivent au Programme ; ceux qui sont déjà enregistrés
 * restent ici, en bas.
 */
export default function TicketsScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <TicketsContent ctx={ctx} />;
}

function TicketsContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const { colors, radius, spacing } = useTheme();
  const deviceTz = useMemo(() => deviceTimeZone(), []);
  const tickets = useRows('tickets', (ticket) => ticket.tripId === tripId, [tripId]);
  // Règle privé / partagé : on ne montre que ce que l'identité affichée a le droit de voir.
  const visible = useMemo(
    () => sortTickets(tickets.filter((ticket) => canView(ticket, me.id, trip))),
    [tickets, me.id, trip],
  );

  const openNew = () => router.push(`${ticketsPath(tripId)}/new`);

  const card = (ticket: Ticket) => (
    <TicketCard
      key={ticket.id}
      ticket={ticket}
      deviceTz={deviceTz}
      tripTimezone={trip.timezone}
      ownerName={ticket.ownerId === me.id ? undefined : usersById[ticket.ownerId]?.name}
      onPress={() => router.push(ticketPath(tripId, ticket.id))}
    />
  );
  const transport = visible.filter(isTransportTicket);
  const others = visible.filter((ticket) => !isTransportTicket(ticket));

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          title={t('tickets.screenTitle')}
          subtitle={trip.name}
          back={() => goBackOr(`/trip/${tripId}`)}
          right={<CurrentUserChip />}
        />
      }
      // Sans billet, le bouton de la carte suffit : jamais deux « ajouter » à l'écran.
      floating={transport.length > 0 ? <Fab icon="add" onPress={openNew} accessibilityLabel={t('tickets.list.add')} testID="tickets-add" /> : null}
      testID="tickets-screen">
      <View style={{ gap: spacing.md, paddingTop: spacing.sm, paddingBottom: 96 }}>
        {transport.length > 0 ? (
          transport.map(card)
        ) : (
          <Card style={{ gap: spacing.md }} testID="tickets-empty">
            <View style={[styles.row, { gap: spacing.md }]}>
              <View style={[styles.bubble, { backgroundColor: colors.accentSoft, borderRadius: radius.md }]}>
                <Icon name="ticket-outline" size={26} tone="accent" />
              </View>
              <View style={styles.flex}>
                <Text variant="title2" accessibilityRole="header">
                  {t('tickets.list.emptyTitle')}
                </Text>
                <Text variant="subhead" tone="secondary">
                  {t('tickets.list.emptyMessage')}
                </Text>
              </View>
            </View>
            <Button title={t('tickets.list.add')} variant="accent" size="lg" fullWidth onPress={openNew} testID="tickets-add" />
          </Card>
        )}

        {/* À part : ce ne sont pas des billets. */}
        <SectionHeader title={t('tickets.list.papers')} style={{ marginBottom: 0 }} />
        <EntryDocsCard tripId={tripId} destination={trip.destination} userId={me.id} />

        {others.length > 0 ? (
          <View style={{ gap: spacing.md }} testID="tickets-others">
            <SectionHeader title={t('tickets.list.others')} style={{ marginBottom: 0 }} />
            <Text variant="footnote" tone="secondary">
              {t('tickets.list.othersHint')}
            </Text>
            {others.map(card)}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  bubble: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
});
