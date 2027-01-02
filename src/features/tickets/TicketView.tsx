import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { db, useRow, useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { deviceTimeZone, formatDayShort } from '@/domain/dates';
import { eventDay } from '@/domain/eventTime';
import { sourceOfEvent, sourceOfTicket } from '@/domain/myTransports';
import { canManage, canView, GROUP } from '@/domain/permissions';
import { eventsLeavingWith, eventsOfTicket, livesByItself } from '@/domain/ticketLinks';
import { isTransportTicket } from '@/domain/tickets';
import type { Ticket } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { undoable } from '@/features/common/undoToast';
import { shareItemToChat } from '@/features/common/shareToChat';
import { OwnJourneyCard } from '@/features/journey/OwnJourneyCard';
import { DetailRow } from '@/features/planning/DetailRow';
import { goBackOr, planEventPath, ticketsPath } from '@/features/planning/planDisplay';
import { dayWithTime } from '@/features/planning/planModel';
import { ReferenceRow } from '@/features/planning/ReferenceRow';
import { t, tn } from '@/i18n';
import { useNeedsAccess } from '@/services/companions';
import { haptics } from '@/services/haptics';
import { withUndo } from '@/services/undo';
import { addTicketToPlanning, deleteTicket, setTicketShare } from '@/services/tickets';
import {
  Button,
  Card,
  confirm,
  Divider,
  IconButton,
  IconTile,
  Screen,
  ScreenHeader,
  Text,
  useTheme,
  useToast,
  VisibilityControl,
} from '@/ui';

import { AssistanceCard } from './AssistanceCard';
import { BarcodeCard } from './BarcodeCard';
import { FILE_KIND_ICONS, fileKindLabel, TICKET_TYPE_ICONS, ticketTypeLabel } from './ticketDisplay';
import { TicketFile } from './TicketFile';
import { fileKindOf, isQrFormat } from './ticketModel';
import { WalletSection } from './WalletSection';

export interface TicketViewProps {
  ctx: TripContext;
  ticket: Ticket;
  /** Passe la fiche en mode modification (propriétaire seulement). */
  onEdit: () => void;
}

/**
 * Fiche d'un billet en lecture : le code à présenter en grand, les
 * informations, le fichier d'origine, le lien avec le planning et l'état
 * privé / partagé (modifiable par le propriétaire seulement).
 */
export function TicketView({ ctx, ticket, onEdit }: TicketViewProps) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const deviceTz = useMemo(() => deviceTimeZone(), []);
  const linkedEvent = useRow('planEvents', ticket.planEventId);
  // L'aller et le retour tiennent souvent sur le même billet.
  const linkedEvents = useRows('planEvents', (event) => event.ticketId === ticket.id || event.id === ticket.planEventId, [ticket.id, ticket.planEventId]);
  const steps = eventsOfTicket(ticket, linkedEvents).filter((event) => canView(event, me.id, trip));
  const [working, setWorking] = useState(false);

  const needsAccess = useNeedsAccess(tripId, me.id);
  const mine = canManage(ticket, me.id);
  const ownerName = usersById[ticket.ownerId]?.name ?? '?';
  const kind = fileKindOf(ticket);
  const back = () => goBackOr(ticketsPath(tripId));

  const addToPlanning = async () => {
    if (working) return;
    setWorking(true);
    try {
      await addTicketToPlanning(ticket.id, me.id);
      haptics.success();
      toast.show(t('tickets.detail.addedToPlanning'), { tone: 'success', icon: 'calendar' });
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('tickets.form.forbidden') }), { tone: 'danger' });
    } finally {
      setWorking(false);
    }
  };

  const sendToChat = async () => {
    const result = await shareItemToChat({
      tripId,
      me,
      item: ticket,
      type: 'ticket',
      ownerName,
      makeGroup: () => setTicketShare(ticket.id, GROUP, me.id),
    });
    if (result === 'sent') {
      haptics.success();
      toast.show(t('chatShare.sent'), { tone: 'success', icon: 'chatbubbles' });
    } else if (result === 'failed') {
      toast.show(t('chatShare.failed'), { tone: 'danger' });
    }
  };

  const remove = async () => {
    const confirmed = await confirm({
      title: t('tickets.detail.deleteTitle', { title: ticket.title }),
      message: t('tickets.detail.deleteMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    // Des étapes du programme viennent de ce billet : on demande si elles doivent partir avec lui.
    let keepPlanEvent = false;
    const leaving = eventsLeavingWith(ticket, linkedEvents, db.list('tickets', (other) => other.tripId === tripId));
    if (leaving.length > 0) {
      const removeEvent = await confirm({
        title: t('tickets.detail.deleteEventTitle'),
        message: tn('tickets.detail.deleteEventMessage', leaving.length),
        confirmLabel: t('tickets.detail.deleteEventConfirm'),
        cancelLabel: t('tickets.detail.deleteEventKeep'),
        destructive: true,
      });
      keepPlanEvent = !removeEvent;
    }
    try {
      // On quitte d'abord la fiche : elle ne doit pas afficher « indisponible » pendant la suppression.
      back();
      const undo = await withUndo(ticket.tripId, () => deleteTicket(ticket.id, me.id, { keepPlanEvent }));
      haptics.success();
      toast.show(t('tickets.detail.deleted'), undoable(undo, { tone: 'success' }));
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('tickets.form.forbidden') }), { tone: 'danger' });
    }
  };

  const rows: { icon: Parameters<typeof DetailRow>[0]['icon']; label: string; value: string; testID?: string; code?: boolean }[] = [];
  if (ticket.startsAt) {
    rows.push({
      icon: 'time-outline',
      label: t('tickets.detail.when'),
      value: dayWithTime(ticket.startsAt, ticket.timezone ?? trip.timezone, deviceTz),
      testID: 'ticket-when',
    });
  }
  if (ticket.location) rows.push({ icon: 'location-outline', label: t('tickets.detail.location'), value: ticket.location });
  if (ticket.reference) rows.push({ icon: 'pricetag-outline', label: t('tickets.detail.reference'), value: ticket.reference, testID: 'ticket-reference', code: true });
  if (ticket.seat) rows.push({ icon: 'grid-outline', label: t('tickets.detail.seat'), value: ticket.seat });
  if (ticket.passengerName) {
    rows.push({ icon: 'person-outline', label: t('tickets.detail.passenger'), value: ticket.passengerName });
  }
  if (ticket.notes) rows.push({ icon: 'document-text-outline', label: t('tickets.detail.notes'), value: ticket.notes });
  if (kind) {
    rows.push({
      icon: FILE_KIND_ICONS[kind],
      label: t('tickets.detail.file'),
      value: ticket.fileName ? `${fileKindLabel(kind)} · ${ticket.fileName}` : fileKindLabel(kind),
    });
  }

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          look="tickets"
          title={ticketTypeLabel(ticket.type)}
          back={back}
          right={
            mine ? (
              <IconButton
                icon="create-outline"
                onPress={onEdit}
                accessibilityLabel={t('tickets.detail.edit')}
                testID="ticket-edit"
              />
            ) : undefined
          }
        />
      }
      testID="ticket-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        {/* --- Titre et partage ------------------------------------------- */}
        <View style={[styles.hero, { gap: spacing.md }]}>
          <IconTile icon={TICKET_TYPE_ICONS[ticket.type]} size={56} />
          <View style={[styles.flex, { gap: spacing.sm }]}>
            <Text variant="title" accessibilityRole="header" testID="ticket-title">
              {ticket.title}
            </Text>
            <View style={[styles.shareRow, { gap: spacing.sm }]}>
              <VisibilityControl
                value={{ visibility: ticket.visibility, sharedWith: ticket.sharedWith }}
                onChange={mine ? async (next) => void (await setTicketShare(ticket.id, next, me.id)) : undefined}
                members={members}
                ownerId={ticket.ownerId}
                currentUserId={me.id}
                ownerName={ownerName}
                long
                testID={`ticket-visibility-${ticket.visibility}`}
              />
              {mine ? null : (
                <Text variant="footnote" tone="secondary" testID="ticket-owner">
                  {t('tickets.detail.ownerLine', { name: ownerName })}
                </Text>
              )}
            </View>
            {/* Une étape du programme suit ce billet : on prévient que les deux se partagent ensemble. */}
            {mine && steps.some((event) => event.ticketId === ticket.id && event.ownerId === me.id && !livesByItself(event)) ? (
              <Text variant="footnote" tone="secondary" testID="ticket-share-note">
                {t('tickets.detail.shareNote')}
              </Text>
            ) : null}
          </View>
        </View>

        {/* --- Code à présenter ------------------------------------------- */}
        {ticket.barcode ? <BarcodeCard barcode={ticket.barcode} hasFile={!!kind} /> : null}

        {/* --- Informations ------------------------------------------------ */}
        {rows.length > 0 ? (
          <Card elevated={false} padding="md">
            {rows.map((row, index) => (
              <View key={row.label}>
                {index > 0 ? <Divider /> : null}
                {row.code ? (
                  <ReferenceRow label={row.label} value={row.value} testID={row.testID} />
                ) : (
                  <DetailRow icon={row.icon} label={row.label} value={row.value} testID={row.testID} />
                )}
              </View>
            ))}
          </Card>
        ) : null}

        {needsAccess ? <AssistanceCard ticket={ticket} actorId={me.id} timezone={ticket.timezone ?? trip.timezone} /> : null}

        {/* --- Mon trajet : le montrer au gang, si je veux ------------------- */}
        {mine && isTransportTicket(ticket) ? (
          <OwnJourneyCard
            trip={trip}
            me={me}
            source={linkedEvent ? sourceOfEvent(linkedEvent, ticket, me.id) : sourceOfTicket(ticket, trip)}
            eventId={linkedEvent?.id}
            ticketId={ticket.id}
          />
        ) : null}

        <TicketFile ticket={ticket} ownerName={mine ? undefined : ownerName} />

        <WalletSection isPkpass={kind === 'pkpass'} codeShown={!!ticket.barcode && isQrFormat(ticket.barcode.format)} />

        {/* --- Planning et actions ------------------------------------------ */}
        <View style={{ gap: spacing.sm }}>
          {steps.map((event) => (
            <Button
              key={event.id}
              title={steps.length > 1 ? t('tickets.detail.seeDayInPlanning', { day: formatDayShort(eventDay(event)) }) : t('tickets.detail.seeInPlanning')}
              icon="calendar-outline"
              variant="tonal"
              onPress={() => router.push(planEventPath(tripId, event.id))}
              fullWidth
              testID="ticket-see-planning"
            />
          ))}
          {mine && ticket.startsAt && !linkedEvent ? (
            <Button
              title={t('tickets.detail.addToPlanning')}
              icon="calendar-outline"
              variant="tonal"
              onPress={addToPlanning}
              loading={working}
              fullWidth
              testID="ticket-add-planning"
            />
          ) : null}
          <Button
            title={t('tickets.detail.sendToChat')}
            icon="chatbubbles-outline"
            variant="secondary"
            onPress={sendToChat}
            fullWidth
            testID="ticket-chat"
          />
          {mine ? (
            <>
              <Button
                title={t('tickets.detail.edit')}
                icon="create-outline"
                variant="secondary"
                onPress={onEdit}
                fullWidth
                testID="ticket-edit-button"
              />
              <Button
                title={t('tickets.detail.delete')}
                icon="trash-outline"
                variant="danger"
                onPress={remove}
                fullWidth
                testID="ticket-delete"
              />
            </>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'flex-start' },
  flex: { flex: 1 },
  shareRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
});
