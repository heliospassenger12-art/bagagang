import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';

import {
  formatDistance,
  projectToSchema,
  schemaScale,
  spreadSchemaPoints,
  type SchemaBox,
  type SchemaPoint,
} from '@/domain/itinerary';
import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { a11yState, Icon, Text, useTheme } from '@/ui';

import type { RouteMarker, RouteSegment } from './routeModel';

export interface RouteSchemaProps {
  markers: readonly RouteMarker[];
  segments: readonly RouteSegment[];
  height: number;
  selectedStepId?: ID | null;
  /** Absent : le schéma est une simple image (aperçu d'une fiche). */
  onSelectStep?: (stepId: ID) => void;
  /** Version réduite (aperçu) : pastilles plus petites, pas d'échelle. */
  compact?: boolean;
  accessibilityLabel: string;
  testID?: string;
}

const GRID_STEP = 32;
/** Dans un navigateur, un texte SVG sans police est dessiné avec empattements : on reprend celle de l'app. */
const FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' : undefined;
/** Zone de toucher d'une pastille : 44 pt, comme partout dans l'app. */
const TOUCH = 44;

/**
 * Schéma de l'itinéraire : les lieux placés selon leurs coordonnées (nord en haut), reliés dans
 * l'ordre des heures. Dessiné par l'app avec `react-native-svg`, donc SANS fond de carte et sans
 * réseau. C'est aussi ce qui s'affiche dans un navigateur, où la carte du téléphone n'existe pas.
 */
export function RouteSchema({
  markers,
  segments,
  height,
  selectedStepId = null,
  onSelectStep,
  compact = false,
  accessibilityLabel,
  testID,
}: RouteSchemaProps) {
  const { colors, radius } = useTheme();
  const [width, setWidth] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.width);
    if (next !== width) setWidth(next);
  };

  const bubble = compact ? 11 : 14;
  const drawing = useMemo(() => {
    if (width <= 0) return null;
    // Le bas du schéma est réservé à la barre d'échelle, le coin haut droit au repère du nord :
    // les pastilles n'y vont pas.
    const box: SchemaBox = { width, height: height - (compact ? 0 : 22), padding: compact ? 30 : 36 };
    const points = markers.map((marker) => marker.point);
    const projected = projectToSchema(points, box);
    // Deux lieux très proches à l'échelle du dessin : on écarte les pastilles pour lire les numéros.
    const spread = spreadSchemaPoints(projected, bubble * 2 + 6, box);
    const positions = new Map<string, SchemaPoint>();
    markers.forEach((marker, index) => positions.set(marker.key, spread[index]));
    return { positions, scale: compact ? null : schemaScale(points, projected, 72) };
  }, [markers, width, height, compact, bubble]);

  const gridLines = useMemo(() => {
    const lines: { key: string; x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let x = GRID_STEP; x < width; x += GRID_STEP) lines.push({ key: `v${x}`, x1: x, y1: 0, x2: x, y2: height });
    for (let y = GRID_STEP; y < height; y += GRID_STEP) lines.push({ key: `h${y}`, x1: 0, y1: y, x2: width, y2: y });
    return lines;
  }, [width, height]);

  const scale = drawing?.scale ?? null;

  return (
    <View
      onLayout={onLayout}
      style={[styles.root, { height, backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, borderColor: colors.border }]}
      testID={testID}>
      {width > 0 ? (
        <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={StyleSheet.absoluteFill}>
          <Svg width={width} height={height}>
            {gridLines.map((line) => (
              <Line
                key={line.key}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                stroke={colors.border}
                strokeWidth={1}
                opacity={0.7}
              />
            ))}

            {/* Traits : plein entre deux étapes, pointillés pour un trajet à bord. */}
            {drawing
              ? segments.map((segment) => {
                  const from = drawing.positions.get(segment.fromKey);
                  const to = drawing.positions.get(segment.toKey);
                  if (!from || !to) return null;
                  const transport = segment.kind === 'transport';
                  return (
                    <Line
                      key={segment.key}
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke={transport ? colors.accent : colors.primary}
                      strokeWidth={compact ? 2.5 : 3}
                      strokeLinecap="round"
                      strokeDasharray={transport ? '7 7' : undefined}
                    />
                  );
                })
              : null}

            {/* Pastilles numérotées ; l'arrivée d'un transport est dessinée en creux. */}
            {drawing
              ? markers.map((marker) => {
                  const position = drawing.positions.get(marker.key);
                  if (!position) return null;
                  const selected = marker.stepId === selectedStepId;
                  const hollow = marker.role === 'arrival';
                  const ink = selected ? colors.accent : colors.primary;
                  return (
                    <G key={marker.key}>
                      {selected ? (
                        <Circle cx={position.x} cy={position.y} r={bubble + 5} fill={colors.accentSoft} stroke={ink} strokeWidth={1.5} />
                      ) : null}
                      <Circle
                        cx={position.x}
                        cy={position.y}
                        r={bubble}
                        fill={hollow ? colors.surface : ink}
                        stroke={hollow ? ink : colors.surface}
                        strokeWidth={2}
                      />
                      <SvgText
                        x={position.x}
                        y={position.y + (compact ? 4 : 4.5)}
                        fontSize={compact ? 11 : 13}
                        fontWeight="700"
                        fontFamily={FONT}
                        textAnchor="middle"
                        fill={hollow ? ink : selected ? colors.onAccent : colors.onPrimary}>
                        {String(marker.number)}
                      </SvgText>
                    </G>
                  );
                })
              : null}

            {/* Repère du nord (haut du schéma). */}
            <Path d={`M ${width - 14} 8 l 5 10 l -5 -3 l -5 3 z`} fill={colors.textSecondary} />
            <SvgText
              x={width - 14}
              y={30}
              fontSize={11}
              fontWeight="700"
              fontFamily={FONT}
              textAnchor="middle"
              fill={colors.textSecondary}>
              {t('itinerary.map.north')}
            </SvgText>

            {/* Barre d'échelle. */}
            {scale ? (
              <>
                <Line x1={12} y1={height - 12} x2={12 + scale.pixels} y2={height - 12} stroke={colors.textSecondary} strokeWidth={2} />
                <Line x1={12} y1={height - 17} x2={12} y2={height - 7} stroke={colors.textSecondary} strokeWidth={2} />
                <Line
                  x1={12 + scale.pixels}
                  y1={height - 17}
                  x2={12 + scale.pixels}
                  y2={height - 7}
                  stroke={colors.textSecondary}
                  strokeWidth={2}
                />
                <SvgText x={12} y={height - 22} fontSize={11} fontWeight="600" fontFamily={FONT} fill={colors.textSecondary}>
                  {formatDistance(scale.meters)}
                </SvgText>
              </>
            ) : null}
          </Svg>
        </View>
      ) : null}

      {markers.length === 0 ? (
        <View style={[StyleSheet.absoluteFill, styles.empty]} pointerEvents="none">
          <Icon name="map-outline" size={28} tone="tertiary" />
          <Text variant="footnote" tone="secondary" align="center">
            {t('itinerary.map.empty')}
          </Text>
        </View>
      ) : null}

      {/* Zones tactiles posées sur les pastilles (une pastille dessinée fait moins de 44 pt). */}
      {drawing && onSelectStep
        ? markers.map((marker) => {
            const position = drawing.positions.get(marker.key);
            if (!position) return null;
            return (
              <Pressable
                key={marker.key}
                onPress={() => onSelectStep(marker.stepId)}
                accessibilityRole="button"
                accessibilityLabel={t(marker.role === 'arrival' ? 'itinerary.map.markerArrival' : 'itinerary.map.markerStop', {
                  number: marker.number,
                  title: marker.title,
                })}
                {...a11yState({ selected: marker.stepId === selectedStepId })}
                style={[styles.touch, { left: position.x - TOUCH / 2, top: position.y - TOUCH / 2 }]}
                testID={`itinerary-marker-${marker.number}${marker.role === 'arrival' ? '-arrival' : ''}`}
              />
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 6, padding: 24 },
  touch: { position: 'absolute', width: TOUCH, height: TOUCH },
});
