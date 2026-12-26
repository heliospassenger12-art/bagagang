import { StyleSheet, View } from 'react-native';

import { destinationOf, lookOf, placeBetweenStops, progressOf, stopsUntil, type LivePlan, type LiveStop, type LiveVehicle } from '@/domain/liveTransit';
import { t, tn } from '@/i18n';
import { Button, Icon, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';
import { ageNote, timeLabel } from './liveDisplay';
import { LiveDot } from './LiveDot';
import type { DepartureTime } from './liveMap';
import { LivePanel } from './LivePanel';
import { VehicleStrip } from './VehicleStrip';

interface VehicleCardProps {
  plan: LivePlan;
  vehicle: LiveVehicle;
  /** Âge de sa position, en secondes. */
  age: number | null;
  /** Faux : le réseau ne le cite plus. */
  present: boolean;
  /** « Votre arrêt », s'il est sur son chemin. */
  mine: LiveStop | null;
  /** Son passage à cet arrêt, s'il est annoncé. */
  time: DepartureTime | null;
  timezone: string;
  following: boolean;
  /** Faux : la carte simple ne suit pas. */
  canFollow: boolean;
  onFollow: () => void;
  onStop: (index: number) => void;
  onClose: () => void;
}

/** Le véhicule choisi : où il va, où il en est, et combien d'arrêts avant le vôtre. */
export function VehicleCard({ plan, vehicle, age, present, mine, time, timezone, following, canFollow, onFollow, onStop, onClose }: VehicleCardProps) {
  const { spacing } = useTheme();
  const line = lookOf(vehicle.line, vehicle.report.routeId);
  const note = ageNote(age);
  const progress = progressOf(plan, vehicle);
  // Deux branches possibles : on dit le prochain arrêt, pas la suite.
  const ahead = vehicle.sure ? progress : null;
  const left = ahead && mine ? stopsUntil(ahead, mine.index) : null;
  const next = progress && progress.next >= 0 ? progress.stops[progress.next] : null;

  // On ne dit d'un véhicule qu'il sort de son trajet que si l'on connaît ce trajet.
  const drawn = !!vehicle.line && !vehicle.line.ways.some(({ straight }) => straight);
  let where = t(drawn ? 'live.off' : 'live.offUnknown');
  if (next) where = t(progress?.atStop ? 'live.at' : 'live.next', { name: next.name });
  else if (progress) where = t('live.ended');

  let yours = ahead && next ? t('live.pickStop') : '';
  if (mine) {
    if (left === 0) yours = t('live.here');
    else if (left === null) yours = t('live.passed');
    else yours = [t('live.yourStop', { name: mine.name }), time && timeLabel(time, timezone)].filter(Boolean).join(' · ');
  }

  return (
    <LivePanel
      onClose={onClose}
      testID="live-vehicle"
      head={
        <>
          <LineBadge line={line} size="lg" />
          <View style={styles.flex}>
            <Text variant="headline" numberOfLines={1} testID="live-vehicle-to">
              {destinationOf(plan, vehicle) ?? t('live.noDestination')}
            </Text>
            <View style={[styles.row, { gap: 6 }]}>
              <LiveDot beating={present && note.live} />
              <Text variant="footnote" weight="medium" tone={present && note.live ? 'success' : 'secondary'} numberOfLines={1}>
                {present ? note.text : t('live.lost')}
              </Text>
            </View>
          </View>
          {left ? (
            <View style={styles.count} accessible accessibilityLabel={tn('live.leftA11y', left)} testID="live-count">
              <Text variant="title" weight="bold" tone="accent" style={styles.tight} maxFontSizeMultiplier={1.2}>
                {left}
              </Text>
              <Text variant="caption" weight="semibold" tone="accent" maxFontSizeMultiplier={1.2}>
                {tn('live.left', left)}
              </Text>
            </View>
          ) : null}
        </>
      }>
      {ahead ? (
        <VehicleStrip key={`${vehicle.id} ${ahead.way.id}`} line={line} progress={ahead} place={placeBetweenStops(ahead, vehicle.along)} ms={vehicle.ms} mine={mine?.index ?? null} onStop={onStop} />
      ) : null}
      <View style={[styles.row, { gap: spacing.sm }]}>
        <View style={styles.flex}>
          <Text variant="subhead" weight="medium" numberOfLines={2} testID="live-vehicle-where">
            {where}
          </Text>
          {yours ? (
            <Text variant="footnote" tone={mine && left !== null ? 'accent' : 'secondary'} weight={left === 0 ? 'semibold' : 'regular'} numberOfLines={1} testID="live-vehicle-yours">
              {yours}
            </Text>
          ) : null}
        </View>
        {following ? (
          <View style={[styles.row, { gap: spacing.xs }]} testID="live-following">
            <Icon name="videocam" size={16} tone="primary" />
            <Text variant="footnote" tone="primary" weight="medium">
              {t('live.following')}
            </Text>
          </View>
        ) : canFollow ? (
          <Button title={t('live.follow')} icon="videocam-outline" size="sm" variant="tonal" onPress={onFollow} testID="live-follow" />
        ) : null}
      </View>
    </LivePanel>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  count: { alignItems: 'center', minWidth: 48 },
  tight: { lineHeight: 30 },
});
