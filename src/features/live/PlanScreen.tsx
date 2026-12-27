import { useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';

import type { PlanNetwork } from '@/data/transport/planNetworks';
import { formatDayLong } from '@/domain/dates';
import type { GeoPoint } from '@/domain/itinerary';
import { branchesOf, kindsOf, linesHere, mainWays, placesNear, samePlace, type LiveKind, type LiveLine, type LiveStop, type LonLat } from '@/domain/liveTransit';
import type { EarthPin } from '@/earth/protocol';
import { EarthMap } from '@/features/earth/EarthMap';
import type { EarthMapHandle } from '@/features/earth/earthMapTypes';
import { MapBoundary } from '@/features/earth/MapBoundary';
import { GoThereSheet } from '@/features/itinerary/GoThereSheet';
import { t, tn } from '@/i18n';
import { haptics } from '@/services/haptics';
import { CategoryTiles, globeColors, type CategoryTileOption } from '@/ui';

import { LinesSheet } from './LinesSheet';
import { FILTER_ICONS, groupLabel } from './liveDisplay';
import { drawnLines, drawnStops, linePoints, touchedLine, type LiveFilter } from './liveMap';
import { LiveSketch } from './LiveSketch';
import { LiveStatus } from './LiveStatus';
import { PlanIdleCard } from './PlanIdleCard';
import { PlanLineCard } from './PlanLineCard';
import { PlanStopCard } from './PlanStopCard';
import { TransitFrame } from './TransitFrame';
import { useCityPlan, useWatching } from './useLiveTransit';
import { useTransitStage } from './useTransitStage';

/** On ouvre assez haut pour voir les lignes se croiser, assez penché pour garder la ville en relief. */
const CITY = { zoom: 14.6, pitch: 58 };
const NEAR = { zoom: 14.8, pitch: 56 };
const STOP = { zoom: 15.6, pitch: 58 };
const NEAR_STOPS = { count: 6, metres: 1200 };

const lonLat = ({ longitude, latitude }: GeoPoint): LonLat => [longitude, latitude];

interface PlanScreenProps {
  network: PlanNetwork;
  /** Le logement du voyage, s'il est placé dans cette ville. Il reste sur le téléphone. */
  lodging?: GeoPoint | null;
}

/** « Plan des lignes » : les métros, trams et bateaux d'une ville sur la Terre en 3D, sans leurs véhicules. */
export function PlanScreen({ network, lodging = null }: PlanScreenProps) {
  const window = useWindowDimensions();
  const map = useRef<EarthMapHandle>(null);
  const stage = useTransitStage(network);
  const { night, padding, here } = stage;
  const { watching, offline } = useWatching();
  const { plan, failing } = useCityPlan(network, watching);

  const [filter, setFilter] = useState<LiveFilter>('all');
  const [lineId, setLineId] = useState<string | null>(null);
  const [branch, setBranch] = useState(0);
  /** L'arrêt regardé : sur la ligne choisie, ou seul. */
  const [stopIndex, setStopIndex] = useState<number | null>(null);
  /** L'arrêt dont la fiche a mené à cette ligne : on y revient en la refermant. */
  const [origin, setOrigin] = useState<number | null>(null);
  const [linesOpen, setLinesOpen] = useState(false);
  const [goal, setGoal] = useState<LiveStop | null>(null);

  const home = lodging ?? network.center;
  const base = here ?? lodging;
  const line = (lineId !== null && plan?.lineById.get(lineId)) || null;
  const stop = stopIndex !== null && plan ? plan.stops[stopIndex] : null;

  // --- Ce que montre la carte ---------------------------------------------------
  const focus = useMemo(() => (line ? { line, way: null } : null), [line]);
  const listed = useMemo(() => (plan ? plan.lines.filter((one) => filter === 'all' || one.kind === filter) : []), [plan, filter]);
  const lines = useMemo(() => (plan ? drawnLines(plan, filter, focus, night, true) : []), [plan, filter, focus, night]);
  const stops = useMemo(() => (plan ? drawnStops(plan, filter, focus, lonLat(home), [stopIndex]) : []), [plan, filter, focus, home, stopIndex]);
  const pins = useMemo<EarthPin[]>(() => {
    const out: EarthPin[] = [];
    if (lodging) out.push({ id: 'home', lon: lodging.longitude, lat: lodging.latitude, color: globeColors.pins.mixed, icon: 'home', label: t('live.lodging'), weight: 1, range: 'always' });
    if (here) out.push({ id: 'me', lon: here.longitude, lat: here.latitude, color: globeColors.pins.step, icon: 'person', label: t('live.me'), weight: 2, range: 'always' });
    if (stop) out.push({ id: 'stop', lon: stop.lon, lat: stop.lat, color: globeColors.pins.city, icon: 'flag', weight: 3, range: 'always' });
    return out;
  }, [lodging, here, stop]);

  // --- Gestes -------------------------------------------------------------------
  const flyTo = ({ lon, lat }: { lon: number; lat: number }, { zoom, pitch }: { zoom: number; pitch: number }, ms: number) =>
    map.current?.fly({ lon, lat, zoom: Math.max(zoom, map.current.camera()?.zoom ?? 0), pitch }, { ms });

  const showLine = (picked: LiveLine, from: number | null) => {
    if (!plan) return;
    setLinesOpen(false);
    unfilter([picked.kind]);
    setLineId(picked.id);
    setOrigin(from);
    // Venu d'un arrêt : il reste marqué sur la ligne, dans la branche qui y passe.
    const place = from === null ? [] : samePlace(plan, from);
    const ways = branchesOf(picked);
    const mine = ways.findIndex((way) => place.some((index) => way.stops.includes(index)));
    setBranch(Math.max(0, mine));
    setStopIndex(place.find((index) => ways[mine]?.stops.includes(index)) ?? null);
    map.current?.fit({ points: linePoints(plan, picked, 6), maxZoom: 14.8, pitch: 40 }, 1300);
  };
  const showStop = (index: number, far: boolean) => {
    if (!plan) return;
    setStopIndex(index);
    if (far) flyTo(plan.stops[index], STOP, 1100);
  };
  /** Trouvé dans la liste : le filtre de la carte ne doit pas le cacher. */
  const unfilter = (kinds: readonly LiveKind[]) => {
    if (filter !== 'all' && !kinds.includes(filter)) setFilter('all');
  };
  const findStop = (index: number) => {
    if (!plan) return;
    setLinesOpen(false);
    setLineId(null);
    setOrigin(null);
    unfilter(linesHere(plan, index).map(({ kind }) => kind));
    showStop(index, true);
  };
  /** Un arrêt touché sur la carte : marqué sur la ligne choisie s'il en fait partie, sinon sa fiche. */
  const pressStop = (id: string) => {
    if (!plan) return;
    const index = Number(id);
    haptics.selection();
    const place = samePlace(plan, index);
    const ways = line ? branchesOf(line) : [];
    const mine = [ways[branch], ...ways].find((way) => way?.stops.some((one) => place.includes(one)));
    if (mine) {
      setBranch(ways.indexOf(mine));
      setStopIndex(mine.stops.find((one) => place.includes(one)) ?? index);
      return;
    }
    setLineId(null);
    setOrigin(null);
    setStopIndex(index);
  };
  /** Toucher la carte : la ligne sous le doigt, sinon on referme la fiche. */
  const pressMap = ({ lon, lat, zoom }: { lon: number; lat: number; zoom: number }) => {
    const touched = touchedLine(listed, { lon, lat, zoom }, line);
    if (touched && touched !== line) {
      haptics.selection();
      showLine(touched, null);
    } else if (!touched) closeCard();
  };
  const closeCard = () => {
    setLineId(null);
    setStopIndex(line ? origin : null);
    setOrigin(null);
  };
  const pickFilter = (next: LiveFilter) => {
    setFilter(next);
    if (line && next !== 'all' && line.kind !== next) setLineId(null);
  };
  const goHome = () => flyTo({ lon: home.longitude, lat: home.latitude }, { zoom: 0, pitch: CITY.pitch }, 1400);
  const locate = async () => {
    const me = await stage.locate();
    if (me) flyTo({ lon: me.longitude, lat: me.latitude }, NEAR, 1400);
  };

  // --- Mots ---------------------------------------------------------------------
  const status = plan ? tn('linePlan.status', plan.lines.length) : t(offline ? 'linePlan.offline' : failing ? 'linePlan.silent' : 'linePlan.loading');
  const tiles = useMemo<CategoryTileOption<LiveFilter>[]>(() => {
    // Un seul genre de transport : rien à trier.
    if (!plan || kindsOf(plan).length < 2) return [];
    return (['all', ...kindsOf(plan)] as const).map((value) => ({ value, label: value === 'all' ? t('live.filters.all') : groupLabel(plan, value), icon: FILTER_ICONS[value], testID: `live-filter-${value}` }));
  }, [plan]);
  const near = useMemo(
    () => (plan && base ? { place: t(here ? 'live.nearMe' : 'live.nearLodging'), stops: placesNear(plan, lonLat(base), NEAR_STOPS.count, NEAR_STOPS.metres) } : null),
    [plan, base, here],
  );
  const info = useMemo(
    () => ({
      title: t('linePlan.title'),
      lines: [t('linePlan.help', { city: network.city }), t('linePlan.helpBus'), t('linePlan.helpTouch'), ...(plan ? [t('linePlan.helpSource', { date: formatDayLong(plan.date) })] : [])],
    }),
    [network, plan],
  );

  // --- Fiches -------------------------------------------------------------------
  let card = <PlanIdleCard plan={plan} lines={listed} near={near} info={info} onLine={(one) => showLine(one, null)} onStop={(index) => showStop(index, true)} />;
  let shown = 'idle';
  if (plan && line) {
    shown = `line-${line.id}`;
    card = (
      <PlanLineCard
        plan={plan}
        line={line}
        branch={branch}
        stop={stop}
        onBranch={(next) => {
          setBranch(next);
          setStopIndex(null);
        }}
        onStop={(index) => showStop(index, true)}
        onLine={(one) => showLine(one, stopIndex)}
        onGo={setGoal}
        onClose={closeCard}
      />
    );
  } else if (plan && stop) {
    shown = `stop-${stop.index}`;
    card = <PlanStopCard plan={plan} stop={stop} maxHeight={Math.round(Math.min(230, window.height * 0.28))} onLine={(one) => showLine(one, stop.index)} onGo={setGoal} onClose={closeCard} />;
  }

  const sketch = (
    <LiveSketch
      center={stop ? { latitude: stop.lat, longitude: stop.lon } : (base ?? network.center)}
      wide
      lines={lines}
      stops={stops}
      vehicles={[]}
      vehicleId={null}
      padding={padding}
      onStop={pressStop}
      onLine={(id) => {
        const touched = listed.find((one) => mainWays(one).some((way) => id === way.id || id.startsWith(`${way.id}+`)));
        if (touched) showLine(touched, null);
      }}
      style={StyleSheet.absoluteFill}
    />
  );

  return (
    <TransitFrame
      stage={stage}
      onZoom={(factor) => map.current?.zoomBy(factor)}
      onHome={goHome}
      hasLodging={lodging !== null}
      onLocate={() => void locate()}
      status={<LiveStatus city={network.city} status={status} onLines={plan ? () => setLinesOpen(true) : undefined} />}
      filters={tiles.length > 0 ? <CategoryTiles options={tiles} value={filter} onChange={pickFilter} accessibilityLabel={t('live.filtersLabel')} testID="live-filters" /> : null}
      card={card}
      shown={shown}
      testID="plan-screen"
      map={
        <MapBoundary fallback={sketch}>
          <EarthMap
            ref={map}
            initial={{ lon: home.longitude, lat: home.latitude, ...(lodging ? NEAR : CITY) }}
            poster="plain"
            theme={night ? 'night' : 'day'}
            padding={padding}
            pins={pins}
            clusterRadius={0}
            lines={lines}
            stops={stops}
            onStop={pressStop}
            onPress={pressMap}
            onFallback={stage.setFlat}
            fallback={sketch}
            style={StyleSheet.absoluteFill}
            testID="live-map"
          />
        </MapBoundary>
      }>
      {plan ? <LinesSheet visible={linesOpen} plan={plan} onPick={(one) => showLine(one, null)} onStop={findStop} onClose={() => setLinesOpen(false)} /> : null}
      <GoThereSheet
        visible={goal !== null}
        onClose={() => setGoal(null)}
        targets={goal ? [{ key: 'start', label: goal.name, name: goal.name, point: { latitude: goal.lat, longitude: goal.lon } }] : []}
      />
    </TransitFrame>
  );
}
