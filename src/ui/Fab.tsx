import { useRef } from 'react';
import { StyleSheet, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import type { HapticKind } from '@/services/haptics';

import { fabAsideAfter } from './fabAside';
import { Icon, type IconName } from './Icon';
import { motion } from './motion';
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
  /** 1 : le bouton s'écarte vers le bas ; 0 : il est à sa place. Voir `useFabAside`. */
  aside?: SharedValue<number>;
  /** Vibration à l'appui (par défaut `'light'`). */
  haptic?: HapticKind;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Hauteur minimale du bouton flottant. */
const FAB_SIZE = 56;

/**
 * Marge à laisser en bas d'une liste qui défile sous un bouton flottant : sa hauteur, sa distance
 * au bord et un espace de respiration. Ainsi, en fin de liste, rien n'est jamais caché dessous.
 */
export const FAB_CLEARANCE = 16 + FAB_SIZE + 40;

/** De quoi disparaître sous le bord de l'écran, ombre comprise. */
const ASIDE_SHIFT = FAB_SIZE + 60;

/**
 * Écarte le bouton pendant qu'on descend dans la liste, où il cacherait des montants et des boutons, et le
 * ramène dès qu'on remonte, ou tout en bas : là, la liste lui laisse sa place (`FAB_CLEARANCE`).
 * Donner `onScroll` à la liste et `aside` au `Fab` ; `show()` quand le contenu change d'un coup (autre volet).
 */
export function useFabAside() {
  const aside = useSharedValue(0);
  const state = useRef({ y: 0, aside: false });
  const move = (next: boolean) => {
    if (next === state.current.aside) return;
    state.current.aside = next;
    aside.set(withTiming(next ? 1 : 0, { duration: motion.slow, easing: motion.easeOut }));
  };
  const onScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    const next = fabAsideAfter(state.current.y, contentOffset.y, contentSize.height - layoutMeasurement.height);
    if (next === null) return;
    state.current.y = contentOffset.y;
    move(next);
  };
  return { aside, onScroll, show: () => move(false) };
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
  aside,
  haptic = 'light',
  style,
  testID,
}: FabProps) {
  const theme = useTheme();
  const insets = useSafeInsets();
  const { colors, spacing, radius } = theme;
  const asideStyle = useAnimatedStyle(() => {
    const shift = aside ? aside.get() : 0;
    return { opacity: 1 - shift, transform: [{ translateY: shift * ASIDE_SHIFT }] };
  });

  const button = (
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
  return aside ? <Animated.View style={[StyleSheet.absoluteFill, styles.layer, asideStyle]}>{button}</Animated.View> : button;
}

const styles = StyleSheet.create({
  base: {
    position: 'absolute',
    minHeight: FAB_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  round: { width: FAB_SIZE },
  // Calque transparent au toucher : seul le bouton répond.
  layer: { zIndex: 10, pointerEvents: 'box-none' },
});
