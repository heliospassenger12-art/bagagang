import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { a11yState } from './a11y';
import { Icon, type IconName } from './Icon';
import { iconColors } from './iconColors';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { tonePalette, type Tone } from './tones';

export interface ChipProps {
  label: string;
  /** Pastille choisie : fond coloré. */
  selected?: boolean;
  /** Sans `onPress`, la pastille est une simple étiquette non tactile. */
  onPress?: () => void;
  icon?: IconName;
  /** Couleur quand la pastille est choisie (par défaut `primary`). */
  tone?: Tone;
  disabled?: boolean;
  /** `tab` : dans une rangée d'onglets (les jours d'un agenda). */
  role?: 'button' | 'tab';
  /** Par défaut : le libellé. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Pastille de filtre ou de catégorie. */
export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  tone = 'primary',
  disabled = false,
  role = 'button',
  accessibilityLabel,
  style,
  testID,
}: ChipProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  const palette = tonePalette(theme, tone);
  const foreground = selected ? palette.fg : colors.textSecondary;
  // Pas choisie : son icône garde sa couleur à elle, la rangée reste gaie.
  const tint = icon && icon !== 'close' && icon !== 'add' && icon !== 'ellipse-outline' ? iconColors(icon).fill : foreground;

  const chipStyle: StyleProp<ViewStyle> = [
    styles.base,
    {
      borderRadius: radius.pill,
      paddingHorizontal: spacing.md,
      gap: spacing.xs + 2,
      backgroundColor: selected ? palette.soft : colors.surface,
      borderColor: selected ? palette.fg : colors.border,
    },
    style,
  ];

  const content = (
    <>
      {icon ? <Icon name={icon} size={16} color={selected || disabled || !onPress ? foreground : tint} /> : null}
      <Text
        variant="subhead"
        weight={selected ? 'semibold' : 'medium'}
        numberOfLines={1}
        maxFontSizeMultiplier={1.4}
        style={{ color: foreground }}>
        {label}
      </Text>
    </>
  );

  if (!onPress) {
    return (
      <View style={chipStyle} testID={testID} accessible accessibilityRole="text" accessibilityLabel={accessibilityLabel ?? label}>
        {content}
      </View>
    );
  }
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      haptic="selection"
      // La pastille fait 36 pt de haut : la zone tactile est étendue à 44 pt.
      hitSlop={4}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      {...a11yState({ selected, disabled })}
      testID={testID}
      style={chipStyle}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    minHeight: 36,
    paddingVertical: 4,
    borderWidth: 1,
  },
});
