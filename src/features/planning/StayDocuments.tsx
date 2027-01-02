import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import type { TripContext } from '@/data/hooks';
import { canManage } from '@/domain/permissions';
import type { PlanEvent, Ticket } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { BarcodeCard } from '@/features/tickets/BarcodeCard';
import { TicketFile } from '@/features/tickets/TicketFile';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { deleteTicket, setTicketShare } from '@/services/tickets';
import { Button, Card, confirm, Icon, Text, useTheme, useToast, VisibilityControl } from '@/ui';

import { ReferenceRow } from './ReferenceRow';

export interface StayDocumentsProps {
  ctx: TripContext;
  event: PlanEvent;
  /** Ceux que je peux voir (`useEventTickets`). */
  tickets: readonly Ticket[];
  /** C'est mon logement : je peux y joindre la confirmation. */
  mine: boolean;
}

/**
 * La confirmation d'un logement, sur la fiche du logement : une réservation, une seule page (le code de la porte ne s'écrit qu'à un
 * endroit). Elle garde son propre partage : donner l'adresse au gang ne donne ni le prix ni les noms écrits sur le document.
 */
export function StayDocuments({ ctx, event, tickets, mine }: StayDocumentsProps) {
  const { tripId, me, members, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  // Saisie à la main, sans fichier ni code : la fiche du logement dit déjà tout.
  const shown = tickets.filter((ticket) => ticket.file || ticket.barcode || ownReference(ticket, event) || ownWords(ticket, event));

  const remove = async (ticket: Ticket) => {
    const confirmed = await confirm({
      title: t('planning.document.removeTitle'),
      message: t('planning.document.removeMessage'),
      confirmLabel: t('planning.document.remove'),
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await deleteTicket(ticket.id, me.id, { keepPlanEvent: true });
      haptics.success();
      toast.show(t('planning.document.removed'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('tickets.form.forbidden') }), { tone: 'danger' });
    }
  };

  if (!shown.length) {
    return mine && !event.ticketId ? (
      <Button
        title={t('planning.document.add')}
        icon="document-attach-outline"
        variant="tonal"
        fullWidth
        onPress={() => router.push(`/trip/${tripId}/tickets/new?for=program&event=${event.id}`)}
        testID="stay-document-add"
      />
    ) : null;
  }
  return shown.map((ticket) => {
    const own = canManage(ticket, me.id);
    const ownerName = usersById[ticket.ownerId]?.name ?? '?';
    const words = ownWords(ticket, event);
    const reference = ownReference(ticket, event);
    return (
      <Card key={ticket.id} elevated={false} padding="md" style={{ gap: spacing.md }} testID="stay-document">
        <View style={[styles.head, { gap: spacing.sm }]}>
          <Icon name="document-text-outline" size={20} tone="secondary" />
          <Text variant="headline" accessibilityRole="header" style={styles.flex}>
            {t('planning.document.title')}
          </Text>
          <VisibilityControl
            value={{ visibility: ticket.visibility, sharedWith: ticket.sharedWith }}
            onChange={own ? async (next) => void (await setTicketShare(ticket.id, next, me.id)) : undefined}
            members={members}
            ownerId={ticket.ownerId}
            currentUserId={me.id}
            ownerName={ownerName}
            testID={`stay-document-visibility-${ticket.visibility}`}
          />
        </View>
        {reference ? <ReferenceRow label={t('tickets.detail.reference')} value={reference} testID="stay-document-reference" /> : null}
        {words ? (
          <Text variant="subhead" selectable testID="stay-document-words">
            {words}
          </Text>
        ) : null}
        {ticket.barcode ? <BarcodeCard barcode={ticket.barcode} hasFile={!!ticket.file} /> : null}
        <TicketFile ticket={ticket} ownerName={own ? undefined : ownerName} openLabel={t('planning.document.open')} />
        {own ? (
          <Button title={t('planning.document.remove')} variant="ghost" size="sm" onPress={() => void remove(ticket)} style={styles.start} testID="stay-document-remove" />
        ) : null}
      </Card>
    );
  });
}

/** Numéro que le document est seul à porter : sur sa ligne à lui, masqué si c'est un numéro de dossier. */
function ownReference(ticket: Ticket, event: PlanEvent): string {
  return ticket.reference !== event.reference ? ticket.reference.trim() : '';
}

/** Ce que le document est seul à dire (avant, deux fiches pouvaient porter chacune leur note : le code de la porte dans l'une). */
function ownWords(ticket: Ticket, event: PlanEvent): string {
  const notes = event.notes.includes(ticket.notes.trim()) ? '' : ticket.notes.trim();
  return [ticket.passengerName, ticket.seat, notes].filter((line) => line.trim()).join('\n');
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  start: { alignSelf: 'flex-start' },
});
