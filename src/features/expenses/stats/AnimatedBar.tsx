import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { motion } from '@/ui';

export interface AnimatedBarProps {
  /** Longueur de 0 à 1. */
  fraction: number;
  color: string;
  height?: number;
  /** Côté d'où la barre pousse (`right` = elle part de la droite vers la gauche). */
  from?: 'left' | 'right';
  /** Petit décalage pour une apparition en cascade (ms). */
  delay?: number;
}

const GROW_MS = 520;

/** Barre horizontale qui pousse à l'apparition (pas d'animation si « Réduire les animations » est activé). */
export function AnimatedBar({ fraction, color, height = 10, from = 'left', delay = 0 }: AnimatedBarProps) {
  const reduced = useReducedMotion();
  const target = Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0;
  const progress = useSharedValue(reduced ? target : 0);
  useEffect(() => {
    if (reduced) {
      progress.set(target);
      return;
    }
    progress.set(withDelay(delay, withTiming(target, { duration: GROW_MS, easing: motion.easeOut })));
  }, [delay, progress, reduced, target]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  return (
    <View style={[styles.track, { height, justifyContent: from === 'right' ? 'flex-end' : 'flex-start' }]}>
      {target > 0 ? (
        <Animated.View style={[{ height, borderRadius: Math.min(4, height / 2), backgroundColor: color }, fillStyle]} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', width: '100%' },
});
