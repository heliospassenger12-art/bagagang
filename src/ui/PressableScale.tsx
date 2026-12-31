import type { ReactNode } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { haptics, type HapticKind } from '@/services/haptics';

import { HitZone } from './HitZone';
import { motion } from './motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Échelle pendant l'appui (par défaut 0.97 : l'élément s'enfonce légèrement). */
  scaleTo?: number;
  /** Vibration jouée à l'appui, ex. `'light'`. Aucune par défaut. */
  haptic?: HapticKind;
  /** Opacité quand l'élément est désactivé (par défaut 0.45). */
  disabledOpacity?: number;
}

/**
 * Zone tactile qui rétrécit légèrement sous le doigt : c'est le retour visuel
 * de tous les boutons et cartes de l'app. Un élément désactivé devient pâle.
 */
export function PressableScale({
  children,
  style,
  scaleTo = 0.97,
  haptic,
  disabledOpacity = 0.45,
  disabled,
  onPress,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const handlePressIn = (event: GestureResponderEvent) => {
    scale.set(withTiming(scaleTo, { duration: motion.fast, easing: motion.easeOut }));
    onPressIn?.(event);
  };
  const handlePressOut = (event: GestureResponderEvent) => {
    // Au relâcher : un petit rebond (l'élément dépasse à peine sa taille puis se pose).
    scale.set(withSpring(1, { damping: 11, stiffness: 320, mass: 0.6 }));
    onPressOut?.(event);
  };
  const handlePress = (event: GestureResponderEvent) => {
    if (haptic) haptics[haptic]();
    onPress?.(event);
  };

  // Dans un navigateur, un bouton n'est pas « sélectionné » mais « enfoncé » : VoiceOver ignorerait le premier mot.
  const pressed = rest.accessibilityRole === 'button' && rest['aria-selected'] !== undefined ? { 'aria-selected': undefined, 'aria-pressed': rest['aria-selected'] } : null;

  return (
    <AnimatedPressable
      {...rest}
      {...pressed}
      disabled={disabled}
      onPress={onPress ? handlePress : undefined}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[style, disabled ? { opacity: disabledOpacity } : null, animatedStyle]}>
      <HitZone slop={rest.hitSlop} />
      {children}
    </AnimatedPressable>
  );
}
