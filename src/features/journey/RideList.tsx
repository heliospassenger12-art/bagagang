import { ScrollView, StyleSheet, View } from 'react-native';

import type { ID } from '@/domain/types';
import { Divider, elevation, Icon, PressableScale, Text, useTheme } from '@/ui';

import { rideLabel, rideTitle, rideWhen } from './journeyDisplay';
import type { StageRide } from './stageRide';
import { VehiclePortrait } from './VehiclePortrait';

const ROW = 78;
/** Trois lignes et demie : on voit qu'il y en a d'autres. */
const MOST = ROW * 3.5;

/** Tout le gang en route, en bas de la carte ; toucher une ligne va voir ce véhicule. */
export function RideList({ rides, now, onPick }: { rides: readonly StageRide[]; now: number; onPick: (id: ID) => void }) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  return (
    <View style={[elevation(theme, 'lg'), { backgroundColor: colors.surface, borderRadius: radius.xl }]} testID="journey-list">
      <ScrollView style={{ maxHeight: MOST, borderRadius: radius.xl }} showsVerticalScrollIndicator={false}>
        {rides.map(({ id, journey, names, color }, index) => (
          <View key={id}>
            {index > 0 ? <Divider /> : null}
            <PressableScale
              onPress={() => onPick(id)}
              haptic="selection"
              scaleTo={0.98}
              accessibilityRole="button"
              accessibilityLabel={rideLabel(names, journey, now)}
              style={[styles.row, { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm }]}
              testID={`journey-row-${id}`}>
              <View style={[styles.portrait, { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, borderColor: color }]}>
                <VehiclePortrait vehicle={journey.vehicle} width={50} />
              </View>
              <View style={styles.flex}>
                <Text variant="subhead" weight="semibold" numberOfLines={1}>
                  {names}
                </Text>
                <Text variant="footnote" weight="medium" testID={`journey-when-${id}`}>
                  {rideWhen(journey, now)}
                </Text>
                <Text variant="footnote" tone="secondary" numberOfLines={1}>
                  {rideTitle(journey)}
                </Text>
              </View>
              <Icon name="chevron-forward" size={18} tone="tertiary" />
            </PressableScale>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: ROW, flexDirection: 'row', alignItems: 'center' },
  portrait: { width: 62, height: 40, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  flex: { flex: 1, minWidth: 0 },
});
