import { StyleSheet, View } from 'react-native';

import { Icon, Text, useTheme, type IconName } from '@/ui';

/** Un bout de la ligne : la ville (ou la gare) et l'heure ; pour un avion du radar, le code de l'aéroport à la place. */
export interface TripEnd {
  name: string;
  time: string;
}

export interface TripLineProps {
  from: TripEnd;
  to: TripEnd;
  /** Chemin déjà fait, de 0 à 1. */
  share: number;
  icon: IconName;
  color: string;
  /** « +10 min », écrit devant l'heure d'arrivée. */
  late?: string | null;
  /** Posé sur une image sombre : tout s'écrit en clair. */
  onMedia?: boolean;
  /** Sans les heures (petite carte). */
  compact?: boolean;
}

/** Un trajet en une ligne : les deux bouts, leurs heures, et le véhicule là où il en est. */
export function TripLine({ from, to, share, icon, color, late = null, onMedia = false, compact = false }: TripLineProps) {
  const { colors, spacing } = useTheme();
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
            <Icon name={icon} size={13} color={colors.onMedia} />
          </View>
        </View>
      </View>
      <View style={[styles.ends, { gap: spacing.md }]}>
        <View style={styles.flex}>
          <Text variant={compact ? 'footnote' : 'subhead'} weight="semibold" numberOfLines={compact ? 1 : 2} style={ink}>
            {from.name}
          </Text>
          {compact ? null : (
            <Text variant="footnote" tone="secondary" style={ink}>
              {from.time}
            </Text>
          )}
        </View>
        <View style={[styles.flex, styles.right]}>
          <Text variant={compact ? 'footnote' : 'subhead'} weight="semibold" align="right" numberOfLines={compact ? 1 : 2} style={ink}>
            {to.name}
          </Text>
          {compact ? null : (
            <View style={[styles.ends, { gap: spacing.xs }]}>
              {late ? (
                <Text variant="footnote" weight="semibold" tone="warning" style={ink}>
                  {late}
                </Text>
              ) : null}
              <Text variant="footnote" tone="secondary" align="right" style={ink}>
                {to.time}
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
