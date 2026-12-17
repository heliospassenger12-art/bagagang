import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { deviceTimeZone } from '@/domain/dates';
import { canView } from '@/domain/permissions';
import type { Ticket } from '@/domain/types';
import { goBackOr, ticketPath, ticketsPath } from '@/features/planning/planDisplay';
import { EntryDocsCard } from '@/features/entry';
import { errorMessage } from '@/features/common/errorMessage';
import { CurrentUserChip, ImportBookingCard, ImportBookingSheet, TripUnavailable, saveImport } from '@/features/trip';
import { t } from '@/i18n';
import { EmptyState, Fab, Screen, ScreenHeader, useTheme, useToast } from '@/ui';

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
  const toast = useToast();
  // « Importer une réservation » : mail de confirmation et/ou billets, ajoutés en privé au voyage.
  const [importOpen, setImportOpen] = useState(false);
  const [importKey, setImportKey] = useState(0);
  const openImport = () => {
    setImportKey((key) => key + 1);
    setImportOpen(true);
  };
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
            <View style={{ marginTop: spacing.md }}>
              <ImportBookingCard
                pending={null}
                tripCurrency={trip.baseCurrency}
                onOpen={openImport}
                onRemove={() => undefined}
                label={t('trip.import.openInTrip')}
              />
            </View>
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
      <ImportBookingSheet
        key={importKey}
        visible={importOpen}
        initial={null}
        tripCurrency={trip.baseCurrency}
        onClose={() => setImportOpen(false)}
        onUse={(pending) => {
          setImportOpen(false);
          void saveImport(tripId, pending, trip.baseCurrency, me.id)
            .then(({ failed }) =>
              toast.show(t(failed ? 'trip.import.failed' : 'trip.import.added'), { tone: failed ? 'danger' : 'success' }),
            )
            .catch((error: unknown) => toast.show(errorMessage(error), { tone: 'danger' }));
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: { flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center' },
});
