import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRow, useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { deviceTimeZone, formatDayLong, formatTime, zonedDayOf } from '@/domain/dates';
import { addressRouteUrls, excursionDeparture, meetingTimeKnown, type ExcursionDetails } from '@/domain/excursion';
import { canView } from '@/domain/permissions';
import { sameTimeAs } from '@/domain/subgroups';
import type { Checklist, PlanEvent } from '@/domain/types';
import { errorMessage } from '@/features/common/errorMessage';
import { GoThereSheet } from '@/features/itinerary/GoThereSheet';
import { goTargetsOf } from '@/features/itinerary/goTargets';
import { MapAppButtons } from '@/features/itinerary/MapAppButtons';
import { t, tn } from '@/i18n';
import { addToPackingList } from '@/services/checklists';
import { haptics } from '@/services/haptics';
import { ActionSheet, Button, Card, Divider, Icon, Sheet, Text, useTheme, useToast } from '@/ui';

import { DetailRow } from './DetailRow';
import { capitalize, ticketPath } from './planDisplay';
import { dateTimeWithZone, zoneSuffix } from './planModel';
import { useMyProgram } from './useMyProgram';

/**
 * L'essentiel d'une excursion, dans l'ordre où l'on en a besoin : le rendez-vous (heure, lieu, itinéraire), le retour,
 * le billet, puis ce qu'il faut emporter.
 */
export function ExcursionSummary({ ctx, event, details, mine }: { ctx: TripContext; event: PlanEvent; details: ExcursionDetails; mine: boolean }) {
  const { tripId, trip, me } = ctx;
  const { spacing } = useTheme();
  const deviceTz = useMemo(() => deviceTimeZone(), []);
  const [goOpen, setGoOpen] = useState(false);
  const [addressOpen, setAddressOpen] = useState(false);
  const ticket = useRow('tickets', event.ticketId);
  const myProgram = useMyProgram(ctx);
  const together = useMemo(() => sameTimeAs(event, myProgram), [event, myProgram]);

  const tz = event.startTimezone;
  const known = meetingTimeKnown(event);
  const place = event.location.trim();
  const targets = goTargetsOf(event);
  const routes = targets.length === 0 ? addressRouteUrls(place) : null;
  const departure = excursionDeparture(event, details.startTime);
  const ticketVisible = !!ticket && canView(ticket, me.id, trip);
  const endTz = event.endTimezone ?? tz;
  const sameDay = !!event.endsAt && zonedDayOf(event.endsAt, endTz) === zonedDayOf(event.startsAt, tz);

  return (
    <>
      {/* --- 1. Le rendez-vous -------------------------------------------------- */}
      <Card testID="excursion-meeting-card" style={{ gap: spacing.md }}>
        <View style={{ gap: spacing.xs }}>
          <View style={[styles.row, { gap: spacing.xs }]}>
            <Icon name="location" size={18} tone="accent" />
            <Text variant="subhead" weight="semibold" tone="accent">
              {t('planning.excursion.detail.meeting')}
            </Text>
          </View>
          <Text variant="subhead" tone="secondary">
            {capitalize(formatDayLong(zonedDayOf(event.startsAt, tz)))}
          </Text>
          <Text variant={known ? 'largeTitle' : 'title2'} testID="excursion-meeting-time">
            {known ? formatTime(event.startsAt, tz) : t('planning.excursion.detail.timeMissing')}
          </Text>
          {known && zoneSuffix(event.startsAt, tz, deviceTz) ? (
            <Text variant="footnote" tone="secondary">
              {zoneSuffix(event.startsAt, tz, deviceTz).replace(/^ · /, '')}
            </Text>
          ) : null}
          <Text variant="headline" style={{ marginTop: spacing.xs }} tone={place ? 'default' : 'secondary'} selectable={!!place} testID="excursion-meeting-place">
            {place || t('planning.excursion.detail.placeMissing')}
          </Text>
        </View>
        {targets.length > 0 || routes ? (
          <Button
            title={t('planning.excursion.detail.route')}
            icon="navigate-outline"
            onPress={() => (targets.length > 0 ? setGoOpen(true) : setAddressOpen(true))}
            accessibilityLabel={t('planning.excursion.detail.routeA11y', { place: place || event.title })}
            fullWidth
            testID="excursion-route"
          />
        ) : null}
      </Card>

      {together.length > 0 ? (
        <View style={[styles.row, { gap: spacing.sm }]} testID="excursion-together">
          <Icon name="git-compare-outline" size={18} tone="warning" />
          <Text variant="footnote" style={styles.flex}>
            {t('planning.excursion.form.overlap', { titles: together.map((other) => other.title).join(', ') })}
          </Text>
        </View>
      ) : null}

      {/* --- 2. Départ, retour, prestataire, référence, billet --------------------- */}
      <Card elevated={false} padding="md" testID="excursion-times">
        {departure ? (
          <>
            <DetailRow icon="play-outline" label={t('planning.excursion.detail.departure')} value={formatTime(departure, tz)} testID="excursion-departure-row" />
            <Divider />
          </>
        ) : null}
        <DetailRow
          icon="flag-outline"
          label={t('planning.excursion.detail.back')}
          value={event.endsAt ? (sameDay ? formatTime(event.endsAt, endTz) : dateTimeWithZone(event.endsAt, endTz, deviceTz)) : t(known ? 'planning.excursion.detail.backMissing' : 'planning.excursion.detail.backUnknown')}
          testID="excursion-back-row"
        />
        {details.provider ? (
          <>
            <Divider />
            <DetailRow icon="people-outline" label={t('planning.excursion.detail.provider')} value={details.provider} testID="excursion-provider-row" />
          </>
        ) : null}
        {event.reference ? (
          <>
            <Divider />
            <DetailRow icon="pricetag-outline" label={t('planning.detail.reference')} value={event.reference} />
          </>
        ) : null}
        {ticketVisible || (mine && !event.ticketId) ? (
          <Button
            title={t(ticketVisible ? 'planning.detail.seeTicket' : 'planning.excursion.detail.addTicket')}
            icon="ticket-outline"
            variant="tonal"
            fullWidth
            onPress={() => router.push(ticketVisible ? ticketPath(tripId, ticket.id) : `/trip/${tripId}/tickets/new?for=program&event=${event.id}`)}
            style={{ marginTop: spacing.sm }}
            testID={ticketVisible ? 'plan-event-ticket' : 'excursion-add-ticket'}
          />
        ) : null}
        {event.ticketId && !ticketVisible && ticket ? (
          <Text variant="footnote" tone="secondary">
            {t('planning.detail.ticketHidden')}
          </Text>
        ) : null}
      </Card>

      {/* --- 3. À emporter ------------------------------------------------------- */}
      {details.bring.length > 0 ? <BringCard ctx={ctx} items={details.bring} /> : null}

      {details.notes ? (
        <Card elevated={false} padding="md">
          <DetailRow icon="document-text-outline" label={t('planning.detail.notes')} value={details.notes} testID="excursion-notes-row" />
        </Card>
      ) : null}

      <GoThereSheet visible={goOpen} onClose={() => setGoOpen(false)} targets={targets} />
      <Sheet visible={addressOpen && !!routes} onClose={() => setAddressOpen(false)} title={t('planning.excursion.detail.route')} testID="excursion-route-sheet">
        <View style={{ gap: spacing.lg }}>
          <Text variant="headline">{place}</Text>
          <MapAppButtons appleUrl={routes?.apple ?? null} googleUrl={routes?.google ?? null} onOpened={() => setAddressOpen(false)} testID="excursion-route" />
          <Text variant="footnote" tone="secondary">
            {t('planning.excursion.detail.fromAddress')}
          </Text>
        </View>
      </Sheet>
    </>
  );
}

/** « À emporter », avec un ajout facultatif à SA valise (choisie s'il y en a plusieurs, créée s'il n'y en a pas). */
function BringCard({ ctx, items }: { ctx: TripContext; items: string[] }) {
  const { tripId, me } = ctx;
  const { spacing } = useTheme();
  const toast = useToast();
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const lists = useRows('checklists', (row) => row.tripId === tripId && row.kind === 'packing' && row.ownerId === me.id, [tripId, me.id]);

  const add = async (list: Checklist | null) => {
    if (busy) return;
    setBusy(true);
    try {
      const name = list?.title ?? t('planning.excursion.detail.newList');
      const { added } = await addToPackingList({ tripId, checklistId: list?.id ?? null, newTitle: name }, items, me.id);
      haptics.success();
      toast.show(added > 0 ? tn('planning.excursion.detail.added', added, { list: name }) : t('planning.excursion.detail.already', { list: name }), {
        tone: 'success',
        icon: 'briefcase-outline',
      });
    } catch (error) {
      toast.show(errorMessage(error), { tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card elevated={false} padding="md" testID="excursion-bring-card" style={{ gap: spacing.sm }}>
      <Text variant="headline">{t('planning.excursion.detail.bring')}</Text>
      {items.map((item) => (
        <View key={item} style={[styles.row, { gap: spacing.sm }]}>
          <Icon name="ellipse-outline" size={12} tone="secondary" />
          <Text style={styles.flex}>{item}</Text>
        </View>
      ))}
      <Button
        title={t('planning.excursion.detail.toPacking')}
        icon="briefcase-outline"
        variant="secondary"
        size="sm"
        loading={busy}
        onPress={() => (lists.length > 1 ? setChoosing(true) : void add(lists[0] ?? null))}
        style={styles.start}
        testID="excursion-to-packing"
      />
      <ActionSheet
        visible={choosing}
        onClose={() => setChoosing(false)}
        title={t('planning.excursion.detail.whichList')}
        actions={lists.map((list) => ({ key: list.id, label: list.title, icon: 'briefcase-outline' as const, onPress: () => void add(list) }))}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  start: { alignSelf: 'flex-start' },
});
