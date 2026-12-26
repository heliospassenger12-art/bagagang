import { ScrollView, StyleSheet, View } from 'react-native';

import type { LiveLine } from '@/domain/liveTransit';
import { t, tn } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';
import type { LineTraffic } from './liveMap';
import { LivePanel } from './LivePanel';

interface LineCardProps {
  line: LiveLine;
  traffic: readonly LineTraffic[];
  /** Voir le véhicule le plus proche qui va par là. */
  onPick: (vehicleId: string) => void;
  onClose: () => void;
}

/** La ligne choisie : combien de véhicules roulent, et vers où. */
export function LineCard({ line, traffic, onPick, onClose }: LineCardProps) {
  const { colors, radius, spacing } = useTheme();
  const count = traffic.reduce((sum, { vehicles }) => sum + vehicles.length, 0);
  return (
    <LivePanel
      onClose={onClose}
      testID="live-line"
      head={
        <>
          <LineBadge line={line} size="lg" />
          <View style={styles.flex}>
            <Text variant="headline" numberOfLines={1}>
              {line.title || `${t(`live.kind.${line.kind}`)} ${line.name}`}
            </Text>
            <Text variant="footnote" tone="secondary" testID="live-line-count">
              {count > 0 ? tn('live.running', count) : t('live.noneOnLine')}
            </Text>
          </View>
        </>
      }>
      {count > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.still, { marginHorizontal: -spacing.md }]} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.md }}>
          {traffic.map(({ to, vehicles }) => (
            <PressableScale
              key={to}
              onPress={() => onPick(vehicles[0].id)}
              haptic="selection"
              accessibilityRole="button"
              accessibilityLabel={t('live.towards', { name: to || t('live.noDestination'), count: vehicles.length })}
              style={[styles.way, { gap: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md }]}
              testID="live-line-way">
              <Text variant="subhead" weight="bold">
                {vehicles.length}
              </Text>
              <Icon name="arrow-forward" size={14} tone="secondary" />
              <Text variant="footnote" weight="medium">
                {to || t('live.noDestination')}
              </Text>
            </PressableScale>
          ))}
        </ScrollView>
      ) : null}
    </LivePanel>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  still: { flexGrow: 0 },
  way: { flexDirection: 'row', alignItems: 'center', height: 44 },
});
