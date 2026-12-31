import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type ViewStyle,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import {
  angularDistance,
  buildGlobeLayer,
  cameraForPins,
  clampCamera,
  clusterPins,
  routePath,
  type GlobePoint,
  distanceRings,
  dragCamera,
  flyCamera,
  inGlobeZones,
  kmPerPixel,
  landPaths,
  linePaths,
  placePins,
  unprojectPoint,
  type GlobeCamera,
  type GlobeLayer,
  type GlobeViewport,
  type GlobeWorldData,
  type PinCluster,
} from '@/domain/globe';
import { t, tn } from '@/i18n';
import { globeColors, Icon, Text, useTheme } from '@/ui';

import { GlobeSky } from './GlobeSky';
import type { GlobeMarker } from './globeData';
import { useGlobeWorld } from './useGlobeWorld';

/** Dès ce zoom, les contours fins remplacent les contours grossiers. */
const HIGH_ZOOM = 2.4;
/** Dès ce zoom, et là où ils existent (l'Europe), les contours les plus fins : petites îles, côtes justes. */
const FINE_ZOOM = 12;
/** On les prépare un peu avant d'en avoir besoin. */
const FINE_READY_ZOOM = 5;
/** Trop près, les côtes dessinées ne sont plus assez précises : elles s'effacent entre ces deux zooms. */
const HIGH_FADE = [60, 170] as const;
const FINE_FADE = [350, 900] as const;
/** Dès ce zoom, on voit les lieux (monuments, musées…) à la place des villes. */
export const NEAR_ZOOM = 170;
const CLUSTER_RADIUS = 36;
const MAX_PINS = 70;
const MAX_LABELS = 7;
/** Tour complet en une minute tant que personne n'a touché le globe. */
const SPIN_DEG_PER_MS = 360 / 60000;
const KM_PER_DEGREE = 111.19;

export interface GlobeViewHandle {
  flyTo: (camera: GlobeCamera, ms?: number) => void;
  zoomBy: (factor: number) => void;
  getCamera: () => GlobeCamera;
  getViewport: () => GlobeViewport | null;
}

interface GlobeViewProps {
  initial: GlobeCamera;
  /** Épingles vues de loin (villes, idées). */
  far: readonly GlobeMarker[];
  /** Épingles vues de près (lieux) ; elles remplacent alors les villes. */
  near: readonly GlobeMarker[];
  selectedId: string | null;
  onPressMarker: (marker: GlobeMarker) => void;
  onPressBackground: () => void;
  /** Prévenu quand on passe de « loin » à « près » et inversement. */
  onNearChange?: (near: boolean) => void;
  /** De près : la ville du catalogue autour de laquelle on se trouve (`null` s'il n'y en a pas). */
  onCityChange?: (city: GlobeMarker | null) => void;
  /** Le globe tourne tout seul tant qu'on n'y a pas touché (et que l'écran est affiché). */
  spin: boolean;
  /** Hauteur occupée en haut (recherche, filtres) et en bas (fiche) : le globe se centre entre les deux. */
  topInset?: number;
  bottomInset: number;
  /** Road trip : les étapes à relier d'un trait, dans l'ordre. */
  route?: readonly GlobePoint[];
  /** Distance (pixels) sous laquelle deux épingles se regroupent ; 0 = jamais (étapes d'un road trip). */
  clusterRadius?: number;
}

let cachedLow: GlobeLayer | null = null;
let cachedHigh: GlobeLayer | null = null;
let cachedFine: GlobeLayer | null = null;

function lowLayer(world: GlobeWorldData): GlobeLayer {
  cachedLow ??= buildGlobeLayer(world.low);
  return cachedLow;
}

// Sur le web : le navigateur ne doit ni faire défiler la page ni zoomer quand on manipule le globe.
const WEB_TOUCH = (Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none', cursor: 'grab' } : {}) as ViewStyle;

function touchesOf(event: GestureResponderEvent): { x: number; y: number }[] {
  const touches = event.nativeEvent.touches;
  if (touches && touches.length > 0) return Array.from(touches, (touch) => ({ x: touch.pageX, y: touch.pageY }));
  return [{ x: event.nativeEvent.pageX, y: event.nativeEvent.pageY }];
}

/** Le globe dessiné : terres, mer, épingles ; on le tourne du doigt, on pince pour s'approcher. */
export const GlobeView = forwardRef<GlobeViewHandle, GlobeViewProps>(function GlobeView(
  {
    initial,
    far,
    near,
    selectedId,
    onPressMarker,
    onPressBackground,
    onNearChange,
    onCityChange,
    spin,
    topInset = 0,
    bottomInset,
    route,
    clusterRadius = CLUSTER_RADIUS,
  },
  ref,
) {
  const { colors, radius: corner, dark } = useTheme();
  // Le sol de la vue de près suit le thème ; la mer et les pays, eux, gardent leurs couleurs.
  const ground = dark ? globeColors.plateauNight : globeColors.plateau;
  const ringLine = dark ? globeColors.gridNight : globeColors.grid;
  const ringInk = dark ? globeColors.ringTextNight : globeColors.ringText;
  const reduced = useReducedMotion();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const [camera, setCamera] = useState<GlobeCamera>(() => clampCamera(initial));
  const world = useGlobeWorld();
  const [high, setHigh] = useState<GlobeLayer | null>(cachedHigh);
  const [fine, setFine] = useState<GlobeLayer | null>(cachedFine);
  const [touched, setTouched] = useState(false);

  const cameraRef = useRef(camera);
  const frame = useRef<number | null>(null);
  const flight = useRef<number | null>(null);
  const origin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const holder = useRef<ComponentRef<typeof View>>(null);

  const viewport = useMemo<GlobeViewport | null>(() => {
    if (!size) return null;
    const free = Math.max(120, size.height - topInset - bottomInset);
    return { width: size.width, height: size.height, cx: size.width / 2, cy: topInset + free / 2, radius: Math.min(size.width, free) * 0.44 };
  }, [size, topInset, bottomInset]);
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  // Les contours fins sont préparés juste après l'ouverture, pour ne pas retarder le premier dessin.
  useEffect(() => {
    if (cachedHigh || !world) return undefined;
    const id = setTimeout(() => {
      cachedHigh = buildGlobeLayer(world.high);
      setHigh(cachedHigh);
    }, 250);
    return () => clearTimeout(id);
  }, [world]);

  // Les contours les plus fins ne sont préparés que si on s'approche d'une zone qui en a.
  const inFineZone = world !== null && inGlobeZones(world.fineZones, camera.lon, camera.lat);
  const wantsFine = inFineZone && camera.zoom >= FINE_READY_ZOOM;
  useEffect(() => {
    if (!wantsFine || cachedFine || !world) return undefined;
    const id = setTimeout(() => {
      cachedFine = buildGlobeLayer(world.fine);
      setFine(cachedFine);
    }, 0);
    return () => clearTimeout(id);
  }, [wantsFine, world]);

  const commit = useCallback((next: GlobeCamera) => {
    cameraRef.current = clampCamera(next);
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      setCamera(cameraRef.current);
    });
  }, []);

  const stopFlight = useCallback(() => {
    if (flight.current !== null) cancelAnimationFrame(flight.current);
    flight.current = null;
  }, []);

  const flyTo = useCallback(
    (target: GlobeCamera, ms = 900) => {
      stopFlight();
      setTouched(true);
      const from = cameraRef.current;
      const to = clampCamera(target);
      if (reduced || ms <= 0) {
        cameraRef.current = to;
        setCamera(to);
        return;
      }
      const start = Date.now();
      const step = () => {
        const progress = Math.min(1, (Date.now() - start) / ms);
        cameraRef.current = flyCamera(from, to, progress);
        setCamera(cameraRef.current);
        flight.current = progress < 1 ? requestAnimationFrame(step) : null;
      };
      flight.current = requestAnimationFrame(step);
    },
    [reduced, stopFlight],
  );

  useImperativeHandle(
    ref,
    () => ({
      flyTo,
      zoomBy: (factor) => flyTo({ ...cameraRef.current, zoom: cameraRef.current.zoom * factor }, 350),
      getCamera: () => cameraRef.current,
      getViewport: () => viewportRef.current,
    }),
    [flyTo],
  );

  // Le globe tourne doucement tout seul, jusqu'au premier geste.
  const spinning = spin && !touched && !reduced;
  useEffect(() => {
    if (!spinning) return undefined;
    let id: number;
    let last = Date.now();
    const step = () => {
      const now = Date.now();
      cameraRef.current = clampCamera({ ...cameraRef.current, lon: cameraRef.current.lon + (now - last) * SPIN_DEG_PER_MS });
      last = now;
      setCamera(cameraRef.current);
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [spinning]);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      if (flight.current !== null) cancelAnimationFrame(flight.current);
    },
    [],
  );

  const isNear = camera.zoom >= NEAR_ZOOM;
  useEffect(() => onNearChange?.(isNear), [isNear, onNearChange]);

  // De près : la ville la plus proche du centre de l'écran, si elle n'est pas trop loin de ce qu'on regarde.
  const city = useMemo(() => {
    if (!isNear || !viewport) return null;
    let best: GlobeMarker | null = null;
    let bestDegrees = Infinity;
    for (const marker of far) {
      if (marker.kind !== 'city') continue;
      const degrees = angularDistance(camera.lon, camera.lat, marker.lon, marker.lat);
      if (degrees < bestDegrees) {
        best = marker;
        bestDegrees = degrees;
      }
    }
    const pixels = (bestDegrees * KM_PER_DEGREE) / kmPerPixel(camera, viewport);
    return best && pixels < Math.hypot(viewport.width, viewport.height) ? best : null;
  }, [isNear, far, camera, viewport]);
  useEffect(() => onCityChange?.(city), [city, onCityChange]);
  const rings = useMemo(() => (city && viewport ? distanceRings(camera, viewport, city.lon, city.lat) : null), [city, camera, viewport]);

  // --- Gestes -------------------------------------------------------------
  const backgroundPress = useRef(onPressBackground);
  backgroundPress.current = onPressBackground;
  const gesture = useRef({ count: 0, x: 0, y: 0, spread: 0, travelled: 0, startedAt: 0, lastTap: 0, tapX: 0, tapY: 0 });

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        // Un geste qui glisse est pour le globe, même s'il a commencé sur une épingle.
        onMoveShouldSetPanResponderCapture: (_event, state) => Math.abs(state.dx) + Math.abs(state.dy) > 6,
        onPanResponderGrant: (event) => {
          stopFlight();
          setTouched(true);
          const touches = touchesOf(event);
          const first = touches[0] as { x: number; y: number };
          gesture.current = { ...gesture.current, count: 0, x: first.x, y: first.y, spread: 0, travelled: 0, startedAt: Date.now() };
          holder.current?.measureInWindow((x: number, y: number) => {
            origin.current = { x, y };
          });
        },
        onPanResponderMove: (event) => {
          const view = viewportRef.current;
          if (!view) return;
          const touches = touchesOf(event);
          const state = gesture.current;
          const x = touches.reduce((sum, touch) => sum + touch.x, 0) / touches.length;
          const y = touches.reduce((sum, touch) => sum + touch.y, 0) / touches.length;
          const second = touches[1];
          const spread = second ? Math.hypot((touches[0] as { x: number }).x - second.x, (touches[0] as { y: number }).y - second.y) : 0;
          // Un doigt de plus ou de moins : on repart de la position actuelle, sans à-coup.
          if (touches.length !== state.count) {
            gesture.current = { ...state, count: touches.length, x, y, spread };
            return;
          }
          let next = dragCamera(cameraRef.current, view, x - state.x, y - state.y);
          if (spread > 0 && state.spread > 0) next = clampCamera({ ...next, zoom: next.zoom * (spread / state.spread) });
          state.travelled += Math.abs(x - state.x) + Math.abs(y - state.y);
          state.x = x;
          state.y = y;
          state.spread = spread;
          commit(next);
        },
        onPanResponderRelease: (event) => {
          const state = gesture.current;
          const now = Date.now();
          if (state.travelled > 8 || now - state.startedAt > 350) return;
          const view = viewportRef.current;
          const x = event.nativeEvent.pageX - origin.current.x;
          const y = event.nativeEvent.pageY - origin.current.y;
          const double = now - state.lastTap < 300 && Math.abs(x - state.tapX) + Math.abs(y - state.tapY) < 40;
          state.lastTap = double ? 0 : now;
          state.tapX = x;
          state.tapY = y;
          if (double && view) {
            // Deux touchers rapprochés : on s'approche de l'endroit touché.
            const spot = unprojectPoint(cameraRef.current, view, x, y);
            flyTo({ lon: spot?.lon ?? cameraRef.current.lon, lat: spot?.lat ?? cameraRef.current.lat, zoom: cameraRef.current.zoom * 2.5 }, 450);
          } else backgroundPress.current();
        },
      }),
    [commit, flyTo, stopFlight],
  );

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((current) => (current && current.width === width && current.height === height ? current : { width, height }));
  }, []);

  // --- Fond de carte ------------------------------------------------------
  const scale = viewport ? viewport.radius * camera.zoom : 0;
  const finest = inFineZone && camera.zoom >= FINE_ZOOM ? fine : null;
  const layer = finest ?? (camera.zoom >= HIGH_ZOOM && high ? high : world && lowLayer(world));
  const [fadeFrom, fadeTo] = finest ? FINE_FADE : HIGH_FADE;
  const fade = camera.zoom <= fadeFrom ? 1 : camera.zoom >= fadeTo ? 0 : 1 - Math.log(camera.zoom / fadeFrom) / Math.log(fadeTo / fadeFrom);
  const map = useMemo(() => {
    if (!layer || !viewport || fade <= 0) return null;
    return { lands: landPaths(layer, camera, viewport), lines: linePaths(layer, camera, viewport) };
  }, [layer, camera, viewport, fade]);
  // Le bord du globe est-il à l'écran ? (sinon la mer remplit tout)
  const limb = viewport ? scale < Math.hypot(viewport.width, viewport.height) : false;

  // --- Épingles -----------------------------------------------------------
  const active = useMemo(() => (isNear ? [...near, ...far.filter((marker) => marker.kind !== 'city')] : far), [isNear, near, far]);
  const clusters = useMemo(() => {
    if (!viewport) return [];
    return clusterPins(placePins(active, camera, viewport, 30), clusterRadius).slice(0, MAX_PINS);
  }, [active, camera, viewport, clusterRadius]);
  const road = useMemo(() => (viewport && route && route.length > 1 ? routePath(route, camera, viewport) : ''), [route, camera, viewport]);
  const labelled = useMemo(() => labelsFor(clusters), [clusters]);

  const pressCluster = useCallback(
    (cluster: PinCluster<GlobeMarker>) => {
      const view = viewportRef.current;
      if (cluster.members.length === 1 || !view) onPressMarker(cluster.lead);
      else flyTo(cameraForPins(cluster.members, cluster.lead, cameraRef.current, view));
    },
    [flyTo, onPressMarker],
  );

  return (
    <View
      ref={holder}
      style={[styles.fill, WEB_TOUCH, { backgroundColor: colors.background }]}
      onLayout={onLayout}
      {...responder.panHandlers}
      accessible={false}
      testID="globe-view">
      {viewport && limb ? <GlobeSky width={viewport.width} height={viewport.height} /> : null}
      {viewport ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width={viewport.width} height={viewport.height}>
            <Defs>
              <RadialGradient id="globe-ocean" cx="35%" cy="30%" r="80%">
                <Stop offset="0" stopColor={globeColors.oceanLight} />
                <Stop offset="0.55" stopColor={globeColors.ocean} />
                <Stop offset="1" stopColor={globeColors.oceanDeep} />
              </RadialGradient>
            </Defs>
            {limb ? (
              <>
                <Ellipse cx={viewport.cx} cy={viewport.cy + scale * 1.09} rx={scale * 0.62} ry={scale * 0.07} fill={globeColors.shadow} opacity={0.16} />
                <Circle cx={viewport.cx} cy={viewport.cy} r={scale + 9} fill={globeColors.halo} opacity={0.45} />
              </>
            ) : (
              <Rect x={0} y={0} width={viewport.width} height={viewport.height} fill={ground} />
            )}
            <G opacity={fade}>
              {limb ? (
                <Circle cx={viewport.cx} cy={viewport.cy} r={scale} fill="url(#globe-ocean)" />
              ) : (
                <Rect x={0} y={0} width={viewport.width} height={viewport.height} fill={globeColors.ocean} />
              )}
              {map
                ? map.lands.map((d, index) =>
                    d === '' ? null : <Path key={index} d={d} fill={globeColors.land[index] ?? globeColors.land[0]} fillRule="evenodd" />,
                  )
                : null}
              {map && map.lines.border !== '' ? (
                <Path d={map.lines.border} fill="none" stroke={globeColors.border} strokeWidth={1} strokeLinejoin="round" opacity={0.95} />
              ) : null}
              {map && map.lines.coast !== '' ? (
                <Path d={map.lines.coast} fill="none" stroke={globeColors.coast} strokeWidth={1.1} strokeLinejoin="round" opacity={0.55} />
              ) : null}
            </G>
            {rings
              ? Array.from({ length: rings.count }, (_, index) => (
                  <Circle
                    key={index}
                    cx={rings.x}
                    cy={rings.y}
                    r={rings.stepPx * (index + 1)}
                    fill="none"
                    stroke={ringLine}
                    strokeWidth={1.5}
                    strokeDasharray="2 7"
                    strokeLinecap="round"
                  />
                ))
              : null}
            {rings ? <Circle cx={rings.x} cy={rings.y} r={4} fill={ringLine} /> : null}
            {road !== '' ? (
              <>
                <Path d={road} fill="none" stroke={globeColors.routeCasing} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
                <Path d={road} fill="none" stroke={globeColors.route} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 7" />
              </>
            ) : null}
            {limb ? (
              <>
                <Ellipse
                  cx={viewport.cx - scale * 0.36}
                  cy={viewport.cy - scale * 0.44}
                  rx={scale * 0.3}
                  ry={scale * 0.15}
                  fill={globeColors.shine}
                  opacity={0.2}
                  transform={`rotate(-32 ${viewport.cx - scale * 0.36} ${viewport.cy - scale * 0.44})`}
                />
                <Circle cx={viewport.cx} cy={viewport.cy} r={scale} fill="none" stroke={globeColors.outline} strokeWidth={3.5} />
              </>
            ) : null}
          </Svg>
        </View>
      ) : null}
      {rings && city && viewport ? (
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          accessible
          accessibilityLabel={t('globe.ringsA11y', { step: lengthLabel(rings.stepKm), name: city.label })}>
          {Array.from({ length: rings.count }, (_, index) => {
            const y = rings.y - rings.stepPx * (index + 1);
            // Une distance n'est écrite que si elle tombe dans l'écran, au-dessus de la fiche.
            if (y < 14 || y > viewport.height - bottomInset - 14 || rings.x < 30 || rings.x > viewport.width - 30) return null;
            return (
              <View key={index} style={[styles.ringLabel, { left: rings.x - 30, top: y - 9 }]}>
                <View style={[styles.ringText, { backgroundColor: ground }]}>
                  <Text variant="caption" style={{ color: ringInk }}>
                    {lengthLabel(rings.stepKm * (index + 1))}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {[...clusters].reverse().map((cluster) => {
          const marker = cluster.lead;
          const many = cluster.members.length > 1;
          const selected = !many && marker.id === selectedId;
          // Un groupe de lieux de genres différents n'a la couleur d'aucun genre.
          const mixed = many && marker.kind === 'place' && cluster.members.some((member) => member.color !== marker.color);
          const diameter = many ? 34 + Math.min(14, Math.round(4 * Math.log2(cluster.members.length))) : selected ? 40 : 32;
          const label = labelled.get(marker.id);
          return (
            <View key={marker.id} style={[styles.pin, { left: cluster.x - 60, top: cluster.y - diameter / 2, width: 120 }]} pointerEvents="box-none">
              <Pressable
                onPress={() => pressCluster(cluster)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={
                  many ? tn('globe.clusterA11y', cluster.members.length, { name: marker.label }) : t('globe.pinA11y', { name: marker.label })
                }
                style={[
                  styles.bubble,
                  {
                    width: diameter,
                    height: diameter,
                    borderRadius: diameter / 2,
                    backgroundColor: globeColors.pins[mixed ? 'mixed' : marker.color],
                    borderColor: selected ? colors.text : globeColors.pinBorder,
                    borderWidth: selected ? 3 : 2.5,
                    shadowColor: globeColors.shadow,
                  },
                ]}
                testID={many ? `globe-cluster-${marker.id}` : `globe-pin-${marker.id}`}>
                {many ? (
                  <Text variant="footnote" style={[styles.count, { color: globeColors.onPin }]}>
                    {cluster.members.length}
                  </Text>
                ) : marker.count !== null ? (
                  <Text variant="footnote" style={[styles.count, { color: globeColors.onPin }]}>
                    {marker.count}
                  </Text>
                ) : (
                  <Icon name={marker.icon} size={selected ? 20 : 16} color={globeColors.onPin} />
                )}
              </Pressable>
              {label ? (
                <View style={[styles.label, { backgroundColor: colors.surface, borderRadius: corner.sm, borderColor: colors.border }]} pointerEvents="none">
                  <Text variant="caption" numberOfLines={1} style={styles.labelText}>
                    {label}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
});

/** « 500 m », « 1,5 km », « 2 km » : une distance ronde, écrite court (virgule française). */
function lengthLabel(km: number): string {
  if (km < 1) return t('globe.m', { count: Math.round(km * 1000) });
  return t('globe.km', { count: String(Number(km.toPrecision(3))).replace('.', ',') });
}

/**
 * Noms affichés sous les épingles : les plus importantes d'abord, et seulement s'il y a la place
 * (un nom ne recouvre ni un autre nom ni une autre épingle).
 */
function labelsFor(clusters: readonly PinCluster<GlobeMarker>[]): Map<string, string> {
  const out = new Map<string, string>();
  const taken: { left: number; right: number; top: number; bottom: number }[] = clusters.map((cluster) => ({
    left: cluster.x - 20,
    right: cluster.x + 20,
    top: cluster.y - 20,
    bottom: cluster.y + 20,
  }));
  for (const [index, cluster] of clusters.entries()) {
    if (out.size >= MAX_LABELS) break;
    const text = cluster.members.length > 1 ? `${cluster.lead.label} +${cluster.members.length - 1}` : cluster.lead.label;
    const half = Math.min(60, text.length * 3.4 + 8);
    const box = { left: cluster.x - half, right: cluster.x + half, top: cluster.y + 20, bottom: cluster.y + 40 };
    const blocked = taken.some(
      (other, at) => at !== index && box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top,
    );
    if (blocked) continue;
    taken.push(box);
    out.set(cluster.lead.id, text);
  }
  return out;
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  pin: { position: 'absolute', alignItems: 'center' },
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  count: { fontWeight: '700' },
  label: { marginTop: 3, paddingHorizontal: 6, paddingVertical: 1, borderWidth: StyleSheet.hairlineWidth, maxWidth: 120 },
  labelText: { fontWeight: '600' },
  ringLabel: { position: 'absolute', width: 60, alignItems: 'center' },
  ringText: { paddingHorizontal: 4, borderRadius: 4 },
});
