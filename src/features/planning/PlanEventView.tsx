import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRow } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { deviceTimeZone, formatDateTime, tzOffsetMinutes } from '@/domain/dates';
import { endTimeKnown, startTimeKnown } from '@/domain/eventTime';
import { readExcursion } from '@/domain/excursion';
import { sourceOfEvent } from '@/domain/myTransports';
import { canManage, GROUP } from '@/domain/permissions';
import { reminderFireDate } from '@/domain/reminders';
import { canAnswer } from '@/domain/stepVoices';
import { attendanceOf, hiddenAttendees, isAttending } from '@/domain/subgroups';
import type { ISODateTime, PlanEvent, TimeZone } from '@/domain/types';
import { AirportAccessCard } from '@/features/airport';
import { ArrivalCard } from '@/features/arrival';
import { errorMessage } from '@/features/common/errorMessage';
import { undoable } from '@/features/common/undoToast';
import { shareItemToChat } from '@/features/common/shareToChat';
import { NextMealCard } from '@/features/discover/NextMealCard';
import { PlacePreview } from '@/features/itinerary/PlacePreview';
import { PlaceStepButton } from '@/features/itinerary/PlaceStepButton';
import { OwnJourneyCard } from '@/features/journey/OwnJourneyCard';
import { t, tn } from '@/i18n';
import { NO_REMINDERS_HERE } from '@/services/calendar';
import { haptics } from '@/services/haptics';
import { withUndo } from '@/services/undo';
import { deletePlanEvent, setPlanEventShare } from '@/services/planning';
import { answerPlanEvent, carriesVoices } from '@/services/stepVoices';
import { deleteTicket } from '@/services/tickets';
import {
  Button,
  Card,
  confirm,
  Divider,
  Icon,
  IconButton,
  IconTile,
  InfoButton,
  Screen,
  ScreenHeader,
  SegmentedControl,
  Text,
  useTheme,
  useToast,
  VisibilityControl,
} from '@/ui';

import { AddToCalendar } from './AddToCalendar';
import { AttendeesLine } from './AttendeesLine';
import { DetailRow } from './DetailRow';
import { EventPlaceLinks } from './EventPlaceLinks';
import { EventTickets } from './EventTickets';
import { coversTrip, isHomeStay, planEventIcon, planEventLabel } from './excursionDisplay';
import { ExcursionSummary } from './ExcursionSummary';
import { goBackOr, planningPath } from './planDisplay';
import { dayWithTime, isPastEvent, isTransport, reminderLine } from './planModel';
import { ReferenceRow } from './ReferenceRow';
import { StayDocuments } from './StayDocuments';
import { StepTimeChange } from './StepTimeChange';
import { joinNames, peopleNames, useSubgroups } from './subgroupDisplay';
import { useEventTickets } from './useEventTickets';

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
  const { spacing } = useTheme();
  const toast = useToast();
  const deviceTz = useMemo(() => deviceTimeZone(), []);
  const [openedAt] = useState(() => new Date());
  const over = isPastEvent(event, openedAt);
  const linkedTicket = useRow('tickets', event.ticketId);

  const mine = canManage(event, me.id);
  const ownerName = usersById[event.ownerId]?.name ?? '?';
  const { tickets, hidden: ticketHidden } = useEventTickets(ctx, event);
  const stay = event.type === 'lodging';
  const transport = isTransport(event.type);
  const excursion = readExcursion(event);
  // Chez soi ou chez des proches (créé sans rappel ni billet) : ni heures ni rappels à l'écran ; ses jours, seulement
  // s'il ne vaut pas pour tout le voyage.
  const homeStay = isHomeStay(event);
  const datesHidden = homeStay && coversTrip(event, trip);
  // Réservation dont on ne sait que le jour : jamais « 00:00 ».
  const timed = startTimeKnown(event) && !homeStay;
  const back = () => goBackOr(planningPath(tripId));
  const subgroups = useSubgroups(tripId);
  const going = isAttending(event, me.id, trip, subgroups);
  // Personnes inscrites qui ne voient pas (plus) l'événement : seul l'auteur l'apprend.
  const hidden = mine ? hiddenAttendees(attendanceOf(event), event, trip, subgroups) : [];

  const answer = (next: 'yes' | 'no') => {
    answerPlanEvent(event.id, next === 'yes', me.id).catch((error: unknown) => toast.show(errorMessage(error), { tone: 'danger' }));
  };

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
      message: t(event.ticketId ? (stay ? 'planning.detail.deleteMessageStay' : 'planning.detail.deleteMessageTicket') : 'planning.detail.deleteMessage'),
      confirmLabel: t('common.delete'),
      destructive: true,
    });
    if (!confirmed) return;
    try {
      // On quitte d'abord la fiche : elle ne doit pas afficher « indisponible » pendant la suppression.
      back();
      const undo = await withUndo(event.tripId, async () => {
        await deletePlanEvent(event.id, me.id);
        // Un logement et sa confirmation n'ont qu'une fiche : ils partent ensemble.
        if (stay) for (const ticket of tickets) if (canManage(ticket, me.id)) await deleteTicket(ticket.id, me.id);
      });
      haptics.success();
      toast.show(t('planning.detail.deleted'), undoable(undo, { tone: 'success' }));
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
          look="program"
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
          <IconTile icon={planEventIcon(event)} size={56} />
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
          {datesHidden ? null : (
            <DetailRow
              icon="time-outline"
              label={t('planning.detail.start')}
              value={dayWithTime(event.startsAt, event.startTimezone, deviceTz, timed)}
              hint={timed ? phoneHint(event.startsAt, event.startTimezone) : homeStay ? undefined : t('planning.timeMissing')}
              testID="plan-event-start"
            />
          )}
          {event.endsAt && !datesHidden ? (
            <>
              <Divider />
              <DetailRow
                icon="flag-outline"
                label={t('planning.detail.end')}
                value={dayWithTime(event.endsAt, endTz, deviceTz, endTimeKnown(event) && !homeStay)}
                hint={endTimeKnown(event) && !homeStay ? phoneHint(event.endsAt, endTz) : undefined}
                testID="plan-event-end"
              />
            </>
          ) : null}
          {event.location ? (
            <>
              {datesHidden ? null : <Divider />}
              <DetailRow
                icon="location-outline"
                label={transport ? t('planning.detail.from') : t('planning.detail.location')}
                value={event.location}>
                {stay && mine && typeof event.latitude !== 'number' ? <PlaceStepButton event={event} actorId={me.id} testID="stay-place" /> : null}
              </DetailRow>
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
              <ReferenceRow label={t('planning.detail.reference')} value={event.reference} />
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
        <StepTimeChange key={event.id} ctx={ctx} event={event} />

        {/* --- Logement : sa confirmation, ici même --------------------------- */}
        {stay && !homeStay ? <StayDocuments ctx={ctx} event={event} tickets={tickets} mine={mine} /> : null}

        {/* --- Qui y va ? ------------------------------------------------------- */}
        {trip.memberIds.length > 1 ? (
          <View style={{ gap: spacing.sm }} testID="plan-event-attendees">
            <Text variant="headline">{t('planning.attendees.section')}</Text>
            <Card elevated={false} padding="md">
              <View style={{ gap: spacing.sm }}>
                <AttendeesLine event={event} trip={trip} subgroups={subgroups} usersById={usersById} meId={me.id} />
                {canAnswer(event, me.id, trip) && carriesVoices(tripId) ? (
                  <SegmentedControl
                    options={[
                      { value: 'yes', label: t('planning.attendees.going') },
                      { value: 'no', label: t('planning.attendees.notGoing') },
                    ]}
                    value={going ? 'yes' : 'no'}
                    onChange={answer}
                    accessibilityLabel={t('planning.attendees.section')}
                    testID="plan-event-answer"
                  />
                ) : (
                  <View style={[styles.shareRow, { gap: spacing.xs }]}>
                    <Icon name={going ? 'checkmark-circle' : 'remove-circle-outline'} size={18} tone={going ? 'success' : 'secondary'} />
                    <Text variant="footnote" tone="secondary" testID={going ? 'plan-event-going' : 'plan-event-not-going'}>
                      {going ? t('planning.attendees.youGo') : t('planning.attendees.youDontGo')}
                    </Text>
                  </View>
                )}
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
        {/* Un logement sans point : on n'en réclame pas (l'adresse suffit, 24/12) ; « Placer sur la carte » est proposé sous l'adresse. */}
        {stay && typeof event.latitude !== 'number' ? null : <PlacePreview ctx={ctx} event={event} mine={mine} ownerName={ownerName} />}

        {/* --- Où manger ensuite ? (activité placée sur la carte) ---------------- */}
        <NextMealCard key={me.id} ctx={ctx} event={event} />

        {/* --- Rappels ---------------------------------------------------- */}
        {homeStay ? null : (
        <View style={{ gap: spacing.sm }}>
          <View style={styles.titleRow}>
            <Text variant="headline">{t('planning.reminders.section')}</Text>
            {NO_REMINDERS_HERE ? (
              <InfoButton
                title={t('planning.calendar.add')}
                lines={[t('planning.calendar.why'), t('planning.calendar.what'), t('planning.calendar.changes')]}
                testID="plan-event-calendar-info"
              />
            ) : null}
          </View>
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
          {!NO_REMINDERS_HERE ? (
            <Text variant="footnote" tone="secondary">
              {event.visibility === 'private' ? t('planning.reminders.hint') : t('planning.detail.sharedHint')}
            </Text>
          ) : over ? null : (
            <AddToCalendar event={event} />
          )}
        </View>
        )}

        {/* --- Actions ---------------------------------------------------- */}
        <View style={{ gap: spacing.sm }}>
          {excursion || stay || transport ? null : <EventPlaceLinks event={event} city={trip.destination.split(',')[0] ?? ''} />}
          {excursion || stay ? null : <EventTickets tripId={tripId} tickets={tickets} hidden={ticketHidden} />}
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
  flex: { flex: 1 },
  shareRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
