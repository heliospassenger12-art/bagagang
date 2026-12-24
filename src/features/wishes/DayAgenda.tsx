import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';

import { AGENDA_END_HOUR, AGENDA_HEIGHT, AGENDA_HOUR_HEIGHT, AGENDA_START_HOUR, layoutAgenda, nowOffset, type AgendaBox } from '@/domain/dayAgenda';
import type { ISODate, TimeZone } from '@/domain/types';
import { a11yState, Icon, PressableScale, Text, tonePalette, useTheme, type IconName, type Tone } from '@/ui';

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
}

const GUTTER = 44;
const HOURS = Array.from({ length: AGENDA_END_HOUR - AGENDA_START_HOUR + 1 }, (_, index) => AGENDA_START_HOUR + index);

/** Une journée en agenda, jusqu'à minuit, à partir de l'heure qui précède le premier bloc (au plus tôt 6 h) : les heures à gauche, chaque bloc à son heure et à sa durée. */
export function DayAgenda({ day, today, timezone, blocks, testID }: { day: ISODate; today: ISODate; timezone: TimeZone; blocks: readonly AgendaBlock[]; testID?: string }) {
  const { colors } = useTheme();
  const [now] = useState(() => new Date());
  const boxes = useMemo(() => new Map(layoutAgenda(blocks, day, timezone).map((box) => [box.key, box])), [blocks, day, timezone]);
  const nowAt = nowOffset(now, day, today, timezone);
  // Les heures vides du matin ne sont pas montrées : la grille commence une heure avant le premier bloc (8 h si la journée est vide).
  const firstTop = Math.min(...[...boxes.values()].map((box) => box.top), nowAt ?? Infinity);
  const skipped = Number.isFinite(firstTop) ? Math.max(0, Math.floor(firstTop / AGENDA_HOUR_HEIGHT) - 1) : 2;
  const cut = skipped * AGENDA_HOUR_HEIGHT;

  return (
    <View style={[styles.grid, { height: AGENDA_HEIGHT + 20 - cut }]} testID={testID}>
      {HOURS.filter((hour) => hour >= AGENDA_START_HOUR + skipped).map((hour) => (
        <View key={hour} style={[styles.hour, { top: (hour - AGENDA_START_HOUR) * AGENDA_HOUR_HEIGHT - cut }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text variant="caption" tone="secondary" maxFontSizeMultiplier={1.2} style={styles.hourText}>
            {`${hour % 24} h`}
          </Text>
          <View style={[styles.line, { backgroundColor: colors.border }]} />
        </View>
      ))}
      <View style={[styles.blocks, { top: 10 - cut }]}>
        {blocks.map((block) => {
          const box = boxes.get(block.key);
          return box ? <Block key={block.key} block={block} box={box} /> : null;
        })}
        {nowAt === null ? null : (
          <View style={[styles.now, { top: nowAt - 1, backgroundColor: colors.danger }]} testID="agenda-now">
            <View style={[styles.nowDot, { backgroundColor: colors.danger }]} />
          </View>
        )}
      </View>
    </View>
  );
}

function Block({ block, box }: { block: AgendaBlock; box: AgendaBox }) {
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

  const main: ReactNode = (
    <PressableScale
      onPress={block.onPress}
      accessibilityRole={block.checked === undefined ? 'button' : 'checkbox'}
      accessibilityLabel={block.accessibilityLabel}
      {...(block.checked === undefined ? {} : a11yState({ checked: block.checked }))}
      style={[styles.main, { paddingHorizontal: spacing.sm, gap: spacing.xs + 2 }, box.height > 100 && !withExtra ? styles.mainTop : null]}
      testID={block.testID}>
      <View style={styles.flex}>
        <Text variant="subhead" weight={block.empty ? 'regular' : 'semibold'} tone={block.empty || off ? 'secondary' : 'default'} numberOfLines={low || withExtra ? 1 : 2}>
          {low && !narrow ? `${block.title} · ${block.time}` : block.title}
        </Text>
        {low ? null : (
          <Text variant="caption" tone="secondary" numberOfLines={1}>
            {block.time}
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
    <View
      style={[
        styles.block,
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
  );
}

const styles = StyleSheet.create({
  // Place pour le chiffre du haut (6 h) et du bas (minuit), centrés sur leur ligne.
  grid: { height: AGENDA_HEIGHT + 20, marginTop: 4 },
  hour: { position: 'absolute', left: 0, right: 0, height: 20, flexDirection: 'row', alignItems: 'center' },
  hourText: { width: GUTTER - 8, textAlign: 'right', marginRight: 8 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  blocks: { position: 'absolute', top: 10, left: GUTTER, right: 0, height: AGENDA_HEIGHT },
  block: { position: 'absolute', borderWidth: 1, borderLeftWidth: 4, overflow: 'hidden' },
  narrow: { borderLeftWidth: 3 },
  main: { flex: 1, minHeight: 42, flexDirection: 'row', alignItems: 'center' },
  mainTop: { alignItems: 'flex-start', paddingTop: 10 },
  flex: { flex: 1, minWidth: 0 },
  extra: { height: 44, justifyContent: 'center' },
  now: { position: 'absolute', left: 0, right: 0, height: 2, pointerEvents: 'none' },
  nowDot: { position: 'absolute', left: -5, top: -4, width: 10, height: 10, borderRadius: 5 },
});
