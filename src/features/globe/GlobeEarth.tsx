import { forwardRef, useCallback, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import { WORLD, type EarthCamera, type EarthFrame, type EarthLook, type EarthPadding, type EarthPin, type EarthTheme, type EarthTraveller } from '@/earth/protocol';
import { angularDistance, type GlobeCamera } from '@/domain/globe';
import { EarthMap } from '@/features/earth/EarthMap';
import type { EarthMapHandle, EarthMapNews } from '@/features/earth/earthMapTypes';
import { globeColors } from '@/ui';

import type { GlobeMarker } from './globeData';
import { GlobeView, type GlobeViewHandle } from './GlobeView';

/** Dès ce zoom, on voit les lieux (monuments, musées…) à la place des villes. */
export const CITY_ZOOM = 10.5;
/** Vue de départ : la Terre entière, l'Europe face à nous. */
export const HOME: EarthCamera = { lon: 12, lat: 38, zoom: WORLD };
const KM_PER_DEGREE = 111.19;
/** On descend jusqu'au ras des toits. */
const CLOSEST = 18.5;
/** Place d'une épingle : juste de quoi en voir le plus sans qu'elles se touchent. */
const PIN_ROOM = 40;
const NOBODY: readonly EarthTraveller[] = [];

/** Où l'on regarde ; `spanKm` : largeur de l'écran sur la Terre. */
export interface GlobeSight {
  lon: number;
  lat: number;
  zoom: number;
  spanKm: number;
}

export interface GlobeEarthHandle {
  fly: (camera: EarthCamera, how?: { ms?: number; voyage?: boolean; name?: string }) => void;
  fit: (frame: EarthFrame, ms?: number) => void;
  /** Accompagne un véhicule, comme au cinéma. */
  ride: (id: string) => void;
  zoomBy: (factor: number) => void;
  /** Zoom actuel (celui de la Terre entière si la carte n'a encore rien dit). */
  zoom: () => number;
  /** Où l'on regarde (`null` tant que la carte n'a rien dit). */
  sight: () => GlobeSight | null;
}

interface GlobeEarthProps {
  far: readonly GlobeMarker[];
  near: readonly GlobeMarker[];
  selectedId: string | null;
  theme: EarthTheme;
  look: EarthLook;
  padding: EarthPadding;
  onPressMarker: (marker: GlobeMarker) => void;
  onPressBackground: () => void;
  onNearChange: (near: boolean) => void;
  /** De près : la ville où l'on se trouve (`null` s'il n'y en a pas). */
  onCityChange: (city: GlobeMarker | null) => void;
  onArrived?: () => void;
  spin: boolean;
  /** Ce qui roule et vole en ce moment (radar). */
  travellers?: readonly EarthTraveller[];
  /** Le véhicule que l'on accompagne : la carte prend son ciel et sa lumière. */
  aboardId?: string | null;
  /** On ne s'approche pas plus. */
  maxZoom?: number;
  onTraveller?: (id: string) => void;
  onSight?: (sight: GlobeSight, news: EarthMapNews) => void;
  /** La Terre en 3D ne peut pas s'afficher ici : le globe dessiné la remplace. */
  onPlain?: (plain: boolean) => void;
  style?: StyleProp<ViewStyle>;
}

/** « 824 », « 2,7k », « 20k » : une pastille reste petite. */
const shortCount = (count: number): string => (count < 1000 ? String(count) : `${(count / 1000).toFixed(count < 9950 ? 1 : 0).replace('.', ',')}k`);

const toPin = (marker: GlobeMarker, range: EarthPin['range']): EarthPin => ({
  id: marker.id,
  lon: marker.lon,
  lat: marker.lat,
  color: globeColors.pins[marker.color],
  icon: marker.icon,
  text: marker.count === null ? undefined : shortCount(marker.count),
  label: marker.label,
  weight: marker.weight,
  range,
  soft: true,
});

/** Le globe dessiné compte autrement : 1 = la Terre entière, 170 = une ville. */
const toOldCamera = ({ lon, lat, zoom }: EarthCamera): GlobeCamera => ({ lon, lat, zoom: zoom === WORLD ? 1 : 2 ** Math.max(0, zoom - 1.1) });

/** « Le globe » sur la Terre en 3D ; l'ancien globe dessiné prend sa place si elle ne peut pas s'afficher. */
export const GlobeEarth = forwardRef<GlobeEarthHandle, GlobeEarthProps>(function GlobeEarth(
  {
    far,
    near,
    selectedId,
    theme,
    look,
    padding,
    onPressMarker,
    onPressBackground,
    onNearChange,
    onCityChange,
    onArrived,
    spin,
    travellers = NOBODY,
    aboardId = null,
    maxZoom = CLOSEST,
    onTraveller,
    onSight,
    onPlain,
    style,
  },
  ref,
) {
  const map = useRef<EarthMapHandle>(null);
  const drawn = useRef<GlobeViewHandle>(null);
  const [plain, setPlain] = useState(false);
  const seen = useRef({ near: false, city: null as GlobeMarker | null });
  const sight = useRef<GlobeSight | null>(null);

  useImperativeHandle(
    ref,
    () => ({
      fly: (camera, how) => {
        if (plain) drawn.current?.flyTo(toOldCamera(camera), how?.voyage ? 1400 : how?.ms);
        else map.current?.fly(camera, how);
      },
      fit: (frame, ms) => map.current?.fit(frame, ms),
      ride: (id) => map.current?.ride(id),
      sight: () => (plain ? null : sight.current),
      zoomBy: (factor) => (plain ? drawn.current?.zoomBy(factor) : map.current?.zoomBy(factor)),
      zoom: () => (plain ? Math.log2(drawn.current?.getCamera().zoom ?? 1) + 1.1 : (map.current?.camera()?.zoom ?? 1.1)),
    }),
    [plain],
  );

  const pins = useMemo(() => {
    const list = far.map((marker) => toPin(marker, marker.range ?? (marker.kind === 'city' ? 'far' : 'always')));
    for (const marker of near) list.push(toPin(marker, 'near'));
    return list;
  }, [far, near]);
  const byId = useMemo(() => new Map([...far, ...near].map((marker) => [marker.id, marker])), [far, near]);

  const onCamera = useCallback(
    ({ lon, lat, zoom }: EarthCamera, news: EarthMapNews) => {
      const { spanKm } = news;
      sight.current = { lon, lat, zoom, spanKm };
      onSight?.(sight.current, news);
      const close = zoom >= CITY_ZOOM;
      let city: GlobeMarker | null = null;
      if (close) {
        let best = Math.max(spanKm, 12) / KM_PER_DEGREE;
        for (const marker of far) {
          if (marker.kind !== 'city' && marker.kind !== 'town') continue;
          const away = angularDistance(lon, lat, marker.lon, marker.lat);
          if (away < best) {
            best = away;
            city = marker;
          }
        }
      }
      if (close !== seen.current.near) onNearChange(close);
      if (city !== seen.current.city) onCityChange(city);
      seen.current = { near: close, city };
    },
    [far, onCityChange, onNearChange, onSight],
  );

  const onPin = useCallback(
    (id: string) => {
      const marker = byId.get(id);
      if (marker) onPressMarker(marker);
    },
    [byId, onPressMarker],
  );

  const showPlain = useCallback(
    (shown: boolean) => {
      setPlain(shown);
      onPlain?.(shown);
    },
    [onPlain],
  );
  const aboard = aboardId !== null;

  return (
    <EarthMap
      ref={map}
      initial={HOME}
      poster="globe"
      decor={!aboard}
      lean={!aboard}
      maxZoom={maxZoom}
      travellers={travellers}
      sceneId={aboardId}
      onTraveller={onTraveller}
      spin={spin}
      theme={theme}
      look={look}
      padding={padding}
      pins={pins}
      nearZoom={CITY_ZOOM}
      clusterRadius={PIN_ROOM}
      selectedId={selectedId}
      onPin={onPin}
      onPress={onPressBackground}
      onCamera={onCamera}
      onArrived={onArrived}
      onFallback={showPlain}
      style={style}
      testID="globe-earth"
      fallback={
        <GlobeView
          ref={drawn}
          initial={toOldCamera(HOME)}
          far={far}
          near={near}
          selectedId={selectedId}
          onPressMarker={onPressMarker}
          onPressBackground={onPressBackground}
          onNearChange={onNearChange}
          onCityChange={onCityChange}
          spin={spin}
          topInset={padding.top}
          bottomInset={padding.bottom}
        />
      }
    />
  );
});
