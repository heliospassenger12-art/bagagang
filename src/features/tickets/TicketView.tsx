import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { deviceTimeZone } from '@/domain/dates';
import { isExcursion } from '@/domain/excursion';
import { sourceOfEvent, sourceOfTicket } from '@/domain/myTransports';
import { canManage, canView, GROUP } from '@/domain/permissions';
import { isTransportTicket } from '@/domain/tickets';
import type { Ticket } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { shareItemToChat } from '@/features/common/shareToChat';
import { OwnJourneyCard } from '@/features/journey/OwnJourneyCard';
import { DetailRow } from '@/features/planning/DetailRow';
import { goBackOr, planEventPath, ticketsPath } from '@/features/planning/planDisplay';
import { dateTimeWithZone } from '@/features/planning/planModel';
import { t } from '@/i18n';
import { useLocalFileUri } from '@/features/common/useLocalFileUri';
import { previewDocument, shareDocument } from '@/services/documents';
import { haptics } from '@/services/haptics';
import { addTicketToPlanning, deleteTicket, setTicketShare } from '@/services/tickets';
import {
  Button,
  Card,
  confirm,
  Divider,
  Icon,
  IconButton,
  Screen,
  ScreenHeader,
  Text,
  useTheme,
  useToast,
  VisibilityControl,
} from '@/ui';

import { BarcodeCard } from './BarcodeCard';
import { FILE_KIND_ICONS, fileKindLabel, TICKET_TYPE_ICONS, ticketTypeLabel } from './ticketDisplay';
import { fileKindOf } from './ticketModel';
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
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const deviceTz = useMemo(() => deviceTimeZone(), []);
  const linkedEvent = useRow('planEvents', ticket.planEventId);
  const [working, setWorking] = useState(false);

  const mine = canManage(ticket, me.id);
  const ownerName = usersById[ticket.ownerId]?.name ?? '?';
  const eventVisible = !!linkedEvent && canView(linkedEvent, me.id, trip);
  const kind = fileKindOf(ticket);
  const fileUri = useLocalFileUri(ticket.file);
  const imageUri = kind === 'image' ? fileUri : null;
  const back = () => goBackOr(ticketsPath(tripId));

  const openFile = async () => {
    if (!ticket.file) return;
    if (!fileUri) {
      toast.show(t('tickets.detail.fileComing'));
      return;
    }
    const opened = await previewDocument(ticket.file, ticket.title);
    if (!opened) {
      toast.show(Platform.OS === 'web' ? t('tickets.detail.fileOnPhoneOnly') : t('tickets.detail.openFailed'), {
        tone: Platform.OS === 'web' ? 'default' : 'danger',
      });
    }
  };

  const shareFile = async () => {
    if (!ticket.file) return;
    if (!fileUri) {
      toast.show(t('tickets.detail.fileComing'));
      return;
    }
    const shared = await shareDocument(ticket.file, ticket.fileName || ticket.title);
    if (!shared) {
      toast.show(Platform.OS === 'web' ? t('tickets.detail.fileOnPhoneOnly') : t('tickets.detail.shareFailed'), {
        tone: Platform.OS === 'web' ? 'default' : 'danger',
      });
    }
  };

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
    // Un événement du planning vient de ce billet : on demande s'il doit partir avec lui.
    let keepPlanEvent = false;
    if (linkedEvent && canManage(linkedEvent, me.id)) {
      const removeEvent = await confirm({
        title: t('tickets.detail.deleteEventTitle'),
        message: t('tickets.detail.deleteEventMessage'),
        confirmLabel: t('tickets.detail.deleteEventConfirm'),
        cancelLabel: t('tickets.detail.deleteEventKeep'),
        destructive: true,
      });
      keepPlanEvent = !removeEvent;
    }
    try {
      // On quitte d'abord la fiche : elle ne doit pas afficher « indisponible » pendant la suppression.
      back();
      await deleteTicket(ticket.id, me.id, { keepPlanEvent });
      haptics.success();
      toast.show(t('tickets.detail.deleted'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('tickets.form.forbidden') }), { tone: 'danger' });
    }
  };

  const rows: { icon: Parameters<typeof DetailRow>[0]['icon']; label: string; value: string; testID?: string }[] = [];
  if (ticket.startsAt) {
    rows.push({
      icon: 'time-outline',
      label: t('tickets.detail.when'),
      value: dateTimeWithZone(ticket.startsAt, ticket.timezone ?? trip.timezone, deviceTz),
      testID: 'ticket-when',
    });
  }
  if (ticket.location) rows.push({ icon: 'location-outline', label: t('tickets.detail.location'), value: ticket.location });
  if (ticket.reference) rows.push({ icon: 'pricetag-outline', label: t('tickets.detail.reference'), value: ticket.reference });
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
          <View style={[styles.bubble, { backgroundColor: colors.accentSoft, borderRadius: radius.lg }]}>
            <Icon name={TICKET_TYPE_ICONS[ticket.type]} size={28} tone="accent" />
          </View>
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
            {/* Le billet a un événement au planning : on prévient que les deux se partagent ensemble. */}
            {mine && ticket.planEventId && !(linkedEvent && isExcursion(linkedEvent)) ? (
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
                <DetailRow icon={row.icon} label={row.label} value={row.value} testID={row.testID} />
              </View>
            ))}
          </Card>
        ) : null}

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

        {/* --- Fichier d'origine ------------------------------------------- */}
        {imageUri ? (
          <View style={[styles.preview, { backgroundColor: colors.surfaceAlt, borderRadius: radius.lg }]}>
            <Image
              source={{ uri: imageUri }}
              contentFit="contain"
              accessibilityLabel={t('tickets.detail.previewLabel')}
              style={styles.previewImage}
              testID="ticket-image"
            />
          </View>
        ) : null}
        {kind ? (
          <View style={{ gap: spacing.sm }}>
            <Button
              title={t('tickets.detail.open')}
              icon="open-outline"
              onPress={openFile}
              fullWidth
              testID="ticket-open"
            />
            <Button
              title={t('tickets.detail.shareFile')}
              icon="share-outline"
              variant="secondary"
              onPress={shareFile}
              fullWidth
              testID="ticket-share-file"
            />
            {Platform.OS === 'web' ? (
              <Text variant="footnote" tone="secondary">
                {t('tickets.detail.fileOnPhoneOnly')}
              </Text>
            ) : null}
          </View>
        ) : null}

        <WalletSection isPkpass={kind === 'pkpass'} />

        {/* --- Planning et actions ------------------------------------------ */}
        <View style={{ gap: spacing.sm }}>
          {ticket.planEventId && eventVisible ? (
            <Button
              title={t('tickets.detail.seeInPlanning')}
              icon="calendar-outline"
              variant="tonal"
              onPress={() => router.push(planEventPath(tripId, ticket.planEventId ?? ''))}
              fullWidth
              testID="ticket-see-planning"
            />
          ) : null}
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
  bubble: { width: 56, height: 56, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  shareRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  preview: { height: 280, overflow: 'hidden' },
  previewImage: { width: '100%', height: '100%' },
});
