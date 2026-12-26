import { useMemo, useState } from 'react';
import { PanResponder, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Polyline } from 'react-native-svg';

import type { GeoPoint } from '@/domain/itinerary';
import type { EarthLine, EarthPadding, EarthStop, EarthVehicle } from '@/earth/protocol';
import { MapButtons } from '@/features/earth/MapButtons';
import { t } from '@/i18n';
import { PressableScale, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';

const DEGREE = 111_320;
/** Mètres par pixel : du plus près au plus loin. */
const SCALES = [1.5, 3, 6, 12, 24, 48];
const MOST = 90;

interface LiveSketchProps {
  center: GeoPoint;
  lines: readonly EarthLine[];
  stops: readonly EarthStop[];
  vehicles: readonly EarthVehicle[];
  vehicleId: string | null;
  padding: EarthPadding;
  /** S'ouvre sur toute la ville plutôt que sur un quartier. */
  wide?: boolean;
  onVehicle?: (id: string) => void;
  onStop: (id: string) => void;
  onLine?: (id: string) => void;
  style?: StyleProp<ViewStyle>;
}

/** Sans 3D (vieux téléphone, cartes injoignables) : les lignes, les arrêts et les véhicules à plat, dessinés par l'app. */
export function LiveSketch({ center, lines, stops, vehicles, vehicleId, padding, wide = false, onVehicle, onStop, onLine, style }: LiveSketchProps) {
  const { colors, radius, spacing } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(wide ? 4 : 2);
  // Ce qu'on a fait glisser, en mètres depuis le centre.
  const [moved, setMoved] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const perPixel = SCALES[scale];
  const east = Math.cos((center.latitude * Math.PI) / 180) * DEGREE;
  const chosen = vehicles.find((vehicle) => vehicle.id === vehicleId);

  const flat = useMemo(() => {
    const at = (lon: number, lat: number) => ({ x: ((lon - center.longitude) * east) / perPixel, y: ((center.latitude - lat) * DEGREE) / perPixel });
    return {
      at,
      lines: lines.map((line) => ({ id: line.id, color: line.color, width: line.width ?? 4, points: line.points.map(([lon, lat]) => { const { x, y } = at(lon, lat); return `${x.toFixed(1)},${y.toFixed(1)}`; }).join(' ') })),
    };
  }, [lines, center, east, perPixel]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.hypot(dx, dy) > 6,
        onPanResponderMove: (_, { dx, dy }) => setDrag({ x: dx, y: dy }),
        onPanResponderRelease: (_, { dx, dy }) => {
          setDrag({ x: 0, y: 0 });
          setMoved((before) => ({ x: before.x + dx * perPixel, y: before.y + dy * perPixel }));
        },
        onPanResponderTerminate: () => setDrag({ x: 0, y: 0 }),
      }),
    [perPixel],
  );

  const focus = chosen ? flat.at(chosen.lon, chosen.lat) : null;
  const left = size.width / 2 + drag.x + (focus ? -focus.x : moved.x / perPixel);
  const top = padding.top + (size.height - padding.top - padding.bottom) / 2 + drag.y + (focus ? -focus.y : moved.y / perPixel);
  const inside = ({ x, y }: { x: number; y: number }) => x + left > -20 && x + left < size.width + 20 && y + top > -20 && y + top < size.height + 20;
  const shown = vehicles.map((vehicle) => ({ vehicle, ...flat.at(vehicle.lon, vehicle.lat) })).filter(inside).slice(0, MOST);
  const spots = stops
    .filter((stop) => (stop.rank === 1 ? scale < 4 : stop.rank === 2 || scale < 2))
    .map((stop) => ({ stop, ...flat.at(stop.lon, stop.lat) }))
    .filter(inside);

  return (
    <View
      style={[styles.root, { backgroundColor: colors.surfaceAlt }, style]}
      onLayout={({ nativeEvent: { layout } }) => setSize({ width: layout.width, height: layout.height })}
      testID="live-sketch"
      {...pan.panHandlers}>
      <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
        <G transform={`translate(${left.toFixed(1)}, ${top.toFixed(1)})`}>
          {flat.lines.map((line) => (
            <Polyline key={line.id} points={line.points} fill="none" stroke={line.color} strokeWidth={line.width} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {onLine
            ? // Un trait invisible, plus large : assez pour un doigt.
              flat.lines.map((line) => <Polyline key={line.id} points={line.points} fill="none" stroke="transparent" strokeWidth={24} onPress={() => onLine(line.id)} />)
            : null}
          {spots.map(({ stop, x, y }) => (
            <Circle key={stop.id} cx={x} cy={y} r={stop.rank === 2 ? 6 : 4} fill={colors.surface} stroke={stop.color ?? colors.textTertiary} strokeWidth={2} onPress={() => onStop(stop.id)} />
          ))}
        </G>
      </Svg>
      {shown.map(({ vehicle, x, y }) => (
        <View key={vehicle.id} style={[styles.vehicle, { left: x + left - 24, top: y + top - 22, zIndex: vehicle.id === vehicleId ? 2 : 1 }]} pointerEvents="box-none">
          <PressableScale
            onPress={() => onVehicle?.(vehicle.id)}
            haptic="selection"
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={[`${t(`live.kind.${vehicle.kind}`)} ${vehicle.line}`, vehicle.label, vehicle.note].filter(Boolean).join(', ')}
            style={vehicle.id === vehicleId ? [styles.chosen, { borderColor: colors.accent, borderRadius: radius.md }] : null}>
            <LineBadge line={{ name: vehicle.line, color: vehicle.color, textColor: vehicle.textColor, kind: vehicle.kind }} size="sm" faded={(vehicle.freshness ?? 1) < 0.6} />
          </PressableScale>
        </View>
      ))}
      <View style={[styles.note, { top: padding.top + spacing.xs, left: spacing.lg, right: 76, backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.sm }]} pointerEvents="none">
        <Text variant="caption" tone="secondary">
          {t('live.flat')}
        </Text>
      </View>
      <View style={{ position: 'absolute', zIndex: 3, right: spacing.md, top: padding.top + spacing.xs }}>
        <MapButtons
          buttons={[
            { icon: 'add', label: t('live.zoomIn'), onPress: () => setScale(Math.max(0, scale - 1)), testID: 'live-sketch-in' },
            { icon: 'remove', label: t('live.zoomOut'), onPress: () => setScale(Math.min(SCALES.length - 1, scale + 1)), testID: 'live-sketch-out' },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
  vehicle: { position: 'absolute', width: 48, height: 44, alignItems: 'center', justifyContent: 'center' },
  chosen: { borderWidth: 3, padding: 2 },
  note: { position: 'absolute', zIndex: 3 },
});
