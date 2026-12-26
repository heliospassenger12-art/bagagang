import { StyleSheet, View } from 'react-native';

import { shareDone, type Journey } from '@/domain/journey';
import { Icon, Text, useTheme } from '@/ui';

import { rideTimes, VEHICLE_ICONS } from './journeyDisplay';

export interface RideLineProps {
  journey: Journey;
  now: number;
  /** Couleur du voyageur. */
  color: string;
  /** Posé sur une image sombre : tout s'écrit en clair. */
  onMedia?: boolean;
  /** Sans les heures (petite carte). */
  compact?: boolean;
}

/** Le trajet en une ligne : les deux villes, leurs heures, et le véhicule là où il en est. */
export function RideLine({ journey, now, color, onMedia = false, compact = false }: RideLineProps) {
  const { colors, spacing } = useTheme();
  const share = shareDone(journey, now);
  const { departure, arrival, late } = rideTimes(journey);
  const ink = onMedia ? { color: colors.onMedia } : null;
  const faint = onMedia ? colors.onMedia : colors.border;
  return (
    <View accessible={false} style={{ gap: spacing.xs }}>
      <View style={styles.track}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <View style={[styles.rail, { backgroundColor: faint, opacity: onMedia ? 0.45 : 1 }]} />
        <View style={[styles.done, { width: `${share * 100}%` }]} pointerEvents="none">
          <View style={[styles.fill, { backgroundColor: color }]} />
        </View>
        <View style={[styles.dot, styles.last, { borderColor: share >= 1 ? color : faint, backgroundColor: share >= 1 ? color : 'transparent' }]} />
        <View style={[styles.slider, { left: `${share * 100}%` }]} pointerEvents="none">
          <View style={[styles.vehicle, { backgroundColor: color }]}>
            <Icon name={VEHICLE_ICONS[journey.vehicle]} size={13} color={colors.onMedia} />
          </View>
        </View>
      </View>
      <View style={[styles.ends, { gap: spacing.md }]}>
        <View style={styles.flex}>
          <Text variant={compact ? 'footnote' : 'subhead'} weight="semibold" numberOfLines={1} style={ink}>
            {journey.from.name}
          </Text>
          {compact ? null : (
            <Text variant="footnote" tone="secondary" style={ink}>
              {departure}
            </Text>
          )}
        </View>
        <View style={[styles.flex, styles.right]}>
          <Text variant={compact ? 'footnote' : 'subhead'} weight="semibold" align="right" numberOfLines={1} style={ink}>
            {journey.to.name}
          </Text>
          {compact ? null : (
            <View style={[styles.ends, { gap: spacing.xs }]}>
              {late ? (
                <Text variant="footnote" weight="semibold" tone="warning" style={ink}>
                  {late}
                </Text>
              ) : null}
              <Text variant="footnote" tone="secondary" align="right" style={ink}>
                {arrival}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const DOT = 9;
const styles = StyleSheet.create({
  track: { height: 26, justifyContent: 'center', marginHorizontal: 13 },
  rail: { position: 'absolute', left: 0, right: 0, height: 3, borderRadius: 2 },
  done: { position: 'absolute', left: 0, height: 3 },
  fill: { flex: 1, borderRadius: 2 },
  dot: { position: 'absolute', left: -DOT / 2, width: DOT, height: DOT, borderRadius: DOT / 2 },
  last: { left: undefined, right: -DOT / 2, borderWidth: 2 },
  slider: { position: 'absolute', width: 0, alignItems: 'center' },
  vehicle: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  ends: { flexDirection: 'row', alignItems: 'baseline' },
  flex: { flex: 1, minWidth: 0 },
  right: { alignItems: 'flex-end' },
});
