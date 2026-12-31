import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { a11yState, Icon, PressableScale, Text, useTheme, type IconName } from '@/ui';
import { brand } from '@/ui/brand';

/** « Un endroit » ou « Road trip », en deux pastilles posées sur le fond lagon de « Nouveau voyage ». */
export function NewTripMode({ road, onChange }: { road: boolean; onChange: (road: boolean) => void }) {
  const { spacing } = useTheme();
  const options: { road: boolean; label: string; icon: IconName }[] = [
    { road: false, label: t('roadtrip.mode.single'), icon: 'location-outline' },
    { road: true, label: t('roadtrip.mode.road'), icon: 'car-outline' },
  ];
  return (
    <View style={[styles.row, { gap: spacing.sm }]} accessibilityRole="radiogroup" accessibilityLabel={t('roadtrip.modeA11y')} testID="trip-mode">
      {options.map((option) => {
        const selected = option.road === road;
        const color = selected ? brand.colors.lagonDeep : brand.colors.sable;
        return (
          <PressableScale
            key={option.label}
            onPress={() => {
              if (!selected) onChange(option.road);
            }}
            haptic="selection"
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            {...a11yState({ checked: selected })}
            style={[styles.pill, { paddingHorizontal: spacing.lg, gap: spacing.xs + 2, backgroundColor: selected ? brand.colors.sable : brand.colors.lagonDeep }]}>
            <Icon name={option.icon} size={16} color={color} />
            <Text variant="subhead" weight="semibold" style={{ color }}>
              {option.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  pill: { flexDirection: 'row', alignItems: 'center', minHeight: 44, borderRadius: 22 },
});
