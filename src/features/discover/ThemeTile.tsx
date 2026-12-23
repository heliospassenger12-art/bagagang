import { StyleSheet } from 'react-native';

import { a11yState, Icon, PressableScale, Text, useTheme, type IconName } from '@/ui';

export interface ThemeTileProps {
  label: string;
  icon: IconName;
  selected: boolean;
  onToggle: () => void;
  testID?: string;
}

/** Pastille d'un thème, à cocher. L'icône devient une coche : la largeur ne change pas, rien ne bouge autour. */
export function ThemeTile({ label, icon, selected, onToggle, testID }: ThemeTileProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <PressableScale
      onPress={onToggle}
      haptic="selection"
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      {...a11yState({ checked: selected })}
      style={[
        styles.tile,
        {
          borderRadius: radius.pill,
          paddingHorizontal: spacing.md,
          gap: spacing.sm,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
      testID={testID}>
      <Icon name={selected ? 'checkmark-circle' : icon} size={20} tone={selected ? 'primary' : 'secondary'} />
      <Text variant="subhead" weight="medium" tone={selected ? 'primary' : 'default'} style={styles.label}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { flexDirection: 'row', alignItems: 'center', minHeight: 44, borderWidth: 1.5, maxWidth: '100%' },
  label: { flexShrink: 1 },
});
