import { ScrollView, StyleSheet, View } from 'react-native';

import { formatDistance } from '@/domain/itinerary';
import type { LiveStop } from '@/domain/liveTransit';
import { t } from '@/i18n';
import { Icon, InfoButton, PressableScale, Text, useTheme } from '@/ui';

import { LivePanel } from './LivePanel';

interface IdleCardProps {
  /** D'où l'on compte : « Près du logement », « Près de vous »… */
  place: string;
  near: readonly { stop: LiveStop; metres: number }[];
  info: { title: string; lines: readonly string[] };
  onStop: (index: number) => void;
}

/** Rien n'est choisi : quoi toucher, et les arrêts les plus proches. */
export function IdleCard({ place, near, info, onStop }: IdleCardProps) {
  const { colors, radius, spacing } = useTheme();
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
      {near.length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text variant="caption" tone="secondary" weight="semibold" accessibilityRole="header">
            {place}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.still, { marginHorizontal: -spacing.md }]} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.md }}>
            {near.map(({ stop, metres }) => (
              <PressableScale
                key={stop.index}
                onPress={() => onStop(stop.index)}
                haptic="selection"
                accessibilityRole="button"
                accessibilityLabel={t('live.stopA11y', { name: stop.name, distance: formatDistance(metres) })}
                style={[styles.stop, { gap: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md }]}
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
  stop: { flexDirection: 'row', alignItems: 'center', height: 44 },
});
