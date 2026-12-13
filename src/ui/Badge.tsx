import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { tonePalette, type Tone } from './tones';

export interface BadgeProps {
  /** Étiquette, ex. « Nouveau ». Fond doux. */
  text?: string;
  /** Compteur, ex. messages non lus. Fond plein ; rien n'est affiché à 0. */
  count?: number;
  /** Au-delà, le compteur affiche « 99+ » (par défaut 99). */
  max?: number;
  /** Couleur (par défaut `accent` pour un compteur, `neutral` pour une étiquette). */
  tone?: Tone;
  /** Par défaut : le texte affiché. Préciser pour un compteur, ex. « 3 messages non lus ». */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Petite étiquette ou pastille de compteur. */
export function Badge({ text, count, max = 99, tone, accessibilityLabel, style }: BadgeProps) {
  const theme = useTheme();
  const { spacing, radius } = theme;
  const isCount = typeof count === 'number';
  if (isCount && count <= 0) return null;
  if (!isCount && !text) return null;

  const palette = tonePalette(theme, tone ?? (isCount ? 'accent' : 'neutral'));
  const display = isCount ? (count > max ? `${max}+` : String(count)) : (text ?? '');

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? display}
      style={[
        styles.base,
        {
          borderRadius: radius.pill,
          backgroundColor: isCount ? palette.solid : palette.soft,
          paddingHorizontal: isCount ? spacing.xs + 2 : spacing.sm,
        },
        style,
      ]}>
      <Text
        variant="caption"
        weight="semibold"
        numberOfLines={1}
        maxFontSizeMultiplier={1.4}
        style={{ color: isCount ? palette.onSolid : palette.fg }}>
        {display}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 22,
    minHeight: 22,
    paddingVertical: 2,
  },
});
