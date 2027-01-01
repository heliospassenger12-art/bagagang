import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { HapticKind } from '@/services/haptics';

import { a11yState } from './a11y';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text, type TextVariant } from './Text';
import { useTheme } from './ThemeProvider';

export type ButtonVariant = 'primary' | 'accent' | 'private' | 'secondary' | 'tonal' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  /** `primary` plein (défaut), `accent` corail (LE geste d'un écran de marque), `private` violet du cadenas (« Juste moi »), `secondary` contour, `tonal` fond doux, `ghost` texte seul, `danger` rouge. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icône avant le texte. */
  icon?: IconName;
  /** Icône après le texte. */
  iconRight?: IconName;
  /** Affiche une roue d'attente et bloque l'appui. */
  loading?: boolean;
  disabled?: boolean;
  /** Occupe toute la largeur disponible, même si le parent centre ses enfants. */
  fullWidth?: boolean;
  /** Vibration à l'appui (aucune par défaut). */
  haptic?: HapticKind;
  /** Par défaut : le titre. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

interface SizeSpec {
  minHeight: number;
  paddingHorizontal: number;
  radius: number;
  icon: number;
  text: TextVariant;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  fullWidth = false,
  haptic,
  accessibilityLabel,
  style,
  testID,
}: ButtonProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;

  const sizes: Record<ButtonSize, SizeSpec> = {
    sm: { minHeight: 36, paddingHorizontal: 14, radius: radius.md, icon: 16, text: 'subhead' },
    md: { minHeight: 48, paddingHorizontal: 20, radius: radius.lg, icon: 20, text: 'headline' },
    lg: { minHeight: 56, paddingHorizontal: 24, radius: radius.lg, icon: 22, text: 'headline' },
  };
  const palettes: Record<ButtonVariant, { background: string; foreground: string; border: string }> = {
    primary: { background: colors.primary, foreground: colors.onPrimary, border: colors.primary },
    accent: { background: colors.accent, foreground: colors.onAccent, border: colors.accent },
    private: { background: colors.private, foreground: colors.onPrimary, border: colors.private },
    secondary: { background: colors.surface, foreground: colors.text, border: colors.border },
    tonal: { background: colors.primarySoft, foreground: colors.primaryInk, border: colors.primarySoft },
    ghost: { background: 'transparent', foreground: colors.primaryInk, border: 'transparent' },
    danger: { background: colors.danger, foreground: colors.onDanger, border: colors.danger },
  };
  const spec = sizes[size];
  const palette = palettes[variant];
  // Un bouton « sm » fait 36 pt de haut : on élargit sa zone tactile à 44 pt.
  const slop = Math.max(0, (44 - spec.minHeight) / 2);

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      haptic={haptic}
      // Pendant le chargement le bouton reste net : seul un bouton désactivé pâlit.
      disabledOpacity={loading && !disabled ? 1 : undefined}
      hitSlop={slop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      {...a11yState({ disabled: disabled || loading, busy: loading })}
      testID={testID}
      style={[
        styles.base,
        {
          minHeight: spec.minHeight,
          paddingHorizontal: spec.paddingHorizontal,
          borderRadius: spec.radius,
          backgroundColor: palette.background,
          borderColor: palette.border,
          gap: spacing.sm,
        },
        fullWidth ? styles.fullWidth : null,
        style,
      ]}>
      {/* Le contenu reste en place (invisible) pendant le chargement : le bouton ne change pas de largeur. */}
      <View style={[styles.content, { gap: spacing.sm }, loading ? styles.hidden : null]}>
        {icon ? <Icon name={icon} size={spec.icon} color={palette.foreground} /> : null}
        <Text
          variant={spec.text}
          weight="semibold"
          numberOfLines={2}
          align="center"
          maxFontSizeMultiplier={1.4}
          style={[styles.label, { color: palette.foreground }]}>
          {title}
        </Text>
        {iconRight ? <Icon name={iconRight} size={spec.icon} color={palette.foreground} /> : null}
      </View>
      {loading ? (
        <View style={styles.spinner}>
          <ActivityIndicator color={palette.foreground} />
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderWidth: 1,
  },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexShrink: 1 },
  label: { flexShrink: 1 },
  hidden: { opacity: 0 },
  spinner: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
