import { useContext } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import type { HapticKind } from '@/services/haptics';

import { a11yState } from './a11y';
import { OnBand } from './bandContext';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { elevation, type Theme } from './theme';
import { useTheme } from './ThemeProvider';
import { textToneColor, type TextTone } from './tones';

export type IconButtonSize = 'sm' | 'md' | 'lg';

export interface IconButtonProps {
  icon: IconName;
  onPress: () => void;
  /** Obligatoire : un bouton sans texte doit être décrit pour VoiceOver. */
  accessibilityLabel: string;
  /** Couleur de l'icône (par défaut `default`). */
  tone?: TextTone;
  /** Diamètre : `sm` 32, `md` 40 (défaut), `lg` 48. La zone tactile fait toujours au moins 44 pt. */
  size?: IconButtonSize;
  /** Pastille de fond. Avec `tone="inverse"` : voile sombre, pour un bouton posé sur une photo. */
  filled?: boolean;
  disabled?: boolean;
  haptic?: HapticKind;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const SIZES: Record<IconButtonSize, { box: number; icon: number }> = {
  sm: { box: 32, icon: 18 },
  md: { box: 40, icon: 22 },
  lg: { box: 48, icon: 26 },
};

function fillColor(theme: Theme, tone: TextTone): string {
  const { colors } = theme;
  switch (tone) {
    case 'primary':
      return colors.primarySoft;
    case 'accent':
      return colors.accentSoft;
    case 'danger':
      return colors.dangerSoft;
    case 'success':
      return colors.successSoft;
    case 'warning':
      return colors.warningSoft;
    case 'inverse':
      return colors.scrim;
    case 'onPrimary':
    case 'onAccent':
      return colors.pressed;
    default:
      return colors.surfaceAlt;
  }
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  tone = 'default',
  size = 'md',
  filled = false,
  disabled = false,
  haptic,
  style,
  testID,
}: IconButtonProps) {
  const theme = useTheme();
  // Sur un bandeau en couleur : un rond blanc de 44 pt, comme le bouton retour.
  const band = useContext(OnBand) && !filled;
  const spec = band ? { box: 44, icon: 22 } : SIZES[size];
  const slop = Math.max(0, (44 - spec.box) / 2);

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      haptic={haptic}
      scaleTo={0.9}
      hitSlop={slop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      {...a11yState({ disabled })}
      testID={testID}
      style={[
        styles.base,
        { width: spec.box, height: spec.box, borderRadius: spec.box / 2 },
        filled ? { backgroundColor: fillColor(theme, tone) } : null,
        band ? [elevation(theme, 'sm'), { backgroundColor: theme.colors.surface }] : null,
        style,
      ]}>
      <Icon name={icon} size={spec.icon} color={textToneColor(theme, band && tone === 'secondary' ? 'default' : tone)} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
});
