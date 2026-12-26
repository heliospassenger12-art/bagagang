import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import type { LiveLine, LiveStop } from '@/domain/liveTransit';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';
import { thenLabel, timeLabel } from './liveDisplay';
import type { Departure } from './liveMap';
import { LivePanel } from './LivePanel';

interface StopCardProps {
  stop: LiveStop;
  /** Toutes celles qui passent à cet endroit. */
  lines: readonly LiveLine[];
  /** `null` : le réseau n'a pas encore répondu. */
  departures: readonly Departure[] | null;
  failing: boolean;
  /** Nom du réseau : c'est lui qui annonce les passages. */
  brand: string;
  /** Vrai : ce réseau ne publie aucune heure de passage. */
  untold?: boolean;
  /** Vrai : un métro passe ici, et le réseau n'en dit rien. */
  silentMetro?: boolean;
  timezone: string;
  /** Hauteur que la fiche peut prendre avant de défiler. */
  maxHeight: number;
  /** Vrai si le véhicule de ce passage est sur la carte. */
  onMap: (tripId: string | null) => boolean;
  onPick: (departure: Departure) => void;
  onLine: (line: LiveLine) => void;
  onClose: () => void;
}

/** Un arrêt : ses lignes et ses prochains départs. Toucher un départ montre le véhicule qui arrive. */
export function StopCard({ stop, lines, departures, untold = false, failing, brand, silentMetro = false, timezone, maxHeight, onMap, onPick, onLine, onClose }: StopCardProps) {
  const { colors, spacing } = useTheme();
  return (
    <LivePanel
      onClose={onClose}
      testID="live-stop"
      head={
        <>
          <View style={[styles.sign, { backgroundColor: colors.primarySoft }]}>
            <Icon name="location" size={20} tone="primary" />
          </View>
          <View style={styles.flex}>
            <Text variant="headline" numberOfLines={1} testID="live-stop-name">
              {stop.name}
            </Text>
            <Text variant="footnote" tone="secondary">
              {t(untold ? 'live.linesHere' : 'live.departures')}
            </Text>
          </View>
        </>
      }>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.lines} contentContainerStyle={{ gap: spacing.xs }}>
        {lines.map((line) => (
          <PressableScale key={line.id} onPress={() => onLine(line)} haptic="selection" hitSlop={9} accessibilityRole="button" accessibilityLabel={`${t(`live.kind.${line.kind}`)} ${line.name}`} testID={`live-stop-line-${line.id}`}>
            <LineBadge line={line} size="sm" />
          </PressableScale>
        ))}
      </ScrollView>
      {departures && departures.length > 0 ? (
        <ScrollView style={{ maxHeight }} contentContainerStyle={{ gap: spacing.xs }} showsVerticalScrollIndicator={false}>
          {departures.map((departure, index) => (
            <DepartureRow key={departure.key} departure={departure} first={index === 0} timezone={timezone} onMap={onMap(departure.times[0].tripId)} onPress={() => onPick(departure)} />
          ))}
        </ScrollView>
      ) : (
        <View style={[styles.empty, { gap: spacing.sm }]}>
          {departures || failing || untold ? <Icon name={untold ? 'time-outline' : departures ? 'moon-outline' : 'cloud-offline-outline'} size={18} tone="tertiary" /> : <ActivityIndicator color={colors.primary} />}
          <Text variant="subhead" tone="secondary" style={styles.flex} testID="live-stop-empty">
            {untold ? t('live.untold', { brand }) : departures ? t(silentMetro ? 'live.noMetro' : 'live.noDepartures', { brand }) : t(failing ? 'live.boardSilent' : 'live.connecting')}
          </Text>
        </View>
      )}
    </LivePanel>
  );
}

/** Un départ. Le premier est écrit en grand, sur la couleur de sa ligne. */
function DepartureRow({ departure, first, timezone, onMap, onPress }: { departure: Departure; first: boolean; timezone: string; onMap: boolean; onPress: () => void }) {
  const { colors, radius, spacing } = useTheme();
  const { line, to, times } = departure;
  const time = timeLabel(times[0], timezone);
  const how = t(times[0].live ? 'live.realTime' : 'live.planned');
  const then = thenLabel(times, timezone);
  const ink = first ? line.textColor : undefined;
  return (
    <PressableScale
      onPress={onPress}
      disabled={!onMap}
      disabledOpacity={1}
      haptic="selection"
      accessibilityRole={onMap ? 'button' : 'text'}
      accessibilityLabel={[t('live.departureA11y', { kind: t(`live.kind.${line.kind}`), name: line.name, to, time, how }), then, onMap ? t('live.seeOnMapA11y') : ''].filter(Boolean).join('. ')}
      style={[
        styles.row,
        { gap: spacing.md, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: first ? spacing.md : spacing.sm, backgroundColor: first ? line.color : colors.surfaceAlt },
      ]}
      testID={first ? 'live-departure-first' : 'live-departure'}>
      {first ? null : <LineBadge line={line} size="sm" />}
      <View style={styles.flex}>
        {first ? (
          <Text variant="caption" weight="bold" style={{ color: ink }} numberOfLines={1}>
            {`${t(`live.kind.${line.kind}`)} ${line.name}`}
          </Text>
        ) : null}
        <Text variant={first ? 'headline' : 'subhead'} weight="semibold" style={ink ? { color: ink } : null} numberOfLines={1}>
          {to}
        </Text>
        <View style={[styles.row, { gap: 5 }]}>
          <Icon name={times[0].live ? 'radio' : 'time-outline'} size={13} color={ink ?? (times[0].live ? colors.success : colors.textTertiary)} />
          <Text variant="caption" tone="secondary" style={ink ? [styles.soft, { color: ink }] : null} numberOfLines={1}>
            {[how, then].filter(Boolean).join(' · ')}
          </Text>
        </View>
      </View>
      <Text variant={first ? 'title2' : 'headline'} weight="bold" style={ink ? { color: ink } : null}>
        {time}
      </Text>
      {onMap ? <Icon name="chevron-forward" size={18} color={ink ?? colors.textTertiary} /> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  sign: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  lines: { flexGrow: 0 },
  empty: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  soft: { opacity: 0.9 },
});
