import { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';

import { tellsDepartures, type LiveNetwork } from '@/data/transport/liveNetworks';
import { formatDayLong, todayISO } from '@/domain/dates';
import type { GeoPoint } from '@/domain/itinerary';
import { ageOf, destinationOf, freshnessOf, isPlanOver, kindsOf, linesHere, lookOf, placesNear, progressOf, samePlace, type LiveKind, type LiveLine, type LonLat } from '@/domain/liveTransit';
import type { EarthPin } from '@/earth/protocol';
import { EarthMap } from '@/features/earth/EarthMap';
import type { EarthMapHandle, EarthMapProps } from '@/features/earth/earthMapTypes';
import { MapBoundary } from '@/features/earth/MapBoundary';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { CategoryTiles, globeColors, type CategoryTileOption } from '@/ui';

import { IdleCard } from './IdleCard';
import { LineCard } from './LineCard';
import { LinesSheet } from './LinesSheet';
import { ageNote, FILTER_ICONS } from './liveDisplay';
import { cellOf, departures, drawnLines, drawnStops, earthVehicle, linePoints, lineTraffic, nearestVehicle, shownVehicles, vehicleOfTrip, type Departure, type LiveFilter, type LiveFocus } from './liveMap';
import { LiveSketch } from './LiveSketch';
import { LiveStatus } from './LiveStatus';
import { StopCard } from './StopCard';
import { TransitFrame } from './TransitFrame';
import { useLiveTransit, useNow, useStopBoard, useWatching } from './useLiveTransit';
import { useTransitStage } from './useTransitStage';
import { VehicleCard } from './VehicleCard';

const TICK_MS = 15_000;
/** Un relevé plus vieux que ça se dit à l'écran (à Brest, un relevé normal attend jusqu'à une minute et quart). */
const OLD_SECONDS = 110;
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
  const window = useWindowDimensions();
  const map = useRef<EarthMapHandle>(null);
  const stage = useTransitStage(network);
  const { night, flat, padding, here } = stage;

  const { watching, looking, offline } = useWatching();
  const { plan, fleet, gone, feedAt, receivedAt, failing } = useLiveTransit(network, watching);
  // Sans réseau aussi, l'heure tourne : ce qu'on montre vieillit.
  const now = useNow(TICK_MS, looking);

  const [filter, setFilter] = useState<LiveFilter>('all');
  // Du plus général au plus précis : la fiche montrée est la dernière remplie.
  const [lineId, setLineId] = useState<string | null>(null);
  const [stopIndex, setStopIndex] = useState<number | null>(null);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [linesOpen, setLinesOpen] = useState(false);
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
  // Sa suite, seulement si l'on sait où il va.
  const progress = vehicle?.sure && plan ? progressOf(plan, vehicle) : null;
  // « Votre arrêt » : cet endroit, même si l'on a touché l'arrêt de bus et que c'est un tram qui vient.
  const place = useMemo(() => (stop && plan ? samePlace(plan, stop.index) : []), [stop, plan]);
  const mineIndex = progress ? [...progress.way.stops.slice(Math.max(0, progress.next)), ...progress.way.stops].find((index) => place.includes(index)) : undefined;
  const mine = plan && mineIndex !== undefined ? plan.stops[mineIndex] : null;

  const focusLine = vehicle ? (vehicle.way ? vehicle.line : null) : line;
  const focusWay = (vehicle?.sure && vehicle.way) || null;
  const focus = useMemo<LiveFocus | null>(() => (focusLine ? { line: focusLine, way: focusWay } : null), [focusLine, focusWay]);
  const onRoad = useMemo(() => shownVehicles(fleet, 'all', null, null, clock), [fleet, clock]);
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
  const board = useStopBoard(network, plan, quays, watching, now);
  const running = network.times && !network.planner ? fleet : null;
  const nextOnes = useMemo(() => (plan && board.calls ? departures(plan, board.calls, board.now, running) : null), [plan, board.calls, board.now, running]);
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

  /** Trouvé dans la liste : le filtre de la carte ne doit pas le cacher. */
  const unfilter = (kinds: readonly LiveKind[]) => {
    if (filter !== 'all' && !kinds.includes(filter)) setFilter('all');
  };
  const findStop = (index: number) => {
    if (!plan) return;
    setLinesOpen(false);
    setLineId(null);
    unfilter(linesHere(plan, index).map(({ kind }) => kind));
    showStop(index);
  };
  const pickLine = (picked: LiveLine) => {
    if (!plan) return;
    unfilter([picked.kind]);
    leave();
    setLinesOpen(false);
    setStopIndex(null);
    setLineId(picked.id);
    map.current?.fit({ points: linePoints(plan, picked, 4), maxZoom: 14.8, pitch: 34 }, 1300);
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
    const me = await stage.locate();
    if (!me) return;
    if (vehicleId !== null) leave();
    map.current?.fly({ lon: me.longitude, lat: me.latitude, zoom: 16.2, pitch: CITY.pitch }, { ms: 1400 });
  };

  const onCamera = useCallback<NonNullable<EarthMapProps['onCamera']>>((camera, { settled, byUser }) => {
    if (byUser) setFollowing(false);
    if (!settled || camera.zoom < 13.5) return;
    const next = cellOf([camera.lon, camera.lat]);
    setNear((before) => (before[0] === next[0] && before[1] === next[1] ? before : next));
  }, []);

  // --- Mots -------------------------------------------------------------------
  const live = !offline && receivedAt !== null && !failing && waited < OLD_SECONDS;
  let status = t('live.connecting');
  if (receivedAt === null) status = offline ? t('live.offline') : failing ? t('live.silent') : status;
  else if (!live) status = t('live.since', { time: waited < 90 ? `${Math.max(15, Math.round(waited / 15) * 15)} s` : t('live.minutes', { count: Math.round(waited / 60) }) });
  // Le réseau n'est nommé que quand il parle : sinon, toute la place va à ce qui ne va pas.
  else status = t('live.network', { status: onRoad.length > 0 ? tn('live.running', onRoad.length) : t('live.nothing'), brand: network.brand });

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
  // Le plan est rangé avec l'app : passé son dernier jour, des lignes ont pu changer de numéro ou de rue.
  const notice = plan && isPlanOver(plan, todayISO(new Date(now), network.timezone)) ? t('live.oldPlan', { date: formatDayLong(plan.until!) }) : null;
  const info = useMemo(
    () => ({
      title: t('live.cityTitle', { city: network.city }),
      lines: [
        t(network.dated ? 'live.help' : 'live.helpUndated', { brand: network.brand }),
        ...(network.silent?.includes('metro') ? [t('live.noMetro', { brand: network.brand })] : []),
        t(tellsDepartures(network) ? 'live.helpTouch' : 'live.helpTouchOnly'),
        t('live.helpPrivate'),
        ...(plan ? [t('live.helpSource', { credit: network.credit, licence: network.licence, date: formatDayLong(plan.date) })] : []),
      ],
    }),
    [network, plan],
  );

  // --- Fiches -----------------------------------------------------------------
  let card = <IdleCard place={t(here ? 'live.nearMe' : lodging ? 'live.nearLodging' : 'live.nearHere')} near={nearby} ride={closest} notice={notice} info={info} onStop={showStop} onRide={ride} />;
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
        lines={linesHere(plan, stop.index)}
        departures={nextOnes}
        untold={!tellsDepartures(network)}
        failing={board.failing || offline}
        brand={network.brand}
        silentMetro={!!network.silent?.includes('metro') && linesHere(plan, stop.index).some(({ kind }) => kind === 'metro')}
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
    card = <LineCard line={line} traffic={lineTraffic(plan, onRoad, line, near)} onPick={ride} onClose={() => setLineId(null)} />;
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
    <TransitFrame
      stage={stage}
      onZoom={zoomBy}
      onHome={goHome}
      hasLodging={lodging !== null}
      onLocate={() => void locate()}
      status={<LiveStatus city={network.city} title={t('live.cityTitle', { city: network.city })} status={status} live={live} onLines={plan ? () => setLinesOpen(true) : undefined} />}
      filters={<CategoryTiles options={tiles} value={filter} onChange={pickFilter} accessibilityLabel={t('live.filtersLabel')} testID="live-filters" />}
      card={card}
      shown={shown}
      testID="live-screen"
      map={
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
            onFallback={stage.setFlat}
            fallback={sketch}
            style={StyleSheet.absoluteFill}
            testID="live-map"
          />
        </MapBoundary>
      }>
      {plan ? <LinesSheet visible={linesOpen} plan={plan} vehicles={onRoad} onPick={pickLine} onStop={findStop} onClose={() => setLinesOpen(false)} /> : null}
    </TransitFrame>
  );
}
