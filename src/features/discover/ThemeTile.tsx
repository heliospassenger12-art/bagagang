import { StyleSheet, View } from 'react-native';

import type { InterestTheme } from '@/domain/types';
import { a11yState, Icon, PressableScale, Text, useTheme } from '@/ui';

import { THEME_ICONS, themeLabel } from './discoverDisplay';

export interface ThemeTileProps {
  theme: InterestTheme;
  selected: boolean;
  onToggle: () => void;
}

/** Tuile d'un thème (icône + nom), cochée quand on aime. */
export function ThemeTile({ theme, selected, onToggle }: ThemeTileProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <PressableScale
      onPress={onToggle}
      haptic="selection"
      accessibilityRole="checkbox"
      accessibilityLabel={themeLabel(theme)}
      {...a11yState({ checked: selected })}
      style={[
        styles.tile,
        {
          borderRadius: radius.lg,
          padding: spacing.md,
          gap: spacing.sm,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
      testID={`theme-tile-${theme}`}>
      <View style={styles.top}>
        <Icon name={THEME_ICONS[theme]} size={24} tone={selected ? 'primary' : 'secondary'} />
        <Icon name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={20} tone={selected ? 'primary' : 'tertiary'} />
      </View>
      <Text variant="subhead" weight={selected ? 'semibold' : 'medium'} tone={selected ? 'primary' : 'default'} numberOfLines={2}>
        {themeLabel(theme)}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { flexBasis: '47%', flexGrow: 1, minHeight: 84, borderWidth: 1.5, justifyContent: 'space-between' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
