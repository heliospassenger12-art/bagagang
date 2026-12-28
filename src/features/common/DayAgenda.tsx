import { useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { AGENDA_END_HOUR, AGENDA_HEIGHT, AGENDA_HOUR_HEIGHT, AGENDA_START_HOUR, layoutAgenda, nowOffset, type AgendaBox } from '@/domain/dayAgenda';
import type { ISODate, TimeZone } from '@/domain/types';
import { haptics } from '@/services/haptics';
import { a11yState, Icon, PressableScale, Text, tonePalette, useTheme, type IconName, type Tone } from '@/ui';
import { useHoldScroll, useLongPressDrag } from '@/ui/useHoldScroll';

export interface AgendaBlock {
  key: string;
  startsAt: string;
  endsAt: string;
  title: string;
  /** « 09:30 – 12:30 ». */
  time: string;
  icon: IconName;
  tone: Tone;
  /** Case vide : bord en pointillés, sans fond. */
  empty?: boolean;
  /** Proposition à garder ou non ; absent : rien à cocher. */
  checked?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  testID: string;
  /** Mot à droite d'une case vide (« Choisir »). */
  action?: string;
  /** Second geste, sous le titre (« Trouver où manger », « Voir »). */
  extra?: { label: string; onPress: () => void; testID: string; accessibilityLabel?: string };
  /** Bloc qu'on peut déplacer : appui long, puis glisser. */
  drag?: AgendaDrag;
}

/** Déplacer un bloc à la main. Les positions sont celles du doigt dans la fenêtre. */
export interface AgendaDrag {
  /** L'heure affichée pendant qu'on glisse de `dy` points (« 10:15 – 12:15 »). */
  timeAt: (dy: number) => string;
  onStart?: () => void;
  onMove?: (x: number, y: number) => void;
  /** Lâché : décalage (`dx`, `dy`) depuis le départ et position du doigt. */
  onDrop: (drop: { dx: number; dy: number; x: number; y: number }) => void;
}

const LONG_PRESS_MS = 350;

export const AGENDA_GUTTER = 44;
const GUTTER = AGENDA_GUTTER;
const HOURS = Array.from({ length: AGENDA_END_HOUR - AGENDA_START_HOUR + 1 }, (_, index) => AGENDA_START_HOUR + index);

/** Une journée en agenda, jusqu'à minuit, à partir de l'heure qui précède le premier bloc (au plus tôt 6 h) : les heures à gauche, chaque bloc à son heure et à sa durée. */
export function DayAgenda({
  day,
  today,
  timezone,
  blocks,
  skip,
  compact = false,
  hourHeight = AGENDA_HOUR_HEIGHT,
  testID,
}: {
  day: ISODate;
  today: ISODate;
  timezone: TimeZone;
  blocks: readonly AgendaBlock[];
  /** Plusieurs jours côte à côte : heures du matin masquées, les mêmes pour toutes les colonnes. */
  skip?: number;
  /** Colonne sans les heures à gauche (elles sont sur la première). */
  compact?: boolean;
  /** Hauteur d'une heure en points (60 par défaut) ; plus petite téléphone tourné, pour voir la journée entière. */
  hourHeight?: number;
  testID?: string;
}) {
  const { colors } = useTheme();
  const [now] = useState(() => new Date());
  const boxes = useMemo(() => new Map(layoutAgenda(blocks, day, timezone).map((box) => [box.key, box])), [blocks, day, timezone]);
  const nowAt = nowOffset(now, day, today, timezone);
  // Les heures vides du matin ne sont pas montrées : la grille commence une heure avant le premier bloc (8 h si la journée est vide).
  const firstTop = Math.min(...[...boxes.values()].map((box) => box.top), nowAt ?? Infinity);
  const skipped = skip ?? (Number.isFinite(firstTop) ? Math.max(0, Math.floor(firstTop / AGENDA_HOUR_HEIGHT) - 1) : 2);
  const zoom = hourHeight / AGENDA_HOUR_HEIGHT;
  const cut = skipped * hourHeight;

  return (
    <View style={[styles.grid, { height: AGENDA_HEIGHT * zoom + 20 - cut }]} testID={testID}>
      {HOURS.filter((hour) => hour >= AGENDA_START_HOUR + skipped).map((hour) => (
        <View key={hour} style={[styles.hour, { top: (hour - AGENDA_START_HOUR) * hourHeight - cut }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {compact ? null : (
            <Text variant="caption" tone="secondary" maxFontSizeMultiplier={1.2} style={styles.hourText}>
              {`${hour % 24} h`}
            </Text>
          )}
          <View style={[styles.line, { backgroundColor: colors.border }]} />
        </View>
      ))}
      <View style={[styles.blocks, { top: 10 - cut, left: compact ? 4 : GUTTER }]}>
        {blocks.map((block) => {
          const box = boxes.get(block.key);
          return box ? <Block key={block.key} block={block} box={zoom === 1 ? box : { ...box, top: box.top * zoom, height: Math.max(30, box.height * zoom) }} zoom={zoom} /> : null;
        })}
        {nowAt === null ? null : (
          <View style={[styles.now, { top: nowAt * zoom - 1, backgroundColor: colors.danger }]} testID="agenda-now">
            <View style={[styles.nowDot, { backgroundColor: colors.danger }]} />
          </View>
        )}
      </View>
    </View>
  );
}

function Block({ block, box, zoom }: { block: AgendaBlock; box: AgendaBox; zoom: number }) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const palette = tonePalette(theme, block.tone);
  const off = block.checked === false;
  const percent = (value: number): DimensionValue => `${(value / box.columns) * 100}%`;
  const narrow = box.columns > 1;
  // Bloc bas : tout sur une ligne. Second geste : seulement s'il reste 44 points sous le titre.
  const low = box.height < 56;
  const withExtra = !!block.extra && box.height >= 86;
  const icon: IconName = block.checked === undefined ? block.icon : block.checked ? 'checkmark-circle' : 'ellipse-outline';

  // Appui long puis glisser : le bloc suit le doigt. Le toucher qui termine un déplacement ne coche rien.
  const [move, setMove] = useState<{ dx: number; dy: number } | null>(null);
  const droppedAt = useRef(0);
  const holdScroll = useHoldScroll();
  const drag = block.drag;
  const pan = useLongPressDrag({
    disableReanimated: true,
    enabled: !!drag,
    activateAfterLongPress: LONG_PRESS_MS,
    onActivate: () => {
      haptics.medium();
      holdScroll(true);
      setMove({ dx: 0, dy: 0 });
      drag?.onStart?.();
    },
    onUpdate: (event) => {
      setMove({ dx: event.translationX, dy: event.translationY });
      drag?.onMove?.(event.absoluteX, event.absoluteY);
    },
    onDeactivate: (event) => {
      droppedAt.current = Date.now();
      setMove(null);
      drag?.onDrop({ dx: event.translationX, dy: event.translationY / zoom, x: event.absoluteX, y: event.absoluteY });
    },
    onFinalize: () => {
      holdScroll(false);
      setMove(null);
    },
  });
  const press = () => {
    if (Date.now() - droppedAt.current > 400) block.onPress();
  };
  const time = move && drag ? drag.timeAt(move.dy / zoom) : block.time;

  const main: ReactNode = (
    <PressableScale
      onPress={press}
      accessibilityRole={block.checked === undefined ? 'button' : 'checkbox'}
      accessibilityLabel={block.accessibilityLabel}
      {...(block.checked === undefined ? {} : a11yState({ checked: block.checked }))}
      style={[styles.main, zoom < 1 ? styles.mainSmall : null, { paddingHorizontal: spacing.sm, gap: spacing.xs + 2 }, box.height > 100 && !withExtra ? styles.mainTop : null]}
      testID={block.testID}>
      <View style={styles.flex}>
        <Text variant="subhead" weight={block.empty ? 'regular' : 'semibold'} tone={block.empty || off ? 'secondary' : 'default'} numberOfLines={low || withExtra ? 1 : 2}>
          {low && !narrow ? `${block.title} · ${time}` : block.title}
        </Text>
        {low ? null : (
          <Text variant="caption" tone={move ? 'primary' : 'secondary'} weight={move ? 'semibold' : 'regular'} numberOfLines={1}>
            {time}
          </Text>
        )}
      </View>
      {block.action && !narrow ? (
        <Text variant="subhead" weight="semibold" tone="primary">
          {block.action}
        </Text>
      ) : null}
      <Icon name={icon} size={narrow ? 18 : 22} color={off || block.empty ? colors.textSecondary : palette.fg} />
    </PressableScale>
  );

  return (
    <GestureDetector gesture={pan}>
    <View
      style={[
        styles.block,
        move ? [styles.moving, { transform: [{ translateX: move.dx }, { translateY: move.dy }, { scale: 1.03 }], shadowColor: colors.text }] : null,
        {
          top: box.top,
          height: box.height,
          left: percent(box.column),
          width: percent(1),
          borderRadius: radius.md,
          backgroundColor: block.empty || off ? colors.surface : palette.soft,
          borderColor: block.empty || off ? colors.border : palette.fg,
          borderStyle: block.empty || off ? 'dashed' : 'solid',
        },
        narrow ? styles.narrow : null,
      ]}>
      {main}
      {withExtra && block.extra ? (
        <PressableScale
          onPress={block.extra.onPress}
          accessibilityRole="button"
          accessibilityLabel={block.extra.accessibilityLabel ?? block.extra.label}
          style={[styles.extra, { paddingHorizontal: spacing.sm }]}
          testID={block.extra.testID}>
          <Text variant="footnote" weight="semibold" tone="primary" numberOfLines={1}>
            {block.extra.label}
          </Text>
        </PressableScale>
      ) : null}
    </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  // Place pour le chiffre du haut (6 h) et du bas (minuit), centrés sur leur ligne.
  grid: { height: AGENDA_HEIGHT + 20, marginTop: 4 },
  hour: { position: 'absolute', left: 0, right: 0, height: 20, flexDirection: 'row', alignItems: 'center' },
  hourText: { width: GUTTER - 8, textAlign: 'right', marginRight: 8 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  // Remontée des heures masquées, cette zone déborde sur les onglets des jours : seuls ses blocs prennent le doigt.
  blocks: { position: 'absolute', top: 10, left: GUTTER, right: 0, height: AGENDA_HEIGHT, pointerEvents: 'box-none' },
  block: { position: 'absolute', borderWidth: 1, borderLeftWidth: 4, overflow: 'hidden' },
  narrow: { borderLeftWidth: 3 },
  moving: { zIndex: 10, opacity: 0.92, shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  mainSmall: { minHeight: 28 },
  main: { flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center' },
  mainTop: { alignItems: 'flex-start', paddingTop: 10 },
  flex: { flex: 1, minWidth: 0 },
  extra: { height: 44, justifyContent: 'center' },
  now: { position: 'absolute', left: 0, right: 0, height: 2, pointerEvents: 'none' },
  nowDot: { position: 'absolute', left: -5, top: -4, width: 10, height: 10, borderRadius: 5 },
});
