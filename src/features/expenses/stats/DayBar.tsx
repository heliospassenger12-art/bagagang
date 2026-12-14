import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { motion, useTheme } from '@/ui';

export interface DayBarProps {
  /** Hauteur de 0 à 1. */
  fraction: number;
  color: string;
  /** Jour sans dépense : simple trait discret. */
  empty: boolean;
  delay: number;
}

/** Une barre verticale du graphique « Jour après jour », qui monte à l'apparition. */
export function DayBar({ fraction, color, empty, delay }: DayBarProps) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const target = Math.max(empty ? 0 : 0.04, fraction);
  const progress = useSharedValue(reduced ? target : 0);
  useEffect(() => {
    progress.set(reduced ? target : withDelay(delay, withTiming(target, { duration: 520, easing: motion.easeOut })));
  }, [delay, progress, reduced, target]);
  const style = useAnimatedStyle(() => ({ height: `${progress.get() * 100}%` }));
  return (
    <View style={styles.slot}>
      {empty ? (
        <View style={[styles.emptyMark, { backgroundColor: colors.surfaceAlt }]} />
      ) : (
        <Animated.View style={[styles.bar, { backgroundColor: color }, style]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  emptyMark: { width: '100%', height: 3, borderRadius: 2 },
});
