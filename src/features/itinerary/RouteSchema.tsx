import { useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText, TSpan } from 'react-native-svg';

import {
  formatDistance,
  projectToSchema,
  schemaScale,
  spreadSchemaPoints,
  type SchemaBox,
  type SchemaPoint,
} from '@/domain/itinerary';
import {
  clampToSchemaBox,
  estimateTextWidth,
  farSchemaKeys,
  isFree,
  midLabelRect,
  placeSchemaLabels,
  shortenLabel,
  type PlacedLabel,
  type SchemaRect,
} from '@/domain/itinerarySchema';
import type { ID } from '@/domain/types';
import { t } from '@/i18n';
import { a11yState, Icon, Text, useTheme } from '@/ui';

import { MapBubble } from './MapBubble';
import type { RouteMarker, RouteSegment } from './routeModel';

export interface RouteSchemaProps {
  markers: readonly RouteMarker[];
  segments: readonly RouteSegment[];
  /** Hauteur du dessin (l'en-tête et le bas de la carte s'y ajoutent, sauf en version réduite). */
  height: number;
  selectedStepId?: ID | null;
  /** Absent : le schéma est une simple image (aperçu d'une fiche). */
  onSelectStep?: (stepId: ID) => void;
  /** « Ouvrir » l'étape choisie (bas du plan, ou second toucher sur son point). */
  onOpenStep?: (stepId: ID) => void;
  /** Titre affiché en haut (« Plan simplifié du jour, sans Internet »). */
  title?: string;
  /** Version réduite (aperçu) : pastilles plus petites, ni étiquettes, ni échelle, ni en-tête. */
  compact?: boolean;
  accessibilityLabel: string;
  testID?: string;
}

const GRID_STEP = 40;
/** Dans un navigateur, un texte SVG sans police est dessiné avec empattements : on reprend celle de l'app. */
const FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' : undefined;
/** Zone de toucher d'une pastille : 44 pt, comme partout dans l'app. */
const TOUCH = 44;
const LABEL_FONT = 11;
const LABEL_HEIGHT = 18;
const DISTANCE_FONT = 10;
const DISTANCE_HEIGHT = 15;

/**
 * PLAN SIMPLIFIÉ de l'itinéraire : les étapes du jour placées selon leurs vraies positions GPS
 * (nord en haut), numérotées et reliées dans l'ordre des heures, avec l'heure et le nom de
 * chaque lieu, la distance entre deux étapes et une échelle. Dessiné par l'app avec
 * `react-native-svg` : aucun fond de carte, donc il marche SANS INTERNET. C'est aussi ce qui
 * s'affiche dans un navigateur, où la carte du téléphone n'existe pas.
 */
export function RouteSchema({
  markers,
  segments,
  height,
  selectedStepId = null,
  onSelectStep,
  onOpenStep,
  title,
  compact = false,
  accessibilityLabel,
  testID,
}: RouteSchemaProps) {
  const { colors, radius, spacing } = useTheme();
  const [width, setWidth] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => {
    const next = Math.round(event.nativeEvent.layout.width);
    if (next !== width) setWidth(next);
  };

  const bubble = compact ? 11 : 13;
  const drawing = useMemo(() => {
    if (width <= 0) return null;
    const box: SchemaBox = { width, height, padding: compact ? 30 : 40 };
    const points = markers.map((marker) => marker.point);
    // Un vol Paris → Rome suivi d'une journée à Rome : on cadre Rome, et Paris est posé au bord
    // du plan (sinon l'échelle serait de 200 km et toutes les étapes de Rome collées).
    const twoEnds = (stepId: ID) => markers.filter((other) => other.stepId === stepId).length > 1;
    const far = farSchemaKeys(markers.map((marker) => ({ key: marker.key, point: marker.point, transportEnd: twoEnds(marker.stepId) })));
    const local = markers.filter((marker) => !far.has(marker.key));
    const raw = projectToSchema(points, box, local.map((marker) => marker.point));
    const projected = raw.map((point, index) => (far.has(markers[index].key) ? clampToSchemaBox(point, box) : point));
    // Deux lieux très proches à l'échelle du dessin : on écarte les pastilles pour lire les numéros.
    const spread = spreadSchemaPoints(projected, bubble * 2 + 8, box);
    const positions = new Map<string, SchemaPoint>();
    markers.forEach((marker, index) => positions.set(marker.key, spread[index]));
    if (compact) return { positions, labels: [] as { marker: RouteMarker; rect: PlacedLabel; time: string; name: string }[], distances: [], scale: null };

    // Zones réservées : la boussole (haut droit) et l'échelle (bas gauche).
    const compass: SchemaRect = { x: width - 44, y: 0, width: 44, height: 50 };
    const scaleZone: SchemaRect = { x: 0, y: height - 34, width: 110, height: 34 };
    const maxChars = markers.length > 6 ? 12 : 20;
    const farMeters = (marker: RouteMarker) =>
      segments.find((segment) => segment.fromKey === marker.key || segment.toKey === marker.key)?.meters ?? 0;
    const texts = markers.map((marker) => ({
      time: marker.time,
      name: far.has(marker.key)
        ? t(marker.role === 'arrival' ? 'itinerary.map.schemaFarArrival' : 'itinerary.map.schemaFarStart', { distance: formatDistance(farMeters(marker)) })
        : marker.role === 'arrival'
          ? t('itinerary.map.schemaArrival')
          : shortenLabel(marker.title, maxChars),
    }));
    const sizes = texts.map((text) => ({
      width: estimateTextWidth(`${text.time} ${text.name}`.trim(), LABEL_FONT) + (text.time ? 14 : 10),
      height: LABEL_HEIGHT,
    }));
    const placed = placeSchemaLabels(spread, sizes, box, bubble, [compass, scaleZone]);
    // Une étiquette qui chevaucherait une autre est masquée (sauf l'étape choisie) : tout reste lisible,
    // et le bas du plan donne l'heure et le nom de l'étape touchée.
    const labels = markers
      .map((marker, index) => ({ marker, rect: placed[index], ...texts[index] }))
      .filter((label) => label.rect.clear || label.marker.stepId === selectedStepId);

    // Distances au milieu des traits, seulement quand elles ne gênent rien.
    const taken: SchemaRect[] = [
      compass,
      scaleZone,
      ...labels.map((label) => label.rect),
      ...spread.map((point) => ({ x: point.x - bubble, y: point.y - bubble, width: bubble * 2, height: bubble * 2 })),
    ];
    const distances: { key: string; rect: SchemaRect; text: string }[] = [];
    for (const segment of segments) {
      const from = positions.get(segment.fromKey);
      const to = positions.get(segment.toKey);
      if (!from || !to || far.has(segment.fromKey) || far.has(segment.toKey) || Math.hypot(to.x - from.x, to.y - from.y) < 70) continue;
      const text = formatDistance(segment.meters);
      const rect = midLabelRect(from, to, { width: estimateTextWidth(text, DISTANCE_FONT) + 10, height: DISTANCE_HEIGHT });
      if (!isFree(rect, taken)) continue;
      taken.push(rect);
      distances.push({ key: segment.key, rect, text });
    }
    const localIndexes = markers.map((marker, index) => (far.has(marker.key) ? -1 : index)).filter((index) => index >= 0);
    const scale = schemaScale(
      localIndexes.map((index) => points[index]),
      localIndexes.map((index) => raw[index]),
      64,
    );
    return { positions, labels, distances, scale };
  }, [markers, segments, width, height, compact, bubble, selectedStepId]);

  const gridLines = useMemo(() => {
    const lines: { key: string; x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let x = GRID_STEP; x < width; x += GRID_STEP) lines.push({ key: `v${x}`, x1: x, y1: 0, x2: x, y2: height });
    for (let y = GRID_STEP; y < height; y += GRID_STEP) lines.push({ key: `h${y}`, x1: 0, y1: y, x2: width, y2: y });
    return lines;
  }, [width, height]);

  const scale = drawing?.scale ?? null;
  const selected = selectedStepId ? markers.find((marker) => marker.stepId === selectedStepId && marker.role === 'stop') ?? markers.find((marker) => marker.stepId === selectedStepId) : undefined;

  const touch = (marker: RouteMarker) => {
    if (!onSelectStep) return;
    // Second toucher sur le point déjà choisi : on ouvre l'étape.
    if (marker.stepId === selectedStepId && onOpenStep) onOpenStep(marker.stepId);
    else onSelectStep(marker.stepId);
  };

  const canvas = (
    <View onLayout={onLayout} style={[styles.canvas, { height }]}>
      {width > 0 ? (
        <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} style={StyleSheet.absoluteFill}>
          <Svg width={width} height={height}>
            {gridLines.map((line) => (
              <Line key={line.key} x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2} stroke={colors.border} strokeWidth={1} opacity={0.6} />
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
                      opacity={0.85}
                    />
                  );
                })
              : null}

            {/* Distance entre deux étapes, au milieu du trait. */}
            {drawing?.distances.map((distance) => (
              <G key={`d-${distance.key}`}>
                <Rect
                  x={distance.rect.x}
                  y={distance.rect.y}
                  width={distance.rect.width}
                  height={distance.rect.height}
                  rx={distance.rect.height / 2}
                  fill={colors.surfaceAlt}
                  stroke={colors.border}
                  strokeWidth={1}
                />
                <SvgText
                  x={distance.rect.x + distance.rect.width / 2}
                  y={distance.rect.y + distance.rect.height / 2 + 3.5}
                  fontSize={DISTANCE_FONT}
                  fontWeight="600"
                  fontFamily={FONT}
                  textAnchor="middle"
                  fill={colors.textSecondary}>
                  {distance.text}
                </SvgText>
              </G>
            ))}

            {/* Petit trait de rappel entre chaque étiquette et sa pastille. */}
            {drawing?.labels.map(({ marker, rect }) => {
              const position = drawing.positions.get(marker.key);
              if (!position) return null;
              const x = Math.min(rect.x + rect.width, Math.max(rect.x, position.x));
              const y = Math.min(rect.y + rect.height, Math.max(rect.y, position.y));
              if (Math.hypot(x - position.x, y - position.y) <= bubble + 2) return null;
              return (
                <Line
                  key={`r-${marker.key}`}
                  x1={position.x}
                  y1={position.y}
                  x2={x}
                  y2={y}
                  stroke={marker.stepId === selectedStepId ? colors.accent : colors.textSecondary}
                  strokeWidth={1}
                  opacity={0.7}
                />
              );
            })}

            {/* Étiquettes « 10:00 Visite du Colisée ». */}
            {drawing?.labels.map(({ marker, rect, time, name }) => {
              const chosen = marker.stepId === selectedStepId;
              return (
                <G key={`l-${marker.key}`}>
                  <Rect
                    x={rect.x}
                    y={rect.y}
                    width={rect.width}
                    height={rect.height}
                    rx={6}
                    fill={colors.surface}
                    stroke={chosen ? colors.accent : colors.border}
                    strokeWidth={chosen ? 1.5 : 1}
                  />
                  <SvgText x={rect.x + 5} y={rect.y + rect.height / 2 + 4} fontSize={LABEL_FONT} fontFamily={FONT} fill={colors.text}>
                    {time ? (
                      <TSpan fontWeight="700" fill={chosen ? colors.accent : colors.primary}>
                        {`${time} `}
                      </TSpan>
                    ) : null}
                    <TSpan fontWeight="500">{name}</TSpan>
                  </SvgText>
                </G>
              );
            })}

            {/* Pastilles numérotées ; l'arrivée d'un transport est dessinée en creux. */}
            {drawing
              ? markers.map((marker) => {
                  const position = drawing.positions.get(marker.key);
                  if (!position) return null;
                  const chosen = marker.stepId === selectedStepId;
                  const hollow = marker.role === 'arrival';
                  const ink = chosen ? colors.accent : colors.primary;
                  return (
                    <G key={marker.key}>
                      {chosen ? (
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
                        fill={hollow ? ink : chosen ? colors.onAccent : colors.onPrimary}>
                        {String(marker.number)}
                      </SvgText>
                    </G>
                  );
                })
              : null}

            {/* Boussole : le nord est en haut. */}
            <G>
              <Circle cx={width - 22} cy={22} r={15} fill={colors.surface} stroke={colors.border} strokeWidth={1} />
              <Path d={`M ${width - 22} 10 l 5 11 l -5 -3 l -5 3 z`} fill={colors.accent} />
              <SvgText x={width - 22} y={33} fontSize={9} fontWeight="800" fontFamily={FONT} textAnchor="middle" fill={colors.text}>
                {t('itinerary.map.north')}
              </SvgText>
            </G>

            {/* Barre d'échelle. */}
            {scale ? (
              <G>
                <Rect x={6} y={height - 32} width={scale.pixels + 16} height={26} rx={6} fill={colors.surface} opacity={0.9} />
                <Line x1={14} y1={height - 12} x2={14 + scale.pixels} y2={height - 12} stroke={colors.text} strokeWidth={2} />
                <Line x1={14} y1={height - 16} x2={14} y2={height - 8} stroke={colors.text} strokeWidth={2} />
                <Line x1={14 + scale.pixels} y1={height - 16} x2={14 + scale.pixels} y2={height - 8} stroke={colors.text} strokeWidth={2} />
                <SvgText x={14} y={height - 19} fontSize={10} fontWeight="700" fontFamily={FONT} fill={colors.text}>
                  {formatDistance(scale.meters)}
                </SvgText>
              </G>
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

      {/* Zones tactiles posées sur les pastilles et leurs étiquettes (une pastille dessinée fait moins de 44 pt). */}
      {drawing && onSelectStep
        ? markers.map((marker) => {
            const position = drawing.positions.get(marker.key);
            if (!position) return null;
            const label = drawing.labels.find((candidate) => candidate.marker.key === marker.key)?.rect;
            const name = t(marker.role === 'arrival' ? 'itinerary.map.markerArrival' : 'itinerary.map.markerStop', {
              number: marker.number,
              title: marker.title,
            });
            return (
              <View key={marker.key} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
                {label ? (
                  <Pressable
                    onPress={() => touch(marker)}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={[styles.labelTouch, { left: label.x, top: label.y - 6, width: label.width, height: label.height + 12 }]}
                  />
                ) : null}
                <Pressable
                  onPress={() => touch(marker)}
                  accessibilityRole="button"
                  accessibilityLabel={marker.time ? `${name}, ${marker.time}` : name}
                  {...a11yState({ selected: marker.stepId === selectedStepId })}
                  style={[styles.touch, { left: position.x - TOUCH / 2, top: position.y - TOUCH / 2 }]}
                  testID={`itinerary-marker-${marker.number}${marker.role === 'arrival' ? '-arrival' : ''}`}
                />
              </View>
            );
          })
        : null}
    </View>
  );

  const frame = [styles.root, { backgroundColor: colors.surfaceAlt, borderRadius: radius.lg, borderColor: colors.border }];
  if (compact) {
    return (
      <View style={frame} testID={testID}>
        {canvas}
      </View>
    );
  }

  return (
    <View style={frame} testID={testID}>
      {title ? (
        <View style={[styles.header, { paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.sm }]}>
          <Icon name="compass-outline" size={18} tone="primary" />
          <View style={styles.flex}>
            <Text variant="footnote" weight="semibold" numberOfLines={1} testID="itinerary-schema-title">
              {title}
            </Text>
            <Text variant="caption" tone="secondary" numberOfLines={1}>
              {t('itinerary.map.schemaSubtitle')}
            </Text>
          </View>
        </View>
      ) : null}
      {canvas}
      {onSelectStep ? (
        <View
          style={[styles.footer, { borderTopColor: colors.border, paddingHorizontal: spacing.md, gap: spacing.sm, backgroundColor: colors.surface }]}
          testID="itinerary-schema-footer">
          {selected ? (
            <>
              <MapBubble number={selected.number} selected />
              <View style={styles.flex}>
                <Text variant="footnote" weight="semibold" tone="accent" numberOfLines={1}>
                  {selected.time}
                </Text>
                <Text variant="subhead" weight="semibold" numberOfLines={1} testID="itinerary-schema-selected">
                  {selected.title}
                </Text>
              </View>
              {onOpenStep ? (
                <Pressable
                  onPress={() => onOpenStep(selected.stepId)}
                  accessibilityRole="button"
                  accessibilityLabel={t('itinerary.map.schemaOpenLabel', { number: selected.number, title: selected.title })}
                  hitSlop={6}
                  style={({ pressed }) => [
                    styles.open,
                    { backgroundColor: pressed ? colors.pressed : colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: spacing.md, gap: 2 },
                  ]}
                  testID="itinerary-schema-open">
                  <Text variant="subhead" weight="semibold" tone="primary">
                    {t('itinerary.map.schemaOpen')}
                  </Text>
                  <Icon name="chevron-forward" size={16} tone="primary" />
                </Pressable>
              ) : null}
            </>
          ) : (
            <>
              <Icon name="hand-left-outline" size={18} tone="secondary" />
              <Text variant="footnote" tone="secondary" style={styles.flex}>
                {t('itinerary.map.schemaTouchHint')}
              </Text>
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  canvas: { width: '100%' },
  header: { flexDirection: 'row', alignItems: 'center' },
  footer: { flexDirection: 'row', alignItems: 'center', minHeight: 52, borderTopWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
  open: { flexDirection: 'row', alignItems: 'center', minHeight: 36 },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 6, padding: 24 },
  touch: { position: 'absolute', width: TOUCH, height: TOUCH },
  labelTouch: { position: 'absolute' },
});
