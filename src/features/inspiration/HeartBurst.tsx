import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { Icon } from '@/ui';
import { brand } from '@/ui/brand';

const HEARTS = [-0.95, -0.55, -0.2, 0.15, 0.5, 0.9];

/** Des cœurs s'envolent du bouton « Ça me tente ». Donner une nouvelle `key` pour les relancer. */
export function HeartBurst({ color }: { color: string }) {
  const reduced = useReducedMotion();
  const clock = useSharedValue(0);
  useEffect(() => {
    clock.set(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));
  }, [clock]);
  if (reduced) return null;
  return (
    <View style={styles.layer} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {HEARTS.map((side, index) => (
        <Heart key={side} side={side} index={index} clock={clock} color={index % 2 ? color : brand.colors.corail} />
      ))}
    </View>
  );
}

function Heart({ side, index, clock, color }: { side: number; index: number; clock: SharedValue<number>; color: string }) {
  const style = useAnimatedStyle(() => {
    const go = Math.min(1, Math.max(0, clock.get() * 1.25 - index * 0.04));
    return {
      opacity: go > 0 ? 1 - go * go : 0,
      transform: [{ translateX: side * 74 * go }, { translateY: -(96 + (index % 3) * 34) * go }, { rotate: `${side * 34 * go}deg` }, { scale: 0.5 + 0.8 * go }],
    };
  });
  return (
    <Animated.View style={[styles.heart, style]}>
      <Icon name="heart" size={24} color={color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  heart: { position: 'absolute' },
});
