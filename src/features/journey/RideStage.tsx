import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { formatTime } from '@/domain/dates';
import { journeyPhase, journeyTimes, type Journey, type JourneyVehicle } from '@/domain/journey';
import { journeyTrack, spotAt } from '@/domain/journeyPath';
import type { JourneySky } from '@/domain/journeySky';
import type { ID } from '@/domain/types';
import type { EarthClock, EarthPadding, EarthTraveller } from '@/earth/protocol';
import { NIGHT_BELOW, sunAt } from '@/earth/sun';
import { EarthMap } from '@/features/earth/EarthMap';
import type { EarthMapHandle } from '@/features/earth/earthMapTypes';
import { EUROPE, frameOfPoints } from '@/features/earth/frames';
import { MapBoundary } from '@/features/earth/MapBoundary';
import { MapButtons, type MapButton } from '@/features/earth/MapButtons';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { openMapLink } from '@/services/places';
import { Button, elevation, IconButton, Text, useBackCloses, useSafeInsets, useTheme, useToast } from '@/ui';

import { canBoard } from './aboard';
import { AboardView } from './AboardView';
import type { Scene } from './film';
import { rideHours } from './journeyDisplay';
import { meetPlaceUrl } from './meetPlace';
import { RideCard } from './RideCard';
import { RideList } from './RideList';
import { SkyScene } from './SkyScene';
import type { StageRide } from './stageRide';
import { useFilm } from './useFilm';
import { momentOf, useTracks } from './useJourneys';

/** Le véhicule se tient un peu sous le milieu de la place libre : on voit la route devant lui, et le ciel. */
const HEADROOM = 0.14;
/** Plus grand, le texte ne tiendrait plus dans la barre du haut. */
const MOST_SCALE = 1.3;

export interface RideStageProps {
  /** `live` : le gang, à l'heure qu'il est ; `example` et `preview` : un film. */
  kind: 'live' | 'example' | 'preview';
  rides: readonly StageRide[];
  /** Le ciel de chaque trajet ; absent : on ne le sait pas. */
  skies: ReadonlyMap<ID, readonly JourneySky[]>;
  /** L'heure qu'il est vraiment. */
  realNow: number;
  /** Le trajet sur lequel on arrive ; `null` : tout le gang. */
  opens: ID | null;
  /** Le film d'un trajet ; `null` : de tout le gang à la fois. */
  filmFor: (ride: StageRide | null) => readonly Scene[];
  onBack: () => void;
  /** « Mes trajets ». */
  onMine?: () => void;
  /** Ce que je peux dire de MON trajet. */
  actionsFor?: (ride: StageRide) => ReactNode;
  children?: ReactNode;
}

/** Avant le départ, l'heure du départ ; après l'arrivée, celle de l'arrivée : un vol de nuit se montre toujours la nuit. */
function hourOf(journey: Journey, now: number): number {
  const { start, end } = journeyTimes(journey);
  return Math.max(start, Math.min(end, now));
}

/** Un trajet par son identifiant, ou par celui d'un de ses messages du chat ; seul, c'est toujours lui. */
function findRide(rides: readonly StageRide[], id: ID | null): StageRide | null {
  if (rides.length === 1) return rides[0];
  return rides.find((ride) => ride.id === id || (id !== null && ride.messageIds.includes(id))) ?? null;
}

/** « Qui est en route ? » en grand : la Terre en 3D, chaque véhicule à sa place, et la fiche de celui qu'on regarde. */
export function RideStage({ kind, rides, skies, realNow, opens, filmFor, onBack, onMine, actionsFor, children }: RideStageProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const insets = useSafeInsets();
  const { height } = useWindowDimensions();
  const toast = useToast();
  const map = useRef<EarthMapHandle>(null);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [topHeight, setTopHeight] = useState(insets.top + 64);
  const [cardHeight, setCardHeight] = useState(240);
  const [picked, setPicked] = useState<ID | null>(opens);
  /** Un doigt a bougé la carte : elle ne suit plus personne, jusqu'à « Recentrer ». */
  const [freed, setFreed] = useState(false);
  /** « À bord » : le véhicule choisi, en grand. La carte se repose derrière. */
  const [aboard, setAboard] = useState(false);
  // Un autre lien touché pendant que l'écran est ouvert (le trajet qu'on vient de montrer).
  const [asked, setAsked] = useState(opens);
  if (asked !== opens) {
    setAsked(opens);
    setPicked(opens);
    setFreed(false);
    setAboard(false);
  }

  const selected = useMemo(() => findRide(rides, picked), [rides, picked]);
  const { film, clock: playing, play, stop } = useFilm(ready || flat, () => (kind === 'live' ? null : filmFor(findRide(rides, opens))));

  // --- L'heure jouée ----------------------------------------------------------
  const waiting = !film && selected ? hourOf(selected.journey, realNow) : null;
  const still = waiting !== null && waiting !== realNow ? waiting : null;
  const now = film ? film.now : realNow;
  const clock = useMemo<EarthClock | null>(() => playing ?? (still === null ? null : { from: still, at: 0, speed: 0 }), [playing, still]);
  // Quand l'heure jouée n'est pas la vraie, les autres ne sont pas là où la carte les mettrait.
  const alone = kind === 'live' && selected && clock ? selected.id : null;

  // --- Ce que montre la carte -------------------------------------------------
  const tracks = useTracks(rides);
  const travellers = useMemo<EarthTraveller[]>(
    () =>
      rides.flatMap(({ id, journey, names, color }) => {
        const known = tracks.get(id);
        if (!known || (alone !== null && alone !== id)) return [];
        return [{ id, kind: journey.vehicle, track: known.track, color, label: names, weather: skies.get(id) }];
      }),
    [rides, tracks, skies, alone],
  );
  const points = useMemo(
    () =>
      rides.flatMap(({ journey }) => {
        const { start, end } = journeyTimes(journey);
        const middle = spotAt(journeyTrack(journey), (start + end) / 2);
        return [journey.from, journey.to, { latitude: middle.lat, longitude: middle.lon }];
      }),
    [rides],
  );
  const frame = useMemo(() => frameOfPoints(points, { maxZoom: 9, flat: true }), [points]);

  const known = selected ? tracks.get(selected.id) : undefined;
  const path = useMemo(() => known?.track ?? (selected ? journeyTrack(selected.journey) : null), [known, selected]);
  const moment = selected && path ? momentOf(selected.journey, path, skies.get(selected.id), now) : null;
  const night = (moment?.sun ?? (points[0] ? sunAt(points[0].longitude, points[0].latitude, now).height : 0)) < NIGHT_BELOW;
  const [initial] = useState(() => {
    if (!selected) return EUROPE;
    const { lon, lat } = spotAt(journeyTrack(selected.journey), now);
    return { lon, lat, zoom: 6 };
  });
  const close = selected !== null;
  const padding = useMemo<EarthPadding>(
    () => ({ top: topHeight + (close ? Math.round(height * HEADROOM) : 0), right: 0, bottom: cardHeight + spacing.md + insets.bottom, left: 0 }),
    [topHeight, close, height, cardHeight, spacing.md, insets.bottom],
  );

  // --- La caméra ----------------------------------------------------------------
  const target = selected && known ? selected.id : null;
  const [turn, setTurn] = useState(0);
  const order = selected ? target && `${target}:${film?.scene ?? 'now'}:${turn}` : `all:${rides.map(({ id }) => id).join()}:${turn}`;
  // La carte s'ouvre déjà sur tout le gang (`frame`) : rien à lui demander.
  const told = useRef(selected ? null : order);
  useEffect(() => {
    if (freed || !order || told.current === order) return;
    told.current = order;
    if (target) map.current?.ride(target);
    else if (frame) map.current?.fit(frame, 1600);
  }, [freed, order, target, frame]);

  const recenter = () => {
    setTurn((before) => before + 1);
    setFreed(false);
  };
  const pick = (ride: StageRide | null) => {
    haptics.selection();
    setPicked(ride?.id ?? null);
    recenter();
    if (kind === 'live') stop();
    else play(filmFor(ride));
  };
  const boards = selected !== null && !flat && canBoard(selected.journey, realNow, film !== null);
  const board = () => {
    haptics.light();
    // La carte plonge vers lui pendant que le ciel la recouvre.
    map.current?.zoomBy(5);
    setAboard(true);
  };
  const touch = (id: ID) => {
    // Le premier toucher va le chercher, le suivant monte à bord.
    if (selected?.id === id && boards) board();
    else pick(findRide(rides, id));
  };
  const change = (vehicle: JourneyVehicle) => {
    const other = rides.find(({ journey }) => journey.vehicle === vehicle);
    if (other && other !== selected) pick(other);
  };
  const leaveBoard = () => {
    haptics.light();
    setAboard(false);
    recenter();
  };
  useBackCloses(aboard && moment !== null, leaveBoard);
  const replay = () => {
    recenter();
    play(filmFor(selected));
  };
  const step = (by: 1 | -1) => {
    const at = selected ? rides.indexOf(selected) : -1;
    pick(rides[(at + by + rides.length) % rides.length]);
  };
  const meet = async (journey: Journey) => {
    if (await openMapLink(meetPlaceUrl(journey))) haptics.light();
    else toast.show(t('journey.meet.failed'), { tone: 'danger' });
  };

  const phase = selected ? journeyPhase(selected.journey, realNow) : null;
  const onCamera = useCallback((_: unknown, { byUser }: { byUser: boolean }) => {
    if (byUser) setFreed(true);
  }, []);
  const views: MapButton[] = [];
  if (selected && rides.length > 1) views.push({ icon: 'people-outline', label: t('journey.map.all'), onPress: () => pick(null), testID: 'journey-all' });
  if (freed && !flat) views.push({ icon: 'locate', label: t('journey.map.back'), onPress: recenter, testID: 'journey-recenter' });
  const plays: MapButton[] = [];
  if (film) plays.push({ icon: 'refresh', label: t('journey.example.again'), onPress: replay, testID: 'journey-replay' });
  if (film && kind === 'live') plays.push({ icon: 'close', label: t('journey.preview.stop'), onPress: stop, testID: 'journey-stop-preview' });
  if (!film && phase === 'moving') plays.push({ icon: 'play-forward', label: t('journey.preview.action'), onPress: replay, testID: 'journey-preview' });

  // À bord, le film de l'exemple ou de l'aperçu reprend tout seul : on n'y attend pas à l'arrêt.
  const rerun = useRef(replay);
  useEffect(() => {
    rerun.current = replay;
  });
  const looping = aboard && kind !== 'live' && film?.over === true;
  useEffect(() => {
    if (!looping) return undefined;
    const timer = setTimeout(() => rerun.current(), 5000);
    return () => clearTimeout(timer);
  }, [looping]);

  // --- Les textes -----------------------------------------------------------------
  const moving = rides.filter(({ journey }) => journeyPhase(journey, realNow) === 'moving').length;
  const badge = t(kind === 'example' ? 'journey.example.badge' : 'journey.preview.badge');
  const zone = (selected ?? rides[0]).journey.from.timezone;
  const title = film ? t('journey.playing', { badge, time: formatTime(new Date(now).toISOString(), zone) }) : t(onMine ? 'journey.short' : 'journey.title');
  const about = kind === 'example' ? t('journey.example.note') : kind === 'preview' ? t('journey.preview.note') : film ? t('journey.preview.fast') : null;
  const caption = about ?? (moving > 0 ? tn('journey.count', moving) : selected ? rideHours(selected.journey) : tn('journey.trips', rides.length));

  const own = selected?.mine && actionsFor ? actionsFor(selected) : null;
  const canMeet = kind === 'live' && !film && selected && !selected.mine && (phase === 'moving' || phase === 'due' || phase === 'soon');
  const early = !film && (phase === 'planned' || phase === 'soon');
  const actions =
    own || canMeet || early || (film?.over && kind !== 'live') ? (
      <View style={[styles.actions, { gap: spacing.sm }]}>
        {early ? <Button title={t('journey.preview.action')} icon="play-forward" size="sm" onPress={replay} testID="journey-early-preview" /> : null}
        {film?.over && kind !== 'live' ? <Button title={t('journey.example.again')} icon="refresh" size="sm" onPress={replay} testID="journey-again" /> : null}
        {canMeet ? <Button title={t('journey.meet.action')} icon="navigate-outline" size="sm" variant="tonal" onPress={() => void meet(selected.journey)} testID="journey-meet" /> : null}
        {own}
      </View>
    ) : null;

  const drawn = selected ?? rides[0];
  const drawnPath = useMemo(() => journeyTrack(drawn.journey), [drawn.journey]);
  const drawnMoment = moment ?? momentOf(drawn.journey, drawnPath, skies.get(drawn.id), now);
  const sketch = (
    <SkyScene
      vehicle={drawn.journey.vehicle}
      sun={drawnMoment.sun}
      sky={drawnMoment.sky}
      rolling={hourOf(drawn.journey, now) === now && !film?.over}
      height={Math.max(260, height - cardHeight - insets.bottom)}
    />
  );
  const note =
    phase === 'arrived' && selected?.journey.arrivedAt
      ? t('journey.told', { time: formatTime(selected.journey.arrivedAt, selected.journey.to.timezone) })
      : t(flat ? 'journey.map.flat' : kind === 'example' ? 'journey.example.note' : 'journey.calculated');

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]} testID="journey-stage">
      <View style={StyleSheet.absoluteFill}>
        <MapBoundary fallback={sketch} onError={() => setFlat(true)}>
          <EarthMap
            ref={map}
            initial={initial}
            frame={selected ? undefined : frame}
            poster="plain"
            theme={night ? 'night' : 'day'}
            padding={padding}
            travellers={travellers}
            sceneId={target}
            clock={clock}
            clusterRadius={0}
            lean={false}
            relief
            decor={false}
            onTraveller={touch}
            resting={aboard}
            onCamera={onCamera}
            onReady={() => setReady(true)}
            onFallback={setFlat}
            fallback={sketch}
            style={styles.fill}
            testID="journey-map"
          />
        </MapBoundary>
      </View>
      <View style={[styles.floating, { right: spacing.md, top: topHeight + spacing.xs, gap: spacing.sm }]} pointerEvents="box-none">
        <MapButtons buttons={views} />
        <MapButtons buttons={plays} />
      </View>
      <View
        style={[styles.floating, { left: spacing.md, right: spacing.md, bottom: spacing.sm + insets.bottom }]}
        onLayout={(event) => setCardHeight(Math.round(event.nativeEvent.layout.height))}
        pointerEvents="box-none">
        {boards ? (
          <View style={[styles.board, { marginBottom: spacing.sm }]} pointerEvents="box-none">
            <Button title={t('journey.aboard.open')} icon="videocam" variant="accent" onPress={board} accessibilityLabel={t('journey.aboard.openA11y')} style={elevation(theme, 'md')} testID="journey-aboard" />
          </View>
        ) : null}
        <Animated.View key={selected?.id ?? 'all'} entering={FadeInDown.duration(200)}>
          {selected && moment ? (
            <RideCard ride={selected} now={now} moment={moment} way={known?.way ?? null} note={note} onStep={rides.length > 1 ? step : undefined} actions={actions} />
          ) : (
            <RideList rides={rides} now={now} onPick={(id) => pick(findRide(rides, id))} />
          )}
        </Animated.View>
      </View>
      <View
        style={[styles.top, { paddingTop: insets.top + spacing.sm, paddingBottom: spacing.xs, paddingHorizontal: spacing.lg, gap: spacing.sm }]}
        onLayout={(event) => setTopHeight(Math.round(event.nativeEvent.layout.height))}
        pointerEvents="box-none">
        <IconButton
          icon="chevron-back"
          size="lg"
          onPress={onBack}
          accessibilityLabel={t('common.back')}
          style={[elevation(theme, 'md'), { backgroundColor: colors.surface }]}
          testID="journey-back"
        />
        <View style={[styles.pill, elevation(theme, 'md'), { gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.xl, paddingLeft: spacing.lg, paddingRight: spacing.sm }]}>
          <View style={styles.flex} accessible accessibilityRole="header" accessibilityLabel={`${title}. ${caption}`}>
            <Text variant="headline" numberOfLines={1} maxFontSizeMultiplier={MOST_SCALE} testID="journey-title">
              {title}
            </Text>
            <Text variant="caption" weight="medium" tone="secondary" numberOfLines={1} maxFontSizeMultiplier={MOST_SCALE}>
              {caption}
            </Text>
          </View>
          {onMine ? <Button title={t('journey.mine.title')} icon="person-outline" size="sm" variant="tonal" onPress={onMine} testID="journey-mine" /> : null}
        </View>
      </View>
      {children}
      {aboard && selected && path && moment ? (
        <AboardView
          ride={selected}
          track={path}
          now={now}
          moment={moment}
          note={note}
          onVehicle={kind === 'example' ? change : undefined}
          onClose={leaveBoard}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1, minWidth: 0 },
  floating: { position: 'absolute' },
  board: { alignItems: 'center' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  pill: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
});
