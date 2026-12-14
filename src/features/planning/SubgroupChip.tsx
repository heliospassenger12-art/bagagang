import { StyleSheet, View } from 'react-native';

import type { SubgroupColor } from '@/domain/types';
import { a11yState, PressableScale, Text, tonePalette, useTheme } from '@/ui';

import { subgroupTone } from './subgroupDisplay';

export interface SubgroupChipProps {
  name: string;
  color: SubgroupColor;
  selected?: boolean;
  /** Sans `onPress` : simple étiquette (sur une carte du planning). */
  onPress?: () => void;
  /** Petite taille, pour les cartes. */
  small?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

/**
 * Pastille d'un sous-groupe : un rond de SA couleur (toujours visible, même non choisie) et son nom.
 * La couleur n'est jamais seule à porter l'information : le nom est toujours écrit.
 */
export function SubgroupChip({ name, color, selected = false, onPress, small = false, accessibilityLabel, testID }: SubgroupChipProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const palette = tonePalette(theme, subgroupTone(color));
  const filled = selected || small;
  const style = [
    styles.base,
    {
      borderRadius: radius.pill,
      paddingHorizontal: small ? spacing.sm : spacing.md,
      gap: spacing.xs + 2,
      minHeight: small ? 24 : 36,
      backgroundColor: filled ? palette.soft : colors.surface,
      borderColor: selected ? palette.fg : filled ? palette.soft : colors.border,
    },
  ];
  const content = (
    <>
      <View style={[styles.dot, { backgroundColor: palette.fg }]} />
      <Text
        variant={small ? 'caption' : 'subhead'}
        weight={selected || small ? 'semibold' : 'medium'}
        numberOfLines={1}
        maxFontSizeMultiplier={1.4}
        style={[styles.shrink, { color: filled ? palette.fg : colors.textSecondary }]}>
        {name}
      </Text>
    </>
  );
  if (!onPress) {
    return (
      <View style={style} accessible accessibilityRole="text" accessibilityLabel={accessibilityLabel ?? name} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <PressableScale
      onPress={onPress}
      haptic="selection"
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? name}
      {...a11yState({ selected })}
      style={style}
      testID={testID}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', borderWidth: 1, paddingVertical: 2, flexShrink: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  shrink: { flexShrink: 1 },
});
