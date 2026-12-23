import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useRows } from '@/data/db';
import type { TripContext } from '@/data/hooks';
import { deviceTimeZone, todayISO } from '@/domain/dates';
import {
  ALL_DAYS,
  buildItinerary,
  defaultDaySelection,
  formatCoordinates,
  formatDistance,
  regionForPoints,
  routeStops,
  sequenceFor,
  type DaySelection,
  type GeoPoint,
  type ItineraryStep,
  type MapRegion,
} from '@/domain/itinerary';
import { concurrentIds, filterProgram, PROGRAM_MINE, type ProgramFilter } from '@/domain/subgroups';
import { hintStepOf, transportHintAfterLast, transportHintBefore } from '@/domain/transport';
import type { ID } from '@/domain/types';
import { AttendeesLine } from '@/features/planning/AttendeesLine';
import { goBackOr, planEventPath, planningPath } from '@/features/planning/planDisplay';
import { ProgramFilterBar } from '@/features/planning/ProgramFilterBar';
import { useSubgroups } from '@/features/planning/subgroupDisplay';
import { SubgroupsSheet } from '@/features/planning/SubgroupsSheet';
import { CurrentUserChip, ProgramSwitch } from '@/features/trip';
import type { ProgramView } from '@/features/trip/ProgramSwitch';
import { TransportHintLink } from '@/features/transport';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { useIsOffline } from '@/services/network';
import {
  ActionSheet,
  Button,
  EmptyState,
  Fab,
  Icon,
  Screen,
  ScreenHeader,
  SegmentedControl,
  Text,
  useTheme,
  type SegmentedOption,
} from '@/ui';

import { dayChipLabel, dayTitle } from './dayLabels';
import { DaySelector } from './DaySelector';
import { GoThereSheet, type GoTarget } from './GoThereSheet';
import { goTargetsOf } from './goTargets';
import { ItineraryMap, NATIVE_MAP } from './ItineraryMap';
import { newStepPath } from './itineraryPaths';
import type { MapMode } from './mapTypes';
import { OpenRouteSheet } from './OpenRouteSheet';
import { routeMarkers, routeSegments, sameRegion, stepRegion } from './routeModel';
import { StepPointChooser } from './StepPointChooser';
import { StepRow } from './StepRow';

/** Premier paramètre d'adresse lisible (`?day=…`). */
function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

/**
 * Contenu de l'écran « Itinéraire » : sélecteur de jour, carte (ou schéma) et liste des étapes.
 *
 * Confidentialité : tout part de `buildItinerary(..., me.id)`, qui ne garde que les étapes que
 * l'identité affichée a le droit de voir. Numéros, distances, total et zone de carte sont calculés
 * sur ces seules étapes : une étape privée d'un autre participant ne laisse aucune trace.
 */
export function ItineraryContent({ ctx, onView }: { ctx: TripContext; onView?: (view: ProgramView) => void }) {
  const { tripId, trip, me, usersById } = ctx;
  const { colors, spacing } = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const offline = useIsOffline();
  const params = useLocalSearchParams<{ day?: string | string[]; step?: string | string[] }>();
  const deviceTz = useMemo(() => deviceTimeZone(), []);

  const events = useRows('planEvents', (event) => event.tripId === tripId, [tripId]);
  // Programme suivi : « Mon programme » par défaut (mon trajet), ou tout le groupe, ou un sous-groupe.
  // `buildItinerary` refiltre avec `canView` : rien d'invisible ne peut passer.
  const subgroups = useSubgroups(tripId);
  const [program, setProgram] = useState<ProgramFilter>(PROGRAM_MINE);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const showPrograms = trip.memberIds.length > 1;
  const programEvents = useMemo(
    () => filterProgram(events, program, me.id, trip, subgroups),
    [events, program, me.id, trip, subgroups],
  );
  const itinerary = useMemo(() => buildItinerary(programEvents, trip, me.id), [programEvents, trip, me.id]);

  // --- Jour affiché ------------------------------------------------------------------------
  const fallbackDay = defaultDaySelection(itinerary, trip, todayISO(new Date(), trip.timezone));
  const [chosenDay, setChosenDay] = useState<DaySelection | null>(() => {
    const asked = param(params.day);
    return asked === ALL_DAYS || itinerary.days.some((day) => day.day === asked) ? asked : null;
  });
  // Le jour choisi peut disparaître (sa seule étape supprimée ou repassée en privé) : on revient au jour par défaut.
  const selection: DaySelection =
    chosenDay !== null && (chosenDay === ALL_DAYS || itinerary.days.some((day) => day.day === chosenDay))
      ? chosenDay
      : fallbackDay;
  const sequence = sequenceFor(itinerary, selection);
  const currentDay = selection === ALL_DAYS ? null : itinerary.days.find((day) => day.day === selection) ?? null;

  // --- Carte ---------------------------------------------------------------------------------
  const markers = useMemo(() => routeMarkers(sequence), [sequence]);
  const segments = useMemo(() => routeSegments(sequence), [sequence]);
  // La zone du jour ne change d'objet que si elle change vraiment : la carte ne bouge pas pour rien.
  const computedRegion = regionForPoints(sequence.path);
  const [dayRegion, setDayRegion] = useState<MapRegion | null>(computedRegion);
  if (!sameRegion(dayRegion, computedRegion)) setDayRegion(computedRegion);

  const [focus, setFocus] = useState<{ stepId: ID; region: MapRegion | null } | null>(() => {
    const asked = param(params.step);
    const step = asked ? sequence.steps.find((candidate) => candidate.event.id === asked) : undefined;
    return step ? { stepId: step.event.id, region: stepRegion(step) } : null;
  });
  const selectedStep = focus ? sequence.steps.find((step) => step.event.id === focus.stepId) ?? null : null;
  const region = (selectedStep ? focus?.region : null) ?? dayRegion;

  const [userMode, setUserMode] = useState<MapMode | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  // Hors ligne, le fond de carte ne se charge pas : on propose d'office le schéma (on peut revenir à la carte).
  const mode: MapMode = !NATIVE_MAP || mapFailed ? 'schema' : userMode ?? (offline ? 'schema' : 'map');
  // Le plan simplifié a un en-tête et un bas (étape choisie) : son dessin est un peu moins haut que la carte.
  const mapHeight =
    mode === 'schema'
      ? Math.round(Math.min(250, Math.max(170, windowHeight * 0.26)))
      : Math.round(Math.min(280, Math.max(170, windowHeight * 0.28)));
  const note = !NATIVE_MAP
    ? t('itinerary.map.webNote')
    : mapFailed
      ? t('itinerary.map.failedNote')
      : offline
        ? t('itinerary.map.offlineNote')
        : mode === 'schema'
          ? t('itinerary.map.schemaNote')
          : t('itinerary.map.longPressHint');

  // --- Liste ---------------------------------------------------------------------------------
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const rowOffsets = useRef(new Map<ID, number>());

  const chooseDay = (next: DaySelection) => {
    setChosenDay(next);
    setFocus(null);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const openStep = (step: ItineraryStep) => router.push(planEventPath(tripId, step.event.id));

  /** Montre l'étape sur la carte (un nouvel objet de zone recentre même si c'est la même étape). */
  const showStep = (step: ItineraryStep) => {
    haptics.selection();
    setFocus({ stepId: step.event.id, region: stepRegion(step) });
  };

  const pressRow = (step: ItineraryStep) => {
    // Premier toucher : on montre l'étape sur la carte ; second toucher : on ouvre sa fiche.
    if (selectedStep?.event.id === step.event.id) openStep(step);
    else showStep(step);
  };

  const pressMarker = (stepId: ID) => {
    const step = sequence.steps.find((candidate) => candidate.event.id === stepId);
    if (!step) return;
    showStep(step);
    const y = rowOffsets.current.get(stepId);
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - spacing.sm), animated: true });
  };

  // --- Feuilles ------------------------------------------------------------------------------
  const [goTargets, setGoTargets] = useState<GoTarget[]>([]);
  const [goOpen, setGoOpen] = useState(false);
  const [routeOpen, setRouteOpen] = useState(false);
  const [placing, setPlacing] = useState<{ eventId: ID; which: 'start' | 'end' } | null>(null);
  const [placeMenu, setPlaceMenu] = useState(false);
  const [here, setHere] = useState<GeoPoint | null>(null);
  const [hereOpen, setHereOpen] = useState(false);

  const placingEvent = placing ? events.find((event) => event.id === placing.eventId) ?? null : null;
  // Pour ouvrir la carte de choix au bon endroit : un lieu du jour, sinon un lieu du voyage.
  const around = sequence.path[0] ?? itinerary.all.path[0] ?? null;

  const addStep = (point: GeoPoint | null) =>
    router.push(newStepPath(tripId, { day: selection === ALL_DAYS ? null : selection, point }));

  const stepCount = sequence.steps.length;
  const canOpenRoute = routeStops(sequence.path).points.length >= 2;
  const routeTitle = selection === ALL_DAYS ? t('itinerary.links.tripTitle') : t('itinerary.links.dayTitle');
  const modeOptions: SegmentedOption<MapMode>[] = [
    { value: 'map', label: t('itinerary.view.map'), icon: 'map-outline' },
    { value: 'schema', label: t('itinerary.view.schema'), icon: 'git-commit-outline' },
  ];
  const stepsLabel = tn('itinerary.steps', stepCount);
  // Activités en même temps (deux programmes) : on le signale sur chaque étape.
  const concurrent = useMemo(() => concurrentIds(sequence.steps.map((step) => step.event)), [sequence]);
  const numberOf = useMemo(() => new Map(sequence.steps.map((step) => [step.event.id, step.number])), [sequence]);
  const hasParallel = Array.from(concurrent.values()).some((ids) => ids.length > 0);
  const summary = [stepsLabel, tn('itinerary.placed', sequence.placedCount)];
  if (sequence.totalMeters > 0) summary.push(t('itinerary.summary.distance', { distance: formatDistance(sequence.totalMeters) }));

  return (
    <Screen
      padded={false}
      edges={onView ? ['top'] : undefined}
      header={
        <ScreenHeader
          title={t('trip.sections.programTitle')}
          subtitle={trip.name}
          back={onView ? undefined : () => goBackOr(`/trip/${tripId}`)}
          right={<CurrentUserChip />}
        />
      }
      // Page vide : son bouton au centre suffit.
      floating={stepCount > 0 ? (
        <Fab
          icon="add"
          label={t('itinerary.add.fab')}
          onPress={() => addStep(null)}
          accessibilityLabel={t('itinerary.add.fab')}
          safeArea={!onView}
          testID="itinerary-add"
        />
      ) : null}
      testID="itinerary-screen">
      <ProgramSwitch value="map" onChange={onView ?? (() => router.dismissTo(planningPath(tripId)))} />
      {showPrograms ? (
        <ProgramFilterBar
          value={program}
          onChange={(next) => {
            setProgram(next);
            setFocus(null);
          }}
          subgroups={subgroups}
          onManage={() => setGroupsOpen(true)}
          quiet
          testID="itinerary-program"
        />
      ) : null}
      <DaySelector days={itinerary.days} value={selection} onChange={chooseDay} allCount={itinerary.all.steps.length} />

      {/* --- Carte (fixe : elle reste visible pendant qu'on parcourt les étapes) --------------- */}
      <View style={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
        {NATIVE_MAP && !mapFailed ? (
          <SegmentedControl
            options={modeOptions}
            value={mode}
            onChange={setUserMode}
            accessibilityLabel={t('itinerary.view.label')}
            testID="itinerary-view-mode"
          />
        ) : null}
        {sequence.placedCount > 0 ? (
          <ItineraryMap
            markers={markers}
            segments={segments}
            region={region}
            height={mapHeight}
            mode={mode}
            selectedStepId={selectedStep?.event.id ?? null}
            onSelectStep={pressMarker}
            onOpenStep={(stepId) => {
              const step = sequence.steps.find((candidate) => candidate.event.id === stepId);
              if (step) openStep(step);
            }}
            schemaTitle={selection === ALL_DAYS ? t('itinerary.map.schemaTripTitle') : t('itinerary.map.schemaDayTitle')}
            onLongPress={(point) => {
              haptics.medium();
              setHere(point);
              setHereOpen(true);
            }}
            draft={hereOpen ? here : null}
            onMapFailed={() => setMapFailed(true)}
            accessibilityLabel={t(mode === 'map' ? 'itinerary.map.label' : 'itinerary.map.schemaLabel', { steps: stepsLabel })}
            testID="itinerary-map"
          />
        ) : stepCount > 0 ? (
          // Des étapes, mais aucune placée : on explique comment les faire apparaître sur la carte.
          <View
            style={[
              styles.noMap,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderRadius: spacing.lg, padding: spacing.lg, gap: spacing.xs },
            ]}
            testID="itinerary-no-point">
            <Icon name="map-outline" size={26} tone="tertiary" />
            <Text variant="headline" align="center">
              {t('itinerary.empty.noPointTitle')}
            </Text>
            <Text variant="footnote" tone="secondary" align="center">
              {sequence.steps.some((step) => step.event.ownerId === me.id)
                ? t('itinerary.empty.noPointMessage')
                : t('itinerary.empty.noPointOthers')}
            </Text>
          </View>
        ) : null}
      </View>

      {/* --- Résumé et étapes ------------------------------------------------------------------ */}
      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: 112 }]}
        testID="itinerary-list">
        <View style={{ gap: spacing.xs }}>
          <Text variant="title2" accessibilityRole="header" testID="itinerary-day-title">
            {currentDay ? dayTitle(currentDay.day) : t('itinerary.days.all')}
          </Text>
          {stepCount > 0 ? (
            <Text variant="subhead" tone="secondary" testID="itinerary-summary">
              {summary.join(' · ')}
            </Text>
          ) : null}
          {sequence.transportMeters > 0 ? (
            <Text variant="footnote" tone="secondary" testID="itinerary-summary-transport">
              {t('itinerary.summary.transport', { distance: formatDistance(sequence.transportMeters) })}
            </Text>
          ) : null}
        </View>

        {canOpenRoute ? (
          <Button
            title={selection === ALL_DAYS ? t('itinerary.summary.openTrip') : t('itinerary.summary.openDay')}
            icon="navigate-outline"
            variant="tonal"
            size="sm"
            onPress={() => setRouteOpen(true)}
            accessibilityLabel={t('itinerary.summary.openDayHint')}
            style={[styles.start, { marginTop: spacing.md }]}
            testID="itinerary-open-route"
          />
        ) : null}

        {sequence.placedCount > 0 ? (
          <Text variant="footnote" tone="tertiary" style={{ marginTop: spacing.md }} testID="itinerary-map-note">
            {note}
          </Text>
        ) : null}
        {hasParallel && program.kind === 'all' ? (
          <View style={[styles.parallelNote, { gap: spacing.sm, marginTop: spacing.sm }]} testID="itinerary-parallel-note">
            <Icon name="git-compare-outline" size={18} tone="warning" />
            <Text variant="footnote" tone="secondary" style={styles.flex}>
              {t('itinerary.map.parallelNote')}
            </Text>
          </View>
        ) : null}

        {stepCount === 0 ? (
          <View style={styles.empty}>
            {itinerary.all.steps.length === 0 ? (
              <EmptyState
                icon="trail-sign-outline"
                title={t('itinerary.empty.tripTitle')}
                message={t('itinerary.empty.tripMessage')}
                actionLabel={t('itinerary.add.fab')}
                onAction={() => addStep(null)}
                testID="itinerary-empty-trip"
              />
            ) : (
              <EmptyState
                icon="calendar-clear-outline"
                title={t('itinerary.empty.dayTitle')}
                message={t('itinerary.empty.dayMessage', { date: currentDay ? dayChipLabel(currentDay) : '' })}
                actionLabel={t('itinerary.add.fab')}
                onAction={() => addStep(null)}
                testID="itinerary-empty-day"
              />
            )}
          </View>
        ) : (
          <View style={{ marginTop: spacing.lg }}>
            {sequence.steps.map((step, index) => {
              const previous = sequence.steps[index - 1];
              // « Tout le voyage » : un intertitre à chaque changement de jour.
              const newDay = selection === ALL_DAYS && step.day !== '' && step.day !== previous?.day;
              const mine = step.event.ownerId === me.id;
              return (
                <View
                  key={step.event.id}
                  onLayout={(event) => rowOffsets.current.set(step.event.id, event.nativeEvent.layout.y)}>
                  {/* « Comment se déplacer ? » après une arrivée ou avant une étape éloignée (rien si propre véhicule). */}
                  <TransportHintLink
                    tripId={tripId}
                    hint={previous ? transportHintBefore(hintStepOf(step), hintStepOf(previous), trip) : null}
                    withRail
                    testID={`itinerary-transport-hint-${step.number}`}
                  />
                  {newDay ? (
                    <Text
                      variant="subhead"
                      weight="semibold"
                      tone="secondary"
                      accessibilityRole="header"
                      style={{ marginBottom: spacing.sm, marginTop: index === 0 ? 0 : spacing.sm }}>
                      {dayTitle(step.day)}
                    </Text>
                  ) : null}
                  <StepRow
                    step={step}
                    deviceTz={deviceTz}
                    selected={selectedStep?.event.id === step.event.id}
                    mine={mine}
                    ownerName={usersById[step.event.ownerId]?.name ?? '?'}
                    last={index === sequence.steps.length - 1}
                    sameTime={(concurrent.get(step.event.id) ?? []).map((id) => numberOf.get(id) ?? 0).filter((n) => n > 0)}
                    attendees={
                      showPrograms ? (
                        <AttendeesLine
                          event={step.event}
                          trip={trip}
                          subgroups={subgroups}
                          usersById={usersById}
                          meId={me.id}
                          testID={`itinerary-step-attendees-${step.number}`}
                        />
                      ) : undefined
                    }
                    onPress={() => pressRow(step)}
                    onOpen={() => openStep(step)}
                    onGoThere={() => {
                      setGoTargets(goTargetsOf(step.event));
                      setGoOpen(true);
                    }}
                    onPlace={(which) => {
                      setPlacing({ eventId: step.event.id, which });
                      setPlaceMenu(true);
                    }}
                  />
                </View>
              );
            })}
            <TransportHintLink
              tripId={tripId}
              hint={transportHintAfterLast(sequence.steps.length > 0 ? hintStepOf(sequence.steps[sequence.steps.length - 1]) : null, trip)}
              testID="itinerary-transport-hint-last"
            />
          </View>
        )}
      </ScrollView>

      {showPrograms ? (
        <SubgroupsSheet ctx={ctx} subgroups={subgroups} visible={groupsOpen} onClose={() => setGroupsOpen(false)} />
      ) : null}
      <GoThereSheet visible={goOpen} onClose={() => setGoOpen(false)} targets={goTargets} />
      <OpenRouteSheet
        visible={routeOpen}
        onClose={() => setRouteOpen(false)}
        title={routeTitle}
        path={sequence.path}
        totalMeters={sequence.totalMeters}
      />
      <StepPointChooser
        event={placingEvent}
        which={placing?.which ?? 'start'}
        visible={placeMenu}
        onClose={() => setPlaceMenu(false)}
        actorId={me.id}
        around={around}
      />
      {/* Appui long sur la carte du téléphone : créer une étape à cet endroit. */}
      <ActionSheet
        visible={hereOpen}
        onClose={() => setHereOpen(false)}
        title={here ? `${t('itinerary.add.hereTitle')} · ${formatCoordinates(here)}` : t('itinerary.add.hereTitle')}
        actions={[
          { key: 'add-here', label: t('itinerary.add.here'), icon: 'add-circle-outline', onPress: () => addStep(here) },
        ]}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  listContent: { flexGrow: 1 },
  start: { alignSelf: 'flex-start' },
  empty: { flex: 1, justifyContent: 'center' },
  parallelNote: { flexDirection: 'row', alignItems: 'flex-start' },
  noMap: { alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
});
