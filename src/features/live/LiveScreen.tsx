import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { LiveNetwork } from '@/data/transport/liveNetworks';
import { formatDayLong } from '@/domain/dates';
import { haversineMeters, type GeoPoint } from '@/domain/itinerary';
import { ageOf, destinationOf, freshnessOf, kindsOf, linesAt, lookOf, placesNear, progressOf, samePlace, type LiveLine, type LonLat } from '@/domain/liveTransit';
import type { EarthPadding, EarthPin } from '@/earth/protocol';
import { EarthMap } from '@/features/earth/EarthMap';
import type { EarthMapHandle, EarthMapProps } from '@/features/earth/earthMapTypes';
import { MapBoundary } from '@/features/earth/MapBoundary';
import { MapButtons } from '@/features/earth/MapButtons';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { getCurrentPosition } from '@/services/places';
import { CategoryTiles, elevation, globeColors, IconButton, useSafeInsets, useTheme, useToast, type CategoryTileOption } from '@/ui';

import { IdleCard } from './IdleCard';
import { LineCard } from './LineCard';
import { LinesSheet } from './LinesSheet';
import { ageNote, FILTER_ICONS } from './liveDisplay';
import { cellOf, departures, drawnLines, drawnStops, earthVehicle, lineTraffic, nearestVehicle, shownVehicles, vehicleOfTrip, type Departure, type LiveFilter, type LiveFocus } from './liveMap';
import { LiveSketch } from './LiveSketch';
import { LiveStatus } from './LiveStatus';
import { StopCard } from './StopCard';
import { useLiveTransit, useNow, useStopBoard, useWatching } from './useLiveTransit';
import { VehicleCard } from './VehicleCard';

/** Jour ou nuit : gardé tant que l'app est ouverte ; `null` = comme le thème de l'app. */
const last: { night: boolean | null } = { night: null };

const TICK_MS = 15_000;
/** Un relevé plus vieux que ça se dit à l'écran. */
const OLD_SECONDS = 75;
const CITY = { zoom: 15.3, pitch: 58 };
const RIDE = { zoom: 16.3, pitch: 60 };
const NEAR_STOPS = { count: 6, metres: 900 };

const lonLat = ({ longitude, latitude }: GeoPoint): LonLat => [longitude, latitude];

interface LiveScreenProps {
  network: LiveNetwork;
  /** Le logement du voyage, s'il est placé dans cette ville. Il reste sur le téléphone. */
  lodging?: GeoPoint | null;
}

/** « En direct » : la ville en 3D et ses bus, trams et bateaux là où ils sont vraiment. */
export function LiveScreen({ network, lodging = null }: LiveScreenProps) {
  const theme = useTheme();
  const { colors, spacing, dark } = theme;
  const insets = useSafeInsets();
  const window = useWindowDimensions();
  const toast = useToast();
  const map = useRef<EarthMapHandle>(null);

  const { watching, offline } = useWatching();
  const { plan, fleet, gone, feedAt, receivedAt, failing } = useLiveTransit(network, watching);
  const now = useNow(TICK_MS, watching);

  const [filter, setFilter] = useState<LiveFilter>('all');
  // Du plus général au plus précis : la fiche montrée est la dernière remplie.
  const [lineId, setLineId] = useState<string | null>(null);
  const [stopIndex, setStopIndex] = useState<number | null>(null);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [here, setHere] = useState<GeoPoint | null>(null);
  const [night, setNight] = useState(last.night ?? dark);
  const [linesOpen, setLinesOpen] = useState(false);
  const [flat, setFlat] = useState(false);
  const [topHeight, setTopHeight] = useState(insets.top + 116);
  const [cardHeight, setCardHeight] = useState(120);
  const home = lodging ?? network.center;
  const [near, setNear] = useState(() => cellOf(lonLat(home)));

  // --- Ce que dit le réseau ---------------------------------------------------
  const waited = receivedAt === null ? 0 : Math.max(0, (now - receivedAt) / 1000);
  // L'âge des positions n'avance que par paliers : la carte n'est pas redessinée pour rien.
  const since = waited < 30 ? 0 : Math.floor(waited / 15) * 15;
  const clock = useMemo(() => ({ at: feedAt, since }), [feedAt, since]);
  const line = (lineId !== null && plan?.lineById.get(lineId)) || null;
  const stop = stopIndex !== null && plan ? plan.stops[stopIndex] : null;
  const present = vehicleId === null ? undefined : fleet.get(vehicleId);
  const vehicle = present ?? (vehicleId === null ? undefined : gone.get(vehicleId)) ?? null;
  const progress = vehicle && plan ? progressOf(plan, vehicle) : null;
  // « Votre arrêt » : cet endroit, même si l'on a touché l'arrêt de bus et que c'est un tram qui vient.
  const place = useMemo(() => (stop && plan ? samePlace(plan, stop.index) : []), [stop, plan]);
  const mineIndex = progress ? [...progress.way.stops.slice(Math.max(0, progress.next)), ...progress.way.stops].find((index) => place.includes(index)) : undefined;
  const mine = plan && mineIndex !== undefined ? plan.stops[mineIndex] : null;

  const focusLine = vehicle ? (vehicle.way ? vehicle.line : null) : line;
  const focusWay = vehicle?.way ?? null;
  const focus = useMemo<LiveFocus | null>(() => (focusLine ? { line: focusLine, way: focusWay } : null), [focusLine, focusWay]);
  const running = useMemo(() => shownVehicles(fleet, 'all', null, null, clock), [fleet, clock]);
  const vehicles = useMemo(
    () => (plan ? shownVehicles(fleet, filter, line, vehicleId, clock).map((one) => earthVehicle(plan, one, clock, ageNote)) : []),
    [plan, fleet, filter, line, vehicleId, clock],
  );
  const lines = useMemo(() => (plan ? drawnLines(plan, filter, focus, night) : []), [plan, filter, focus, night]);
  const stops = useMemo(() => (plan ? drawnStops(plan, filter, focus, near, [stopIndex]) : []), [plan, filter, focus, near, stopIndex]);

  // --- Prochains départs ------------------------------------------------------
  const quays = useMemo(() => {
    if (vehicleId !== null) return mine?.quays ?? null;
    return plan && place.length > 0 ? place.flatMap((index) => plan.stops[index].quays) : null;
  }, [vehicleId, mine, plan, place]);
  const board = useStopBoard(network, quays, watching, now);
  const nextOnes = useMemo(() => (plan && board.calls ? departures(plan, board.calls, board.now) : null), [plan, board.calls, board.now]);
  const passage = useMemo(() => {
    const trip = present?.report.tripId;
    return (trip && nextOnes?.flatMap(({ times }) => times).find((time) => time.tripId === trip)) || null;
  }, [nextOnes, present]);

  // --- Épingles : le logement, moi, mon arrêt -----------------------------------
  const pins = useMemo<EarthPin[]>(() => {
    const out: EarthPin[] = [];
    if (lodging) out.push({ id: 'home', lon: lodging.longitude, lat: lodging.latitude, color: globeColors.pins.mixed, icon: 'home', label: t('live.lodging'), weight: 1, range: 'always' });
    if (here) out.push({ id: 'me', lon: here.longitude, lat: here.latitude, color: globeColors.pins.step, icon: 'person', label: t('live.me'), weight: 2, range: 'always' });
    if (stop) out.push({ id: 'stop', lon: stop.lon, lat: stop.lat, color: globeColors.pins.city, icon: 'flag', weight: 3, range: 'always' });
    return out;
  }, [lodging, here, stop]);

  // --- Gestes -----------------------------------------------------------------
  const ride = useCallback((id: string) => {
    haptics.light();
    setVehicleId(id);
    setFollowing(true);
    const zoom = map.current?.camera()?.zoom ?? 0;
    map.current?.follow(id, { zoom: Math.max(RIDE.zoom, Math.min(zoom, 17.4)), pitch: RIDE.pitch });
  }, []);
  const leave = useCallback(() => {
    setVehicleId(null);
    setFollowing(false);
    map.current?.follow(null);
  }, []);

  const pickVehicle = (id: string) => {
    if (id !== vehicleId) ride(id);
    // Toucher la carte arrête le suivi : il reprend si l'on touche le véhicule qu'on suivait déjà.
    else follow();
  };
  const follow = () => {
    if (vehicleId === null || !present) return;
    setFollowing(true);
    map.current?.follow(vehicleId, RIDE);
  };
  const keepFollowing = () => {
    if (following && vehicleId !== null) map.current?.follow(vehicleId);
  };

  const showStop = (index: number) => {
    if (!plan) return;
    leave();
    setStopIndex(index);
    const { lon, lat } = plan.stops[index];
    map.current?.fly({ lon, lat, zoom: Math.max(16, map.current.camera()?.zoom ?? 0), pitch: CITY.pitch }, { ms: 900 });
  };
  /** Un arrêt touché sur la carte : « mon arrêt » si le véhicule choisi y va encore, sinon ses départs. */
  const pressStop = (id: string) => {
    if (!plan) return;
    const index = Number(id);
    haptics.selection();
    if (progress && progress.next >= 0 && samePlace(plan, index).some((one) => progress.way.stops.includes(one, progress.next))) {
      setStopIndex(index);
      keepFollowing();
      return;
    }
    if (vehicleId !== null) leave();
    setStopIndex(index);
    // Sa fiche couvre le bas de la carte : l'arrêt touché vient au milieu de ce qui reste visible.
    const at = map.current?.camera();
    const { lon, lat } = plan.stops[index];
    if (at) map.current?.fly({ ...at, lon, lat }, { ms: 700 });
  };
  const pickDeparture = (departure: Departure) => {
    const found = departure.times.map((time) => vehicleOfTrip(fleet, time.tripId)).find((one) => one !== null);
    if (found) ride(found.id);
  };

  const pickLine = (picked: LiveLine) => {
    leave();
    setLinesOpen(false);
    setStopIndex(null);
    setLineId(picked.id);
    const points = picked.ways.slice(0, 4).flatMap((way) => way.stops.map((index): [number, number] => [plan!.stops[index].lon, plan!.stops[index].lat]));
    map.current?.fit({ points, maxZoom: 14.8, pitch: 34 }, 1300);
  };
  const pickFilter = (next: LiveFilter) => {
    setFilter(next);
    setLineId(null);
    if (vehicle && next !== 'all' && vehicle.line?.kind !== next) leave();
  };

  /** Toucher le vide referme la fiche du dessus. */
  const pressGround = () => {
    if (vehicleId !== null) leave();
    else if (stopIndex !== null) setStopIndex(null);
    else setLineId(null);
  };

  const zoomBy = (factor: number) => {
    const at = map.current?.camera();
    if (following && vehicleId !== null && at) map.current?.follow(vehicleId, { zoom: Math.max(12, Math.min(18.2, at.zoom + Math.log2(factor))), pitch: at.pitch });
    else map.current?.zoomBy(factor);
  };
  const goHome = () => {
    if (following) leave();
    map.current?.fly({ lon: home.longitude, lat: home.latitude, ...CITY }, { ms: 1400 });
  };
  const locate = async () => {
    const found = await getCurrentPosition();
    if (found.status !== 'ok') return toast.show(t('live.noPosition'), { tone: 'danger' });
    if (haversineMeters(found.point, network.center) > network.radiusKm * 1000) return toast.show(t('live.farAway', { city: network.city }));
    setHere(found.point);
    if (vehicleId !== null) leave();
    map.current?.fly({ lon: found.point.longitude, lat: found.point.latitude, zoom: 16.2, pitch: CITY.pitch }, { ms: 1400 });
  };
  const toggleNight = () => {
    last.night = !night;
    setNight(!night);
  };

  const onCamera = useCallback<NonNullable<EarthMapProps['onCamera']>>((camera, { settled, byUser }) => {
    if (byUser) setFollowing(false);
    if (!settled || camera.zoom < 13.5) return;
    const next = cellOf([camera.lon, camera.lat]);
    setNear((before) => (before[0] === next[0] && before[1] === next[1] ? before : next));
  }, []);

  // --- Mots -------------------------------------------------------------------
  const live = !offline && feedAt !== null && !failing && waited < OLD_SECONDS;
  let status = t('live.connecting');
  if (feedAt === null) status = offline ? t('live.offline') : failing ? t('live.silent') : status;
  else if (!live) status = t('live.since', { time: waited < 90 ? `${Math.round(waited / 15) * 15} s` : t('live.minutes', { count: Math.round(waited / 60) }) });
  else status = running.length > 0 ? tn('live.running', running.length) : t('live.nothing');

  const base = here ?? lodging;
  const nearby = useMemo(() => (plan ? placesNear(plan, base ? lonLat(base) : near, NEAR_STOPS.count, NEAR_STOPS.metres) : []), [plan, base, near]);
  const closest = useMemo(() => {
    const found = plan && nearestVehicle(shownVehicles(fleet, filter, null, null, clock), base ? lonLat(base) : near);
    return found ? { id: found.vehicle.id, line: lookOf(found.vehicle.line, found.vehicle.report.routeId), to: destinationOf(plan, found.vehicle), metres: found.metres } : null;
  }, [plan, fleet, filter, clock, base, near]);
  const tiles = useMemo<CategoryTileOption<LiveFilter>[]>(
    () => (['all', ...(plan ? kindsOf(plan) : [])] as const).map((value) => ({ value, label: t(`live.filters.${value}`), icon: FILTER_ICONS[value], testID: `live-filter-${value}` })),
    [plan],
  );
  const info = useMemo(
    () => ({
      title: t('live.cityTitle', { city: network.city }),
      lines: [
        t('live.help', { brand: network.brand }),
        t('live.helpTouch'),
        t('live.helpPrivate'),
        ...(plan ? [t('live.helpSource', { credit: network.credit, date: formatDayLong(plan.date) })] : []),
      ],
    }),
    [network, plan],
  );

  // --- Place ------------------------------------------------------------------
  const padding = useMemo<EarthPadding>(() => ({ top: topHeight, right: 0, bottom: cardHeight + spacing.lg + insets.bottom, left: 0 }), [topHeight, cardHeight, spacing.lg, insets.bottom]);
  const onTopLayout = useCallback((event: LayoutChangeEvent) => setTopHeight(Math.round(event.nativeEvent.layout.height)), []);
  const onCardLayout = useCallback((event: LayoutChangeEvent) => setCardHeight(Math.round(event.nativeEvent.layout.height)), []);

  let card = <IdleCard place={t(here ? 'live.nearMe' : lodging ? 'live.nearLodging' : 'live.nearHere')} near={nearby} ride={closest} info={info} onStop={showStop} onRide={ride} />;
  let shown = 'idle';
  if (plan && vehicle) {
    shown = `vehicle-${vehicle.id}`;
    const age = ageOf(vehicle.report, feedAt, since);
    card = (
      <VehicleCard
        plan={plan}
        vehicle={vehicle}
        age={age}
        present={!!present && freshnessOf(age) !== null}
        mine={mine}
        time={passage}
        timezone={network.timezone}
        following={following && !!present}
        canFollow={!!present && !flat}
        onFollow={follow}
        onStop={(index) => setStopIndex(index === mineIndex ? null : index)}
        onClose={leave}
      />
    );
  } else if (plan && stop) {
    shown = `stop-${stop.index}`;
    card = (
      <StopCard
        stop={stop}
        lines={plan.lines.filter((one) => place.some((index) => linesAt(plan, index).includes(one)))}
        departures={nextOnes}
        failing={board.failing || offline}
        timezone={network.timezone}
        maxHeight={Math.round(Math.min(300, window.height * 0.32))}
        onMap={(tripId) => vehicleOfTrip(fleet, tripId) !== null}
        onPick={pickDeparture}
        onLine={pickLine}
        onClose={() => setStopIndex(null)}
      />
    );
  } else if (plan && line) {
    shown = `line-${line.id}`;
    card = <LineCard line={line} traffic={lineTraffic(plan, running, line, near)} onPick={ride} onClose={() => setLineId(null)} />;
  }

  const sketch = (
    <LiveSketch
      center={here ?? home}
      lines={lines}
      stops={stops}
      vehicles={vehicles}
      vehicleId={vehicleId}
      padding={padding}
      onVehicle={(id) => setVehicleId(id)}
      onStop={pressStop}
      style={StyleSheet.absoluteFill}
    />
  );

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]} testID="live-screen">
      <MapBoundary fallback={sketch}>
        <EarthMap
          ref={map}
          initial={{ lon: home.longitude, lat: home.latitude, ...CITY }}
          poster="plain"
          theme={night ? 'night' : 'day'}
          padding={padding}
          pins={pins}
          clusterRadius={0}
          lines={lines}
          stops={stops}
          vehicles={vehicles}
          vehicleId={present ? vehicleId : null}
          onVehicle={pickVehicle}
          onStop={pressStop}
          onPress={pressGround}
          onCamera={onCamera}
          onFallback={setFlat}
          fallback={sketch}
          style={StyleSheet.absoluteFill}
          testID="live-map"
        />
      </MapBoundary>
      {flat ? null : (
        <View style={[styles.tools, { right: spacing.md, top: topHeight + spacing.xs, gap: spacing.sm }]} pointerEvents="box-none">
          <MapButtons
            buttons={[
              { icon: 'add', label: t('live.zoomIn'), onPress: () => zoomBy(2), testID: 'live-zoom-in' },
              { icon: 'remove', label: t('live.zoomOut'), onPress: () => zoomBy(1 / 2), testID: 'live-zoom-out' },
              { icon: lodging ? 'home-outline' : 'business-outline', label: t(lodging ? 'live.home' : 'live.center'), onPress: goHome, testID: 'live-home' },
            ]}
          />
          <MapButtons
            buttons={[
              { icon: 'locate', label: t('live.locate'), onPress: () => void locate(), testID: 'live-locate' },
              { icon: night ? 'sunny' : 'moon', label: t(night ? 'live.toDay' : 'live.toNight'), onPress: toggleNight, testID: 'live-night' },
            ]}
          />
        </View>
      )}
      <View style={[styles.card, { left: spacing.md, right: spacing.md, bottom: spacing.sm + insets.bottom }]} onLayout={onCardLayout} pointerEvents="box-none">
        <Animated.View key={shown} entering={FadeInDown.duration(200)}>
          {card}
        </Animated.View>
      </View>
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.lg }]} onLayout={onTopLayout} pointerEvents="box-none">
        <View style={[styles.row, { gap: spacing.sm }]} pointerEvents="box-none">
          <IconButton
            icon="chevron-back"
            size="lg"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            accessibilityLabel={t('common.back')}
            style={[elevation(theme, 'md'), { backgroundColor: colors.surface }]}
            testID="live-back"
          />
          <LiveStatus network={network} status={status} live={live} onLines={plan ? () => setLinesOpen(true) : undefined} />
        </View>
        <View style={{ paddingVertical: spacing.sm }}>
          <CategoryTiles options={tiles} value={filter} onChange={pickFilter} accessibilityLabel={t('live.filtersLabel')} testID="live-filters" />
        </View>
      </View>
      {plan ? <LinesSheet visible={linesOpen} plan={plan} fleet={fleet} onPick={pickLine} onClose={() => setLinesOpen(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { flexDirection: 'row', alignItems: 'center' },
  tools: { position: 'absolute' },
  card: { position: 'absolute' },
});
