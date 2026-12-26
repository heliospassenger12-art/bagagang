import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { deviceTimeZone, formatDateTime, tzOffsetMinutes } from '@/domain/dates';
import { readExcursion } from '@/domain/excursion';
import { sourceOfEvent } from '@/domain/myTransports';
import { canManage, canView, GROUP } from '@/domain/permissions';
import { reminderFireDate } from '@/domain/reminders';
import { attendanceOf, hiddenAttendees, isAttending } from '@/domain/subgroups';
import type { ISODateTime, PlanEvent, TimeZone } from '@/domain/types';
import { AirportAccessCard } from '@/features/airport';
import { ArrivalCard } from '@/features/arrival';
import { errorMessage } from '@/features/common/errorMessage';
import { shareItemToChat } from '@/features/common/shareToChat';
import { NextMealCard } from '@/features/discover/NextMealCard';
import { PlacePreview } from '@/features/itinerary/PlacePreview';
import { OwnJourneyCard } from '@/features/journey/OwnJourneyCard';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { deletePlanEvent, setPlanEventShare } from '@/services/planning';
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

import { AttendeesLine } from './AttendeesLine';
import { DetailRow } from './DetailRow';
import { isRoadTrip } from '@/domain/roadTrip';
import { isHomeStay, planEventIcon, planEventLabel } from './excursionDisplay';
import { ExcursionSummary } from './ExcursionSummary';
import { goBackOr, planningPath, ticketPath } from './planDisplay';
import { dateTimeWithZone, isTransport, reminderLine } from './planModel';
import { joinNames, peopleNames, useSubgroups } from './subgroupDisplay';

export interface PlanEventViewProps {
  ctx: TripContext;
  event: PlanEvent;
  /** Passe la fiche en mode modification (propriétaire seulement). */
  onEdit: () => void;
}

/**
 * Fiche d'un événement en lecture : horaires à l'heure du lieu, trajet,
 * rappels, état privé / partagé (modifiable par le propriétaire seulement).
 */
export function PlanEventView({ ctx, event, onEdit }: PlanEventViewProps) {
  const { tripId, trip, me, members, usersById } = ctx;
  const { colors, radius, spacing } = useTheme();
  const toast = useToast();
  const deviceTz = useMemo(() => deviceTimeZone(), []);
  const linkedTicket = useRow('tickets', event.ticketId);

  const mine = canManage(event, me.id);
  const ownerName = usersById[event.ownerId]?.name ?? '?';
  const ticketVisible = !!linkedTicket && canView(linkedTicket, me.id, trip);
  const transport = isTransport(event.type);
  const excursion = readExcursion(event);
  // Chez soi ou chez des proches (créé sans rappel ni billet) : ni dates ni rappels à l'écran, seulement l'adresse.
  const homeStay = isHomeStay(event, isRoadTrip(trip.destination));
  const back = () => goBackOr(planningPath(tripId));
  const subgroups = useSubgroups(tripId);
  const going = isAttending(event, me.id, trip, subgroups);
  // Personnes inscrites qui ne voient pas (plus) l'événement : seul l'auteur l'apprend.
  const hidden = mine ? hiddenAttendees(attendanceOf(event), event, trip, subgroups) : [];

  /** Quand l'heure du lieu n'est pas celle du téléphone, on donne aussi l'équivalent « ici ». */
  const phoneHint = (iso: ISODateTime, tz: TimeZone): string | undefined =>
    tzOffsetMinutes(iso, tz) === tzOffsetMinutes(iso, deviceTz)
      ? undefined
      : t('planning.detail.phoneTime', { when: formatDateTime(iso, deviceTz) });

  const sendToChat = async () => {
    const result = await shareItemToChat({
      tripId,
      me,
      item: event,
      type: 'planEvent',
      ownerName,
      makeGroup: () => setPlanEventShare(event.id, GROUP, me.id),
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
      title: t('planning.detail.deleteTitle', { title: event.title }),
      message: event.ticketId ? t('planning.detail.deleteMessageTicket') : t('planning.detail.deleteMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    try {
      // On quitte d'abord la fiche : elle ne doit pas afficher « indisponible » pendant la suppression.
      back();
      await deletePlanEvent(event.id, me.id);
      haptics.success();
      toast.show(t('planning.detail.deleted'), { tone: 'success' });
    } catch (error) {
      toast.show(errorMessage(error, { forbidden: t('planning.form.forbidden') }), { tone: 'danger' });
    }
  };

  const endTz = event.endTimezone ?? event.startTimezone;

  return (
    <Screen
      scroll
      header={
        <ScreenHeader
          title={planEventLabel(event)}
          back={back}
          right={
            mine ? (
              <IconButton
                icon="create-outline"
                onPress={onEdit}
                accessibilityLabel={t('planning.detail.edit')}
                testID="plan-event-edit"
              />
            ) : undefined
          }
        />
      }
      testID="plan-event-screen">
      <View style={{ gap: spacing.lg, paddingTop: spacing.sm }}>
        {/* --- Titre et partage ------------------------------------------- */}
        <View style={[styles.hero, { gap: spacing.md }]}>
          <View style={[styles.bubble, { backgroundColor: colors.primarySoft, borderRadius: radius.lg }]}>
            <Icon name={planEventIcon(event)} size={28} tone="primary" />
          </View>
          <View style={[styles.flex, { gap: spacing.sm }]}>
            <Text variant="title" accessibilityRole="header" testID="plan-event-title">
              {event.title}
            </Text>
            <View style={[styles.shareRow, { gap: spacing.sm }]}>
              <VisibilityControl
                value={{ visibility: event.visibility, sharedWith: event.sharedWith }}
                onChange={mine ? async (next) => void (await setPlanEventShare(event.id, next, me.id)) : undefined}
                members={members}
                ownerId={event.ownerId}
                currentUserId={me.id}
                ownerName={ownerName}
                long
                testID={`plan-event-visibility-${event.visibility}`}
              />
              {mine ? null : (
                <Text variant="footnote" tone="secondary" testID="plan-event-owner">
                  {t('planning.detail.ownerLine', { name: ownerName })}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* --- Excursion : rendez-vous, retour, billet, à emporter ---------- */}
        {excursion ? <ExcursionSummary ctx={ctx} event={event} details={excursion} mine={mine} /> : (
        /* --- Horaires et lieux ------------------------------------------ */
        <Card elevated={false} padding="md">
          {homeStay ? null : (
            <DetailRow
              icon="time-outline"
              label={t('planning.detail.start')}
              value={dateTimeWithZone(event.startsAt, event.startTimezone, deviceTz)}
              hint={phoneHint(event.startsAt, event.startTimezone)}
              testID="plan-event-start"
            />
          )}
          {event.endsAt && !homeStay ? (
            <>
              <Divider />
              <DetailRow
                icon="flag-outline"
                label={t('planning.detail.end')}
                value={dateTimeWithZone(event.endsAt, endTz, deviceTz)}
                hint={phoneHint(event.endsAt, endTz)}
                testID="plan-event-end"
              />
            </>
          ) : null}
          {event.location ? (
            <>
              {homeStay ? null : <Divider />}
              <DetailRow
                icon="location-outline"
                label={transport ? t('planning.detail.from') : t('planning.detail.location')}
                value={event.location}
              />
            </>
          ) : null}
          {event.endLocation ? (
            <>
              <Divider />
              <DetailRow icon="navigate-outline" label={t('planning.detail.to')} value={event.endLocation} />
            </>
          ) : null}
          {event.reference ? (
            <>
              <Divider />
              <DetailRow icon="pricetag-outline" label={t('planning.detail.reference')} value={event.reference} />
            </>
          ) : null}
          {event.notes ? (
            <>
              <Divider />
              <DetailRow icon="document-text-outline" label={t('planning.detail.notes')} value={event.notes} />
            </>
          ) : null}
        </Card>
        )}

        {/* --- Qui y va ? ------------------------------------------------------- */}
        {trip.memberIds.length > 1 ? (
          <View style={{ gap: spacing.sm }} testID="plan-event-attendees">
            <Text variant="headline">{t('planning.attendees.section')}</Text>
            <Card elevated={false} padding="md">
              <View style={{ gap: spacing.sm }}>
                <AttendeesLine event={event} trip={trip} subgroups={subgroups} usersById={usersById} meId={me.id} />
                <View style={[styles.shareRow, { gap: spacing.xs }]}>
                  <Icon name={going ? 'checkmark-circle' : 'remove-circle-outline'} size={18} tone={going ? 'success' : 'secondary'} />
                  <Text variant="footnote" tone="secondary" testID={going ? 'plan-event-going' : 'plan-event-not-going'}>
                    {going ? t('planning.attendees.youGo') : t('planning.attendees.youDontGo')}
                  </Text>
                </View>
                {hidden.length > 0 ? (
                  <Text variant="footnote" tone="warning" testID="plan-event-attendees-hidden">
                    {tn('planning.attendees.hiddenNote', hidden.length, { names: joinNames(peopleNames(hidden, usersById, me.id)) })}
                  </Text>
                ) : null}
              </View>
            </Card>
          </View>
        ) : null}

        {/* --- Mon trajet : le montrer au gang, si je veux ------------------- */}
        {transport && going ? <OwnJourneyCard trip={trip} me={me} source={sourceOfEvent(event, linkedTicket, me.id)} eventId={event.id} ticketId={event.ticketId} /> : null}

        {/* --- Vol : comment aller à l'aéroport ---------------------------- */}
        <AirportAccessCard tripId={tripId} event={event} meId={me.id} />

        {/* --- Arrivée : on se débrouille, ou « Aide-moi » ------------------ */}
        <ArrivalCard key={me.id} tripId={tripId} event={event} />

        {/* --- Point GPS : aperçu, coordonnées, « Y aller » ---------------- */}
        {/* Un logement sans point : on ne réclame pas de point GPS (l'adresse suffit, 24/12). */}
        {event.type === 'lodging' && typeof event.latitude !== 'number' ? null : <PlacePreview ctx={ctx} event={event} mine={mine} ownerName={ownerName} />}

        {/* --- Où manger ensuite ? (activité placée sur la carte) ---------------- */}
        <NextMealCard key={me.id} ctx={ctx} event={event} />

        {/* --- Rappels ---------------------------------------------------- */}
        {homeStay ? null : (
        <View style={{ gap: spacing.sm }}>
          <Text variant="headline">{t('planning.reminders.section')}</Text>
          <Card elevated={false} padding="md">
            {event.reminders.length === 0 ? (
              <Text variant="subhead" tone="secondary">
                {t('planning.reminders.empty')}
              </Text>
            ) : (
              event.reminders.map((reminder, index) => (
                <View key={reminder.id}>
                  {index > 0 ? <Divider /> : null}
                  <DetailRow
                    icon="notifications-outline"
                    label={t('planning.reminders.fireAt', {
                      when: formatDateTime(
                        reminderFireDate(event.startsAt, reminder.offsetMinutes).toISOString(),
                        event.startTimezone,
                      ),
                    })}
                    value={reminderLine(reminder)}
                    testID={`plan-event-reminder-${reminder.offsetMinutes}`}
                  />
                </View>
              ))
            )}
          </Card>
          <Text variant="footnote" tone="secondary">
            {event.visibility === 'private' ? t('planning.reminders.hint') : t('planning.detail.sharedHint')}
          </Text>
        </View>
        )}

        {/* --- Actions ---------------------------------------------------- */}
        <View style={{ gap: spacing.sm }}>
          {event.ticketId && ticketVisible && !excursion ? (
            <Button
              title={t('planning.detail.seeTicket')}
              icon="ticket-outline"
              variant="tonal"
              onPress={() => router.push(ticketPath(tripId, event.ticketId ?? ''))}
              fullWidth
              testID="plan-event-ticket"
            />
          ) : null}
          {event.ticketId && !ticketVisible && linkedTicket && !excursion ? (
            <Text variant="footnote" tone="secondary">
              {t('planning.detail.ticketHidden')}
            </Text>
          ) : null}
          {excursion ? (
            <Button
              title={t('planning.excursion.detail.price')}
              icon="wallet-outline"
              variant="secondary"
              onPress={() => router.push(`/trip/${tripId}/expense/new?event=${event.id}`)}
              fullWidth
              testID="excursion-price"
            />
          ) : null}
          <Button
            title={t('planning.detail.sendToChat')}
            icon="chatbubbles-outline"
            variant="secondary"
            onPress={sendToChat}
            fullWidth
            testID="plan-event-chat"
          />
          {mine ? (
            <>
              <Button
                title={t('planning.detail.edit')}
                icon="create-outline"
                variant="secondary"
                onPress={onEdit}
                fullWidth
                testID="plan-event-edit-button"
              />
              <Button
                title={t('planning.detail.delete')}
                icon="trash-outline"
                variant="danger"
                onPress={remove}
                fullWidth
                testID="plan-event-delete"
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
});
