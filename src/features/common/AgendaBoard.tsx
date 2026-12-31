import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { AGENDA_HOUR_HEIGHT, agendaOffset, moveSpan } from '@/domain/dayAgenda';
import { formatDayLong, formatDayShort, formatTime } from '@/domain/dates';
import { slotOf } from '@/domain/places';
import type { ISODate, TimeZone } from '@/domain/types';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { Chip, Icon, PressableScale, Text, useTheme, useToast, type IconName, type Tone } from '@/ui';

import { AGENDA_GUTTER, DayAgenda, type AgendaBlock } from './DayAgenda';

export interface AgendaEntry {
  key: string;
  startsAt: string;
  endsAt: string;
  /** Personne n'a dit quand cela finit : le bloc prend une heure, mais seul le début est écrit. */
  open?: boolean;
  title: string;
  icon: IconName;
  tone: Tone;
  onPress: () => void;
  testID: string;
  /** Présent : le bloc se déplace (appui long puis glisser). Reçoit ses nouvelles heures. */
  onMove?: (span: { startsAt: string; endsAt: string }) => void;
}

/** Prévu ce jour-là, sans heure connue : une ligne au-dessus de la grille, jamais un bloc à minuit. */
export interface AgendaNote {
  key: string;
  day: ISODate;
  title: string;
  /** « Heure à préciser ». */
  note: string;
  icon: IconName;
  onPress: () => void;
  testID: string;
}

interface DayRect {
  day: string;
  x: number;
  y: number;
  width: number;
  height: number;
}
const dayAt = (rects: readonly DayRect[], x: number, y: number) =>
  rects.find((rect) => x >= rect.x && x <= rect.x + rect.width && y >= rect.y - 8 && y <= rect.y + rect.height + 8)?.day ?? null;
/** Téléphone tourné : une heure tient en 34 points, la journée entière se voit presque d'un coup. */
export const WIDE_HOUR = 34;
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * Des journées en agenda, avec des blocs qu'on déplace : une journée à la fois en portrait (les dates au-dessus),
 * jusqu'à quatre côte à côte téléphone tourné. Appui long puis glisser : autre heure (pas de 15 min) ; franchement à
 * gauche ou à droite : la veille ou le lendemain ; lâché sur une date : ce jour-là, aux mêmes heures.
 */
export function AgendaBoard({
  days,
  today,
  timezone,
  entries,
  notes = [],
  initialDay,
  dayInfo,
  testID,
}: {
  days: readonly ISODate[];
  today: ISODate;
  timezone: TimeZone;
  entries: readonly AgendaEntry[];
  notes?: readonly AgendaNote[];
  initialDay?: ISODate;
  /** Une précision sous les dates (la météo du jour), téléphone droit seulement : tourné, la place manque en hauteur. */
  dayInfo?: (day: ISODate) => ReactNode;
  testID: string;
}) {
  const { spacing, colors } = useTheme();
  const toast = useToast();
  const window = useWindowDimensions();
  const sideBySide = days.length > 1 && window.width > window.height && window.width >= 560;
  const columnWidth = Math.max(150, Math.floor((window.width - spacing.lg * 2 - AGENDA_GUTTER) / Math.min(days.length, 4)));
  const [picked, setPicked] = useState<ISODate | null>(null);
  const [hoverDay, setHoverDay] = useState<string | null>(null);
  const [dragDay, setDragDay] = useState<string | null>(null);
  const tabs = useRef(new Map<string, { measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void } | null>());
  const rects = useRef<DayRect[]>([]);

  const notesOf = (day: ISODate) => notes.filter((item) => item.day === day);
  // Côte à côte, chaque colonne garde la même place au-dessus de sa grille : les heures restent alignées.
  const noteRows = Math.max(0, ...days.map((day) => notesOf(day).length));
  const shown = picked && days.includes(picked) ? picked : initialDay && days.includes(initialDay) ? initialDay : days[0];
  const dayOf = (entry: AgendaEntry) => slotOf(entry.startsAt, timezone).day;

  // Ces fonctions ne lisent les repères (`tabs`, `rects`) qu'au moment du geste, jamais pendant l'affichage.
  /* eslint-disable react-hooks/refs */
  const blocksOf = (day: ISODate): AgendaBlock[] =>
    entries
      .filter((entry) => dayOf(entry) === day)
      .map((entry): AgendaBlock => {
        const hours = (span: { startsAt: string; endsAt: string }) => (entry.open ? formatTime(span.startsAt, timezone) : `${formatTime(span.startsAt, timezone)} – ${formatTime(span.endsAt, timezone)}`);
        const time = hours(entry);
        const { onMove } = entry;
        return {
          key: entry.key,
          startsAt: entry.startsAt,
          endsAt: entry.endsAt,
          title: entry.title,
          time,
          icon: entry.icon,
          tone: entry.tone,
          onPress: entry.onPress,
          accessibilityLabel: `${time} : ${entry.title}`,
          testID: entry.testID,
          drag: onMove
            ? {
                timeAt: (dy) => hours(moveSpan(entry, day, dy, timezone)),
                onStart: () => {
                  setDragDay(day);
                  rects.current = [];
                  tabs.current.forEach((node, tab) => node?.measureInWindow((x, y, width, height) => rects.current.push({ day: tab, x, y, width, height })));
                },
                onMove: (x, y) => setHoverDay(dayAt(rects.current, x, y)),
                onDrop: ({ dx, dy, x, y }) => {
                  setHoverDay(null);
                  setDragDay(null);
                  const index = days.indexOf(day);
                  const onTab = dayAt(rects.current, x, y);
                  const sideways = Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy);
                  const target = sideBySide ? days[index + Math.round(dx / columnWidth)] : (onTab ?? (sideways ? days[index + (dx < 0 ? -1 : 1)] : day));
                  if (!target) {
                    haptics.warning();
                    return;
                  }
                  const span = moveSpan(entry, target, target === day || sideBySide ? dy : 0, timezone);
                  if (target === day && span.startsAt === entry.startsAt) return;
                  onMove(span);
                  haptics.success();
                  if (target !== day && !sideBySide) {
                    setPicked(target);
                    toast.show(t('wishes.organizeScreen.movedTo', { day: formatDayLong(target) }));
                  }
                },
              }
            : undefined,
        };
      });
  /* eslint-enable react-hooks/refs */

  if (!shown) return null;
  const hint = (
    <Text variant="footnote" tone="secondary">
      {t('common.agenda.hint')}
      {!sideBySide && days.length > 1 ? ` ${t('wishes.organizeScreen.turnHint')}` : ''}
    </Text>
  );

  if (sideBySide) {
    // Heures du matin masquées : les mêmes pour toutes les colonnes (une heure avant le tout premier bloc).
    const tops = entries.map((entry) => agendaOffset(entry.startsAt, dayOf(entry), timezone));
    const skip = tops.length > 0 ? Math.max(0, Math.floor(Math.max(0, Math.min(...tops)) / AGENDA_HOUR_HEIGHT) - 1) : 2;
    return (
      <View style={{ gap: spacing.sm }} testID={`${testID}-week`}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -spacing.lg }} contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
          {days.map((day, index) => (
            <View key={day} style={{ width: columnWidth + (index === 0 ? AGENDA_GUTTER : 0), zIndex: dragDay === day ? 10 : 0 }} testID={`${testID}-day-${day}`}>
              <Text variant="subhead" weight="semibold" tone={day === today ? 'primary' : 'default'} numberOfLines={1} accessibilityRole="header" style={{ marginLeft: index === 0 ? AGENDA_GUTTER : 4 }}>
                {capitalize(formatDayShort(day))}
              </Text>
              {noteRows > 0 ? (
                <View style={{ height: noteRows * NOTE_HEIGHT, marginLeft: index === 0 ? AGENDA_GUTTER : 4 }}>
                  {notesOf(day).map((item) => (
                    <NoteLine key={item.key} item={item} short />
                  ))}
                </View>
              ) : null}
              <DayAgenda day={day} today={today} timezone={timezone} blocks={blocksOf(day)} skip={skip} compact={index > 0} hourHeight={WIDE_HOUR} testID={`${testID}-grid-${day}`} />
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ gap: spacing.sm }} testID={`${testID}-day-${shown}`}>
      {days.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -spacing.lg }} contentContainerStyle={{ gap: spacing.xs, paddingHorizontal: spacing.lg - 2 }} accessibilityRole="tablist" testID={`${testID}-days`}>
          {days.map((day) => (
            <View
              key={day}
              ref={(node) => {
                tabs.current.set(day, node);
              }}
              collapsable={false}
              style={[styles.dayTab, { borderColor: hoverDay === day ? colors.primary : 'transparent' }]}>
              <Chip label={capitalize(formatDayShort(day))} selected={day === shown} onPress={() => setPicked(day)} role="tab" accessibilityLabel={formatDayLong(day)} testID={`${testID}-tab-${day}`} />
            </View>
          ))}
        </ScrollView>
      ) : null}
      {dayInfo?.(shown)}
      {hint}
      {notesOf(shown).map((item) => (
        <NoteLine key={item.key} item={item} />
      ))}
      <DayAgenda day={shown} today={today} timezone={timezone} blocks={blocksOf(shown)} testID={`${testID}-grid`} />
    </View>
  );
}

/** Hauteur d'une ligne « Heure à préciser », pour garder les colonnes alignées. */
export const NOTE_HEIGHT = 44;

export function NoteLine({ item, short = false }: { item: AgendaNote; short?: boolean }) {
  const { colors, radius, spacing } = useTheme();
  return (
    <PressableScale
      onPress={item.onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.note} : ${item.title}`}
      style={[styles.note, { gap: spacing.sm, paddingHorizontal: spacing.sm, borderColor: colors.border, borderRadius: radius.md, backgroundColor: colors.surface }]}
      testID={item.testID}>
      <Icon name={item.icon} size={18} tone="secondary" />
      <Text variant="subhead" weight="semibold" numberOfLines={1} style={styles.noteTitle}>
        {item.title}
      </Text>
      {short ? null : (
        <Text variant="caption" tone="secondary">
          {item.note}
        </Text>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  note: { height: NOTE_HEIGHT, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderStyle: 'dashed' },
  noteTitle: { flex: 1, minWidth: 0 },
  dayTab: { borderWidth: 2, borderRadius: 999, padding: 1 },
});
