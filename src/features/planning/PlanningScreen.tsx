import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Linking, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ALL_CATALOG_PLACES } from '@/data/catalog';
import { useRows } from '@/data/db';
import { useTripContext, type TripContext } from '@/data/hooks';
import { session, useSession } from '@/data/session';
import { addDays, deviceTimeZone, diffDays, formatRelativeDay, todayISO, zonedDayOf } from '@/domain/dates';
import { eventDay, startTimeKnown } from '@/domain/eventTime';
import { canView } from '@/domain/permissions';
import { placeOfEvent } from '@/domain/eventPlace';
import { draftDays } from '@/domain/programDraft';
import { canReschedule } from '@/domain/stepVoices';
import { filterProgram, PROGRAM_ALL, type ProgramFilter } from '@/domain/subgroups';
import type { PlanEvent } from '@/domain/types';
import { AgendaBoard, type AgendaEntry, type AgendaNote } from '@/features/common/AgendaBoard';
import { dayLegs, legPoints, RideLine, useRideSheet, withAnswer } from '@/features/rides';
import { CurrentUserChip, ProgramSwitch, TripUnavailable } from '@/features/trip';
import type { ProgramView } from '@/features/trip/ProgramSwitch';
import { t, tn } from '@/i18n';
import { errorMessage } from '@/features/common/errorMessage';
import { useForecast, WeatherPill } from '@/features/weather';
import { haptics } from '@/services/haptics';
import { orientation } from '@/services/orientation';
import { useNeedsAccess } from '@/services/companions';
import { useRides } from '@/services/rides';
import { requestNotificationPermission } from '@/services/notifications';
import { syncRemindersForCurrentUser } from '@/services/reminderSync';
import { carriesVoices, movePlanEvent } from '@/services/stepVoices';
import { EmptyState, Fab, Icon, Screen, ScreenHeader, SegmentedControl, Text, useTheme, useToast } from '@/ui';

import { AttendeesLine } from './AttendeesLine';
import { NotificationCard } from './NotificationCard';
import { planEventIcon } from './excursionDisplay';
import { capitalize, planEventPath, planningPath } from './planDisplay';
import { PlanEventCard } from './PlanEventCard';
import { buildTimeline, timelineRows, type TimelineRow } from './planModel';
import { ProgramFilterBar } from './ProgramFilterBar';
import { ProgramShortcuts } from './ProgramShortcuts';
import { programLabel, useSubgroups } from './subgroupDisplay';
import { SubgroupsSheet } from './SubgroupsSheet';
import { useNotificationPermission } from './useNotificationPermission';

/** Planning du voyage : les événements visibles par l'identité affichée, jour par jour. */
export default function PlanningScreen({ onView }: { onView: (view: ProgramView) => void }) {
  const ctx = useTripContext();
  if (!ctx) return <TripUnavailable edges={['top']} />;
  // `key` : le filtre « Mon programme » dépend de l'identité affichée.
  return <PlanningContent key={ctx.me.id} ctx={ctx} onView={onView} />;
}

function PlanningContent({ ctx, onView }: { ctx: TripContext; onView: (view: ProgramView) => void }) {
  const { tripId, trip, me, usersById } = ctx;
  const { colors, spacing } = useTheme();
  const toast = useToast();
  const [permission, setPermission] = useNotificationPermission();
  const [asking, setAsking] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);
  // « Maintenant » sert à ranger les événements passés ; on le rafraîchit à chaque retour sur l'écran.
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(useCallback(() => setNow(new Date()), []));

  const deviceTz = useMemo(() => deviceTimeZone(), []);
  const events = useRows('planEvents', (event) => event.tripId === tripId, [tripId]);
  // Règle privé / partagé : on ne montre que ce que l'identité affichée a le droit de voir.
  const visible = useMemo(() => events.filter((event) => canView(event, me.id, trip)), [events, me.id, trip]);
  // Programmes (« Mon programme », « Tout le groupe », un sous-groupe) : un simple filtre sur ce qu'on voit.
  const subgroups = useSubgroups(tripId);
  const [program, setProgram] = useState<ProgramFilter>(PROGRAM_ALL);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const shown = useMemo(
    () => filterProgram(visible, program, me.id, trip, subgroups),
    [visible, program, me.id, trip, subgroups],
  );
  const showPrograms = trip.memberIds.length > 1;
  const timeline = useMemo(() => buildTimeline(shown, now), [shown, now]);
  const today = todayISO(now, trip.timezone);
  // Avant le départ, on prépare : proposition et billets en tête. Sur place, la journée passe d'abord. Fini : plus rien à ajouter.
  const during = today >= trip.startDate;
  const over = !trip.oneWay && today > trip.endDate;
  const forecast = useForecast(trip, today);
  const rows = useMemo(() => timelineRows(timeline, pastOpen, during && !over && visible.length > 0), [timeline, pastOpen, during, over, visible.length]);

  // Ouvert depuis « Quoi de neuf » (`?day=`) : la liste commence à ce jour-là, une seule fois.
  const { day: askedDay } = useLocalSearchParams<{ day?: string }>();
  const list = useRef<FlatList<TimelineRow>>(null);
  const reached = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!askedDay || reached.current === askedDay) return;
    const index = rows.findIndex((row) => row.kind === 'day' && row.day === askedDay);
    if (index < 0) return;
    reached.current = askedDay;
    list.current?.scrollToIndex({ index, animated: false });
  }, [askedDay, rows]);

  // Photo des lieux connus (visites) : le programme donne envie, sans rien demander de plus.
  const placeOf = useMemo(
    () => new Map(shown.flatMap((event) => { const place = placeOfEvent(event, ALL_CATALOG_PLACES); return place ? [[event.id, place] as const] : []; })),
    [shown],
  );

  // Comment aller d'une étape à la suivante, jour par jour (le passé n'en a plus besoin).
  const legs = useMemo(() => {
    const byDay = new Map<string, PlanEvent[]>();
    for (const event of shown) {
      const day = zonedDayOf(event.startsAt, trip.timezone);
      // Sans heure connue, une étape ne dit pas d'où l'on part ensuite.
      if (day >= today && startTimeKnown(event)) byDay.set(day, [...(byDay.get(day) ?? []), event]);
    }
    return new Map(
      [...byDay].flatMap(([day, list]) => [
        ...dayLegs(
          { day, weather: null, slots: [], free: [], planned: list.map(({ id, startsAt, endsAt }) => ({ id, startsAt, endsAt: endsAt ?? startsAt })) },
          { rowKey: () => '', kept: () => false, events: shown, timezone: trip.timezone, homeName: t('rides.home') },
        ),
      ]),
    );
  }, [shown, trip.timezone, today]);
  const needsAccess = useNeedsAccess(tripId, me.id);
  const { find: findRide } = useRides(tripId, useMemo(() => legPoints([legs]), [legs]), needsAccess);
  const rideSheet = useRideSheet(needsAccess);

  const enableReminders = async () => {
    if (asking) return;
    setAsking(true);
    try {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result === 'granted') {
        // L'autorisation vient d'arriver : on programme tout de suite les rappels du planning.
        await syncRemindersForCurrentUser();
        haptics.success();
        toast.show(t('planning.notif.enabled'), { tone: 'success', icon: 'notifications' });
      } else if (result === 'denied') {
        toast.show(t('planning.notif.stillDenied'), { tone: 'danger' });
      }
    } finally {
      setAsking(false);
    }
  };

  const openSettings = () => {
    if (Platform.OS === 'web') return;
    Linking.openSettings().catch((error: unknown) => console.warn('[planning] réglages inaccessibles', error));
  };

  const canPropose = draftDays(trip.startDate, trip.endDate, today).length > 0;
  const renderRow = ({ item }: { item: TimelineRow }) => {
    if (item.kind === 'shortcuts') {
      return (
        <View style={{ marginTop: spacing.lg }}>
          <ProgramShortcuts tripId={tripId} propose={canPropose} />
        </View>
      );
    }
    if (item.kind === 'day') {
      const weather = item.past ? undefined : forecast.get(item.day);
      return (
        <View style={[styles.dayHead, { marginTop: spacing.lg, marginBottom: spacing.sm, gap: spacing.sm }]}>
          <Text variant="headline" tone={item.past ? 'secondary' : 'default'} accessibilityRole="header" style={styles.dayName} testID={`planning-day-${item.day}`}>
            {capitalize(formatRelativeDay(item.day))}
          </Text>
          {weather ? <WeatherPill weather={weather} testID={`planning-weather-${item.day}`} /> : null}
        </View>
      );
    }
    if (item.kind === 'pastToggle') {
      return (
        <Pressable
          onPress={() => {
            haptics.selection();
            setPastOpen((open) => !open);
          }}
          accessibilityRole="button"
          accessibilityLabel={item.open ? t('planning.list.hidePast') : t('planning.list.showPast')}
          style={[styles.pastToggle, { borderTopColor: colors.border, marginTop: spacing.xl, gap: spacing.sm }]}
          testID="planning-past-toggle">
          <Icon name="time-outline" size={18} tone="secondary" />
          <Text variant="subhead" weight="semibold" tone="secondary" style={styles.flex}>
            {tn('planning.list.past', item.count)}
          </Text>
          <Icon name={item.open ? 'chevron-up' : 'chevron-down'} size={18} tone="secondary" />
        </Pressable>
      );
    }
    const card = (event: PlanEvent, compact: boolean) => (
      <PlanEventCard
        key={event.id}
        event={event}
        deviceTz={deviceTz}
        shownOn={item.day}
        past={item.past}
        compact={compact}
        place={placeOf.get(event.id)}
        ownerName={event.ownerId === me.id ? undefined : usersById[event.ownerId]?.name}
        attendees={
          showPrograms ? (
            <AttendeesLine
              event={event}
              trip={trip}
              subgroups={subgroups}
              usersById={usersById}
              meId={me.id}
              hideWhenEveryone
              testID={`plan-event-attendees-${event.id}`}
            />
          ) : undefined
        }
        onPress={() => router.push(planEventPath(tripId, event.id))}
      />
    );
    if (item.kind === 'parallel') {
      // Deux programmes en même temps : les activités côte à côte, sous un bandeau « En même temps ».
      return (
        <View
          style={[styles.parallel, { marginBottom: spacing.sm, gap: spacing.xs, borderColor: colors.border, borderRadius: spacing.lg, padding: spacing.xs + 2 }]}
          accessibilityLabel={t('planning.program.sameTimeLabel', { count: item.events.length })}
          testID={`planning-parallel-${item.events[0].id}`}>
          <View style={[styles.parallelHead, { gap: spacing.xs, paddingHorizontal: spacing.xs }]}>
            <Icon name="git-compare-outline" size={15} tone="secondary" />
            <Text variant="caption" tone="secondary">
              {t('planning.program.sameTime')}
            </Text>
          </View>
          <View style={[styles.columns, { gap: spacing.xs + 2 }]}>{item.events.map((event) => card(event, true))}</View>
        </View>
      );
    }
    const leg = item.past ? undefined : legs.get(`planned-${item.event.id}`);
    const ride = leg ? withAnswer(leg, findRide) : null;
    return (
      <View style={{ marginBottom: spacing.sm, gap: spacing.sm }}>
        {ride ? <RideLine alone step={ride} onPress={() => rideSheet.open(ride)} /> : null}
        {card(item.event, false)}
      </View>
    );
  };

  // --- Vue Agenda : les mêmes événements sur une grille, déplaçables par tous ceux qui les voient ----------
  const view = useSession((state) => state.planningView ?? 'list');
  useFocusEffect(
    useCallback(() => {
      if (view !== 'agenda') return undefined;
      orientation.allowLandscape();
      return () => orientation.lockPortrait();
    }, [view]),
  );
  const tripDays = useMemo(
    () => {
      // Aller simple : l'agenda va aussi jusqu'au dernier événement placé.
      const last = trip.oneWay ? shown.reduce((day, event) => (zonedDayOf(event.startsAt, trip.timezone) > day ? zonedDayOf(event.startsAt, trip.timezone) : day), trip.endDate) : trip.endDate;
      return Array.from({ length: Math.min(60, Math.max(1, diffDays(trip.startDate, last) + 1)) }, (_, index) => addDays(trip.startDate, index));
    },
    [trip, shown],
  );
  // Un hébergement dure des jours : il ne se lit pas sur une grille d'heures (il reste dans la liste).
  const onGrid = useMemo(() => shown.filter((event) => event.type !== 'lodging'), [shown]);
  const entries = useMemo(
    () =>
      onGrid
        .filter(startTimeKnown)
        .map((event): AgendaEntry => {
          const endsAt = event.endsAt ?? new Date(Date.parse(event.startsAt) + 3_600_000).toISOString();
          // Pas ce qui vient d'un billet : son horaire est celui du billet. Une excursion a le sien.
          const movable = canReschedule(event, me.id, trip) && (event.ownerId === me.id || carriesVoices(tripId));
          return {
            key: event.id,
            startsAt: event.startsAt,
            endsAt,
            open: !event.endsAt,
            title: event.title,
            icon: planEventIcon(event),
            tone: event.visibility === 'private' ? 'neutral' : 'primary',
            onPress: () => router.push(planEventPath(tripId, event.id)),
            testID: `planning-agenda-event-${event.id}`,
            onMove: movable
              ? (span) => {
                  movePlanEvent(event.id, span.startsAt, me.id)
                    .then(() => toast.show(t('planning.list.moved'), { tone: 'success' }))
                    .catch((error: unknown) => toast.show(errorMessage(error), { tone: 'danger' }));
                }
              : undefined,
          };
        }),
    [onGrid, me.id, trip, tripId, toast],
  );
  const untimed = useMemo(
    () =>
      onGrid
        .filter((event) => !startTimeKnown(event))
        .map((event): AgendaNote => ({
          key: event.id,
          day: eventDay(event),
          title: event.title,
          note: t('planning.timeMissing'),
          icon: planEventIcon(event),
          onPress: () => router.push(planEventPath(tripId, event.id)),
          testID: `planning-agenda-event-${event.id}`,
        })),
    [onGrid, tripId],
  );
  // Téléphone tourné : la hauteur manque, l'agenda prend la place des bascules (elles reviennent en portrait).
  const window = useWindowDimensions();
  const wide = view === 'agenda' && visible.length > 0 && window.width > window.height && window.height < 500;
  const viewSwitch =
    visible.length > 0 && !wide ? (
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
        <SegmentedControl
          options={[
            { value: 'list', label: t('planning.list.viewList'), icon: 'list-outline' },
            { value: 'agenda', label: t('planning.list.viewAgenda'), icon: 'calendar-outline' },
          ]}
          value={view}
          onChange={(next) => session.set({ planningView: next })}
          accessibilityLabel={t('planning.list.viewA11y')}
          testID="planning-view"
        />
      </View>
    ) : null;

  const weatherOf = (day: string) => {
    const weather = forecast.get(day);
    return weather ? <WeatherPill weather={weather} testID={`planning-weather-${day}`} /> : null;
  };

  const openNew = () => router.push(`${planningPath(tripId)}/new`);

  return (
    <Screen
      padded={false}
      edges={['top']}
      header={
        <ScreenHeader
          look="program"
          sticker="scrapbook"
          title={t('trip.sections.programTitle')}
          subtitle={trip.name}
          right={
            <CurrentUserChip />
          }
        />
      }
      // Page vide : son bouton au centre suffit.
      floating={visible.length > 0 ? (
        <Fab icon="add" onPress={openNew} accessibilityLabel={t('planning.list.add')} safeArea={false} testID="planning-add" />
      ) : null}
      testID="planning-screen">
      {wide ? null : <ProgramSwitch value="days" onChange={onView} />}
      {showPrograms && !wide ? (
        <ProgramFilterBar
          value={program}
          onChange={setProgram}
          subgroups={subgroups}
          onManage={() => setGroupsOpen(true)}
          testID="planning-program"
        />
      ) : null}
      {viewSwitch}
      {view === 'agenda' && visible.length > 0 ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 96 }} testID="planning-agenda-scroll">
          <AgendaBoard days={tripDays} today={today} timezone={trip.timezone} entries={entries} notes={untimed} key={askedDay} initialDay={askedDay ?? today} dayInfo={weatherOf} testID="planning-agenda" />
        </ScrollView>
      ) : (
      <FlatList
        ref={list}
        // Un jour lointain n'est pas encore dessiné : on s'en approche, puis on y va.
        onScrollToIndexFailed={({ index, averageItemLength }) => {
          list.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
          setTimeout(() => list.current?.scrollToIndex({ index, animated: false }), 60);
        }}
        data={rows}
        keyExtractor={(row) => row.key}
        renderItem={renderRow}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingHorizontal: spacing.lg, paddingBottom: 96 }]}
        ListHeaderComponent={
          <View>
            {/* Sur le site, aucun rappel possible : rien à demander, donc rien à dire ici. */}
            {permission && permission !== 'granted' && permission !== 'unavailable' ? (
              <NotificationCard
                permission={permission}
                busy={asking}
                onEnable={enableReminders}
                onOpenSettings={openSettings}
              />
            ) : null}
            {visible.length > 0 && !during ? <ProgramShortcuts tripId={tripId} propose={canPropose} /> : null}
            {visible.length > 0 && shown.length === 0 ? (
              <Text variant="subhead" tone="secondary" style={{ marginTop: spacing.lg }} testID="planning-program-empty">
                {program.kind === 'mine'
                  ? t('planning.program.emptyMine')
                  : t('planning.program.emptySubgroup', { name: programLabel(program, subgroups) })}
              </Text>
            ) : null}
            {shown.length > 0 && timeline.upcoming.length === 0 ? (
              <Text variant="subhead" tone="secondary" style={{ marginTop: spacing.lg }}>
                {t('planning.list.nothingUpcoming')}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          visible.length > 0 ? undefined : (
          <View style={styles.empty}>
            <EmptyState
              sticker="scrapbook"
              title={t('planning.list.emptyTitle')}
              message={t('planning.list.emptyMessage')}
              actionLabel={t('planning.list.add')}
              onAction={openNew}
              testID="planning-empty"
            />
            <ProgramShortcuts tripId={tripId} propose={canPropose} />
          </View>
          )
        }
      />
      )}
      {showPrograms ? (
        <SubgroupsSheet ctx={ctx} subgroups={subgroups} visible={groupsOpen} onClose={() => setGroupsOpen(false)} />
      ) : null}
      {rideSheet.sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dayName: { flexShrink: 1 },
  listContent: { flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center' },
  parallel: { borderWidth: StyleSheet.hairlineWidth, borderStyle: 'dashed' },
  parallelHead: { flexDirection: 'row', alignItems: 'center' },
  columns: { flexDirection: 'row', alignItems: 'stretch' },
  pastToggle: { flexDirection: 'row', alignItems: 'center', minHeight: 48, borderTopWidth: StyleSheet.hairlineWidth },
});
