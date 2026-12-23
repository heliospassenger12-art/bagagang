import { useEffect, useRef, useState, type ComponentRef, type PointerEvent as ReactPointerEvent } from 'react';
import { StyleSheet, View } from 'react-native';

import type { GeoPoint } from '@/domain/itinerary';
import { MIN_MAP_ZOOM, panned, pointAt, screenOf, visibleTiles, zoomedAt, zoomForDelta, type MapView } from '@/domain/mapTiles';
import { t } from '@/i18n';
import { openMapLink } from '@/services/places';
import { Button, Icon, IconButton, PressableScale, Text, useTheme } from '@/ui';

import type { PointPickerMapProps } from './mapTypes';

/** Une carte existe aussi dans le navigateur. */
export const POINT_PICKER_MAP = true;
/** Site : la carte s'ouvre d'abord, sans menu. */
export const MAP_FIRST = true;

const TILE_URL = 'https://tile.openstreetmap.org';
const COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright';
/** Au-delà de ce déplacement (pixels), un toucher devient un glissement. */
const TAP_SLOP = 8;
/** Rien d'arrivé après ce délai : on le dit, au lieu de laisser un cadre vide. */
const SLOW_MS = 12_000;
/** Sans lieu connu : l'Europe. */
const EUROPE: MapView = { center: { latitude: 48, longitude: 8 }, zoom: MIN_MAP_ZOOM + 0.6 };

/**
 * Jumeau « navigateur » de `PointPickerMap.tsx` : une vraie carte (carreaux d'OpenStreetMap), qu'on touche
 * pour poser l'épingle, qu'on fait glisser, et qu'on agrandit (boutons, deux doigts, molette). Écrite pour
 * l'app : aucune bibliothèque. Le serveur ne voit que le quartier affiché (≈ 1 km, voir `mapTiles.ts`) :
 * jamais l'adresse, jamais le point. `referrerPolicy` : OpenStreetMap refuse une demande sans site d'origine ;
 * on donne l'adresse du SITE, jamais celle de la page (même règle qu'Overpass).
 */
export function PointPickerMap({ value, onChange, initialRegion, height }: PointPickerMapProps) {
  const { colors, dark, radius, spacing } = useTheme();
  const [width, setWidth] = useState(0);
  const [moved, setMoved] = useState<MapView | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ travel: number; multi: boolean }>({ travel: 0, multi: false });
  const frame = useRef<ComponentRef<typeof View>>(null);

  // Tant qu'on n'a pas bougé la carte, elle suit la zone proposée (le centre de la ville peut arriver après).
  const start: MapView = initialRegion
    ? { center: initialRegion, zoom: zoomForDelta(initialRegion.longitudeDelta, width) }
    : EUROPE;
  const view = moved ?? start;
  const tiles = visibleTiles(view, width, height);
  const change = (next: (current: MapView) => MapView) => setMoved((current) => next(current ?? start));

  useEffect(() => {
    if (status !== 'loading') return;
    const timer = setTimeout(() => setStatus('failed'), SLOW_MS);
    return () => clearTimeout(timer);
  }, [status, attempt]);

  const place = (event: { clientX: number; clientY: number }) => {
    const box = (frame.current as unknown as HTMLElement | null)?.getBoundingClientRect();
    return { x: event.clientX - (box?.left ?? 0), y: event.clientY - (box?.top ?? 0) };
  };

  const onDown = (event: ReactPointerEvent) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    if (pointers.current.size === 0) gesture.current = { travel: 0, multi: false };
    pointers.current.set(event.pointerId, place(event));
    if (pointers.current.size > 1) gesture.current.multi = true;
  };

  const onMove = (event: ReactPointerEvent) => {
    const before = pointers.current.get(event.pointerId);
    if (!before) return;
    const now = place(event);
    const other = [...pointers.current.entries()].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, now);
    if (other) {
      // Deux doigts : l'écart règle le zoom, le milieu déplace la carte.
      const ratio = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(before.x - other.x, before.y - other.y));
      const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
      change((current) =>
        zoomedAt(panned(current, (now.x - before.x) / 2, (now.y - before.y) / 2), width, height, current.zoom + Math.log2(ratio), middle.x, middle.y),
      );
      return;
    }
    gesture.current.travel += Math.hypot(now.x - before.x, now.y - before.y);
    if (gesture.current.travel > TAP_SLOP) change((current) => panned(current, now.x - before.x, now.y - before.y));
  };

  const onUp = (event: ReactPointerEvent) => {
    if (!pointers.current.delete(event.pointerId) || pointers.current.size > 0) return;
    // Carte absente : on ne laisse pas viser à l'aveugle.
    if (gesture.current.multi || gesture.current.travel > TAP_SLOP || status !== 'ready') return;
    const at = place(event);
    const point: GeoPoint | null = pointAt(view, width, height, at.x, at.y);
    if (point) onChange(point);
  };

  const zoomBy = (step: number) => change((current) => zoomedAt(current, width, height, Math.round(current.zoom) + step));
  const retry = () => {
    setStatus('loading');
    setAttempt((count) => count + 1);
  };
  const pin = value ? screenOf(view, width, height, value) : null;

  return (
    <View
      ref={frame}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.root, { height, borderRadius: radius.lg, borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}
      testID="point-picker-map">
      <div
        role="application"
        aria-label={t('itinerary.picker.webMapLabel')}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={(event) => pointers.current.delete(event.pointerId)}
        onWheel={(event) => {
          const at = place(event);
          change((current) => zoomedAt(current, width, height, current.zoom - event.deltaY / 300, at.x, at.y));
        }}
        style={{ position: 'absolute', inset: 0, overflow: 'hidden', touchAction: 'none', cursor: 'grab', userSelect: 'none' }}>
        {/* Thème sombre : mêmes carreaux, couleurs inversées, pour ne pas éblouir. */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', filter: dark ? 'invert(1) hue-rotate(180deg) brightness(0.95) contrast(0.88)' : undefined }}>
          {tiles.map((tile) => (
            <img
              key={`${attempt}:${tile.key}`}
              src={`${TILE_URL}/${tile.z}/${tile.x}/${tile.y}.png`}
              alt=""
              draggable={false}
              referrerPolicy="origin"
              onLoad={() => setStatus('ready')}
              onError={() => setStatus((current) => (current === 'ready' ? current : 'failed'))}
              style={{ position: 'absolute', left: tile.left, top: tile.top, width: tile.size + 0.5, height: tile.size + 0.5, opacity: status === 'failed' ? 0 : 1 }}
            />
          ))}
        </div>
        {pin ? (
          <div style={{ position: 'absolute', left: pin.left - 20, top: pin.top - 38, pointerEvents: 'none' }} data-testid="point-picker-pin">
            <Icon name="location" size={40} color={colors.accent} />
          </div>
        ) : null}
      </div>
      {status === 'failed' ? (
        <View style={[styles.failed, { backgroundColor: colors.surfaceAlt, gap: spacing.sm, padding: spacing.lg }]} accessibilityLiveRegion="polite" testID="point-picker-failed">
          <Icon name="cloud-offline-outline" size={26} tone="secondary" />
          <Text variant="headline" align="center">
            {t('itinerary.picker.failedTitle')}
          </Text>
          <Text variant="footnote" tone="secondary" align="center">
            {t('itinerary.picker.failedHint')}
          </Text>
          <Button title={t('common.retry')} icon="refresh" size="sm" onPress={retry} testID="point-picker-retry" />
        </View>
      ) : (
        <View style={[styles.zoom, { gap: spacing.xs }]}>
          <IconButton icon="add" filled onPress={() => zoomBy(1)} accessibilityLabel={t('itinerary.picker.zoomIn')} testID="point-picker-zoom-in" />
          <IconButton icon="remove" filled onPress={() => zoomBy(-1)} accessibilityLabel={t('itinerary.picker.zoomOut')} testID="point-picker-zoom-out" />
        </View>
      )}
      {/* Mention obligatoire de la carte (licence ODbL). */}
      <PressableScale
        onPress={() => void openMapLink(COPYRIGHT_URL)}
        accessibilityRole="link"
        hitSlop={12}
        style={[styles.credit, { backgroundColor: colors.surface }]}>
        <Text variant="caption" tone="secondary">
          {t('itinerary.picker.credit')}
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  zoom: { position: 'absolute', top: 8, right: 8 },
  failed: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  credit: { position: 'absolute', left: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 2, borderTopRightRadius: 6 },
});
