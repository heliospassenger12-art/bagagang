import { useState, type ReactNode } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import type { DatedHappening, StayPeriod } from '@/domain/agenda';
import { formatDateRange } from '@/domain/dates';
import { HAPPENING_ICONS } from '@/features/agenda/agendaDisplay';
import { HappeningRow } from '@/features/agenda/HappeningRow';
import { formatCount, t, tn } from '@/i18n';
import { Chip, Divider, Icon, IconButton, Text, useTheme } from '@/ui';

import type { GlobeMarker } from './globeData';
import type { GlobeAgenda } from './useGlobeAgenda';

/** Ce que l'écran laisse à la liste : la carte garde la plus grande place. */
const LIST_SHARE = 0.27;

interface AgendaCardProps {
  agenda: GlobeAgenda;
  /** L'endroit touché : la liste ne montre que lui. */
  venue: GlobeMarker | null;
  info: ReactNode;
  onPeriod: (period: StayPeriod | null) => void;
  onPick: (item: DatedHappening) => void;
  onAll: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
}

/** La fiche de « En ce moment » : les dates, les genres, puis la liste de ce que la carte montre. */
export function AgendaCard({ agenda, venue, info, onPeriod, onPick, onAll, onLayout }: AgendaCardProps) {
  const { colors, spacing, radius } = useTheme();
  const { height } = useWindowDimensions();
  const [folded, setFolded] = useState(false);
  const { periods, period, window, kinds, kind, pickKind, high, state } = agenda;
  const list = venue?.events ?? agenda.list;
  const empty = high ? t('agenda.closer') : state === 'loading' ? t('agenda.loading') : state === 'offline' ? t('agenda.offline') : t('agenda.noneFar');
  const open = !folded && list.length > 0;

  return (
    <View
      style={[styles.card, { backgroundColor: colors.surface, borderRadius: radius.lg, borderColor: colors.border, paddingVertical: spacing.sm, gap: spacing.sm, shadowColor: colors.text }]}
      onLayout={onLayout}
      testID="globe-agenda">
      <View style={[styles.row, { gap: spacing.sm, paddingHorizontal: spacing.md }]}>
        <Icon name="calendar" size={20} color={colors.accentInk} />
        <View style={styles.flex}>
          <Text variant="headline" numberOfLines={1} accessibilityRole="header">
            {venue ? venue.label : t('globe.filters.agenda')}
          </Text>
          <Text variant="footnote" tone="secondary" numberOfLines={1} testID="globe-agenda-count">
            {[formatDateRange(window.start, window.end), high && !venue ? '' : tn('agenda.count', list.length, { count: formatCount(list.length) })].filter(Boolean).join(' · ')}
          </Text>
        </View>
        {venue ? (
          <IconButton icon="close" onPress={onAll} accessibilityLabel={t('agenda.all')} testID="globe-agenda-all" />
        ) : (
          <>
            {info}
            {list.length > 0 ? <IconButton icon={folded ? 'chevron-up' : 'chevron-down'} onPress={() => setFolded(!folded)} accessibilityLabel={t(folded ? 'agenda.unfold' : 'agenda.fold')} testID="globe-agenda-fold" /> : null}
          </>
        )}
      </View>
      {venue || periods.length === 0 ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs, paddingHorizontal: spacing.md }} testID="globe-agenda-periods">
          <Chip label={t('agenda.soon')} selected={period === 'soon'} onPress={() => onPeriod(null)} accessibilityLabel={t('agenda.soonA11y')} testID="globe-agenda-soon" />
          {periods.map((stay, index) => (
            <Chip
              key={stay.id}
              icon="location"
              label={`${stay.place} · ${shortRange(stay)}`}
              selected={period === stay.id}
              onPress={() => onPeriod(stay)}
              accessibilityLabel={t('agenda.stayA11y', { place: stay.place, dates: formatDateRange(stay.start, stay.end) })}
              testID={`globe-agenda-stay-${index}`}
            />
          ))}
        </ScrollView>
      )}
      {venue || folded || (kinds.length < 2 && !kind) ? null : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs, paddingHorizontal: spacing.md }} testID="globe-agenda-kinds">
          {(kind && !kinds.some((one) => one.kind === kind) ? [{ kind, count: 0 }, ...kinds] : kinds).map(({ kind: one, count }) => (
            <Chip
              key={one}
              icon={HAPPENING_ICONS[one]}
              label={high ? t(`agenda.kinds.${one}`) : `${t(`agenda.kinds.${one}`)} ${formatCount(count)}`}
              selected={kind === one}
              tone="accent"
              onPress={() => pickKind(kind === one ? null : one)}
              accessibilityLabel={t('agenda.kindA11y', { name: t(`agenda.kinds.${one}`), count })}
              testID={`globe-agenda-kind-${one}`}
            />
          ))}
        </ScrollView>
      )}
      {open ? (
        <FlatList
          data={list}
          keyExtractor={(item) => item.id}
          // La hauteur ne bouge pas avec le nombre : la carte au-dessus reste en place pendant que l'on glisse.
          style={{ height: Math.round(height * LIST_SHARE) }}
          initialNumToRender={6}
          ItemSeparatorComponent={Separator}
          renderItem={({ item, index }) => <HappeningRow item={item} start={window.start} onPress={() => onPick(item)} testID={`globe-event-${index}`} />}
          testID="globe-agenda-list"
        />
      ) : list.length === 0 ? (
        <Text variant="subhead" tone="secondary" style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.xs }} accessibilityLiveRegion="polite" testID="globe-agenda-empty">
          {empty}
        </Text>
      ) : null}
    </View>
  );
}

/** « 22–31 janv. » : l'année est déjà écrite au-dessus. */
const shortRange = ({ start, end }: StayPeriod) => formatDateRange(start, end).replace(/\s20\d\d$/, '');

const Separator = () => <Divider inset={80} />;

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
