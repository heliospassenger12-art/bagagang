import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import type { HapticKind } from '@/services/haptics';

import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { useSafeInsets } from './useSafeInsets';

export interface FabProps {
  icon: IconName;
  /** Texte à côté de l'icône (bouton allongé). */
  label?: string;
  onPress: () => void;
  accessibilityLabel: string;
  /** Décalage supplémentaire vers le haut, ex. pour passer au-dessus d'une barre de saisie. */
  bottomOffset?: number;
  /**
   * Ajoute la marge de la barre du bas de l'iPhone (par défaut `true`).
   * Passer `false` dans un écran à onglets : la barre d'onglets occupe déjà cette zone.
   */
  safeArea?: boolean;
  /** Vibration à l'appui (par défaut `'light'`). */
  haptic?: HapticKind;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Bouton flottant corail, en bas à droite : l'action principale de l'écran
 * (« ajouter »). Un seul par écran. À passer au `Screen` par sa propriété
 * `floating` pour qu'il reste fixe quand le contenu défile.
 */
export function Fab({
  icon,
  label,
  onPress,
  accessibilityLabel,
  bottomOffset = 0,
  safeArea = true,
  haptic = 'light',
  style,
  testID,
}: FabProps) {
  const theme = useTheme();
  const insets = useSafeInsets();
  const { colors, spacing, radius } = theme;

  return (
    <PressableScale
      onPress={onPress}
      haptic={haptic}
      scaleTo={0.94}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={[
        styles.base,
        theme.shadow.lg,
        {
          backgroundColor: colors.accent,
          borderRadius: radius.pill,
          right: spacing.lg + insets.right,
          bottom: spacing.lg + bottomOffset + (safeArea ? insets.bottom : 0),
          paddingHorizontal: label ? spacing.xl - 4 : 0,
          gap: spacing.sm,
        },
        label ? null : styles.round,
        style,
      ]}>
      <Icon name={icon} size={26} color={colors.onAccent} />
      {label ? (
        <Text variant="headline" tone="onAccent" numberOfLines={1} maxFontSizeMultiplier={1.4}>
          {label}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    position: 'absolute',
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  round: { width: 56 },
});
