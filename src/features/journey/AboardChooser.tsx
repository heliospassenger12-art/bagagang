import { StyleSheet, View } from 'react-native';

import { JOURNEY_VEHICLES, type JourneyVehicle } from '@/domain/journey';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { a11yState, Icon, PressableScale, Text, useTheme } from '@/ui';

import { VEHICLE_ICONS } from './journeyDisplay';

/** Dans l'exemple seulement : en quoi l'on voyage. L'heure et le temps, eux, ne se choisissent jamais. */
export function AboardChooser({ vehicle, onVehicle }: { vehicle: JourneyVehicle; onVehicle: (vehicle: JourneyVehicle) => void }) {
  const { colors, radius } = useTheme();
  return (
    <View style={styles.row} testID="aboard-chooser">
      {JOURNEY_VEHICLES.map((id) => {
        const tone = id === vehicle ? colors.primary : colors.textSecondary;
        return (
          <PressableScale
            key={id}
            onPress={() => {
              haptics.selection();
              onVehicle(id);
            }}
            accessibilityRole="button"
            accessibilityLabel={t(`journey.vehicle.${id}`)}
            {...a11yState({ selected: id === vehicle })}
            style={[styles.cell, { borderRadius: radius.md, backgroundColor: id === vehicle ? colors.primarySoft : 'transparent' }]}
            testID={`aboard-${id}`}>
            <Icon name={VEHICLE_ICONS[id]} size={21} color={tone} />
            <Text variant="caption" weight="medium" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: tone }}>
              {t(`journey.vehicle.${id}`)}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  cell: { flex: 1, minWidth: 0, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 4 },
});
