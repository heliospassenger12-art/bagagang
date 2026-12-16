import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { deviceTimeZone } from '@/domain/dates';
import { canView } from '@/domain/permissions';
import type { Ticket } from '@/domain/types';
import { goBackOr, ticketPath, ticketsPath } from '@/features/planning/planDisplay';
import { EntryDocsCard } from '@/features/entry';
import { CurrentUserChip, TripUnavailable } from '@/features/trip';
import { t } from '@/i18n';
import { EmptyState, Fab, Screen, ScreenHeader, useTheme } from '@/ui';

import { TicketCard } from './TicketCard';
import { sortTickets } from './ticketModel';

/** Billets du voyage visibles par l'identité affichée. */
export default function TicketsScreen() {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable />;
  return <TicketsContent ctx={ctx} />;
}

function TicketsContent({ ctx }: { ctx: TripContext }) {
  const { tripId, trip, me, usersById } = ctx;
  const { spacing } = useTheme();
  const deviceTz = useMemo(() => deviceTimeZone(), []);
  const tickets = useRows('tickets', (ticket) => ticket.tripId === tripId, [tripId]);
  // Règle privé / partagé : on ne montre que ce que l'identité affichée a le droit de voir.
  const visible = useMemo(
    () => sortTickets(tickets.filter((ticket) => canView(ticket, me.id, trip))),
    [tickets, me.id, trip],
  );

  const openNew = () => router.push(`${ticketsPath(tripId)}/new`);

  const renderTicket = ({ item }: { item: Ticket }) => (
    <View style={{ marginBottom: spacing.sm }}>
      <TicketCard
        ticket={item}
        deviceTz={deviceTz}
        tripTimezone={trip.timezone}
        ownerName={item.ownerId === me.id ? undefined : usersById[item.ownerId]?.name}
        onPress={() => router.push(ticketPath(tripId, item.id))}
      />
    </View>
  );

  return (
    <Screen
      padded={false}
      header={
        <ScreenHeader
          title={t('tickets.title')}
          subtitle={trip.name}
          back={() => goBackOr(`/trip/${tripId}`)}
          right={<CurrentUserChip />}
        />
      }
      floating={<Fab icon="add" onPress={openNew} accessibilityLabel={t('tickets.list.add')} testID="tickets-add" />}
      testID="tickets-screen">
      <FlatList
        data={visible}
        keyExtractor={(ticket) => ticket.id}
        renderItem={renderTicket}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: 96 },
        ]}
        ListHeaderComponent={
          <View style={{ marginBottom: spacing.md }}>
            <EntryDocsCard tripId={tripId} destination={trip.destination} />
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <EmptyState
              icon="ticket-outline"
              title={t('tickets.list.emptyTitle')}
              message={t('tickets.list.emptyMessage')}
              actionLabel={t('tickets.list.add')}
              onAction={openNew}
              testID="tickets-empty"
            />
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: { flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center' },
});
