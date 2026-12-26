import { ScrollView, StyleSheet, View } from 'react-native';

import { formatDistance } from '@/domain/itinerary';
import type { LineLook, LiveStop } from '@/domain/liveTransit';
import { t } from '@/i18n';
import { Icon, InfoButton, PressableScale, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';
import { LivePanel } from './LivePanel';

interface IdleCardProps {
  /** D'où l'on compte : « Près du logement », « Près de vous »… */
  place: string;
  near: readonly { stop: LiveStop; metres: number }[];
  /** Le véhicule le plus proche : on peut toujours en voir un rouler, même loin de l'écran. */
  ride: { id: string; line: LineLook; to: string | null; metres: number } | null;
  /** Ce qu'il faut savoir avant de s'y fier : un plan périmé. */
  notice: string | null;
  info: { title: string; lines: readonly string[] };
  onStop: (index: number) => void;
  onRide: (vehicleId: string) => void;
}

/** Rien n'est choisi : quoi toucher, le véhicule et les arrêts les plus proches. */
export function IdleCard({ place, near, ride, notice, info, onStop, onRide }: IdleCardProps) {
  const { colors, radius, spacing } = useTheme();
  const chip = [styles.chip, { gap: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md }];
  return (
    <LivePanel
      testID="live-idle"
      head={
        <>
          <Icon name="hand-left-outline" size={18} tone="primary" />
          <Text variant="subhead" weight="medium" style={styles.flex} numberOfLines={2}>
            {t('live.hint')}
          </Text>
          <InfoButton title={info.title} lines={info.lines} testID="live-info" />
        </>
      }>
      {notice ? (
        <View style={[styles.notice, { gap: spacing.xs }]} testID="live-old-plan">
          <Icon name="alert-circle-outline" size={16} tone="warning" />
          <Text variant="footnote" tone="secondary" style={styles.flex}>
            {notice}
          </Text>
        </View>
      ) : null}
      {near.length > 0 || ride ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="caption" tone="secondary" weight="semibold" accessibilityRole="header">
            {place}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.still, { marginHorizontal: -spacing.md }]} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.md }}>
            {ride ? (
              <PressableScale
                onPress={() => onRide(ride.id)}
                haptic="selection"
                accessibilityRole="button"
                accessibilityLabel={t('live.rideA11y', { kind: t(`live.kind.${ride.line.kind}`), name: ride.line.name, to: ride.to ?? t('live.noDestination'), distance: formatDistance(ride.metres) })}
                style={[chip, { paddingLeft: spacing.sm }]}
                testID="live-ride">
                <LineBadge line={ride.line} size="sm" />
                {ride.to ? (
                  <Text variant="footnote" weight="semibold" numberOfLines={1} style={styles.to}>
                    {ride.to}
                  </Text>
                ) : null}
                <Text variant="footnote" tone="secondary">
                  {formatDistance(ride.metres)}
                </Text>
              </PressableScale>
            ) : null}
            {near.map(({ stop, metres }) => (
              <PressableScale
                key={stop.index}
                onPress={() => onStop(stop.index)}
                haptic="selection"
                accessibilityRole="button"
                accessibilityLabel={t('live.stopA11y', { name: stop.name, distance: formatDistance(metres) })}
                style={chip}
                testID={`live-near-${stop.index}`}>
                <Icon name="location" size={15} tone="primary" />
                <Text variant="footnote" weight="semibold" numberOfLines={1}>
                  {stop.name}
                </Text>
                <Text variant="footnote" tone="secondary">
                  {formatDistance(metres)}
                </Text>
              </PressableScale>
            ))}
          </ScrollView>
        </View>
      ) : null}
    </LivePanel>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  still: { flexGrow: 0 },
  notice: { flexDirection: 'row', alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', height: 44 },
  to: { maxWidth: 150 },
});
