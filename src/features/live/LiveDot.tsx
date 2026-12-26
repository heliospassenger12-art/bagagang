import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/ui';

const SIZE = 8;

/** Le petit point du direct : il bat doucement tant que les positions arrivent. */
export function LiveDot({ beating, color }: { beating: boolean; color?: string }) {
  const { colors } = useTheme();
  const still = useReducedMotion();
  const beat = useSharedValue(0);
  const moving = beating && !still;
  useEffect(() => {
    if (moving) beat.set(withRepeat(withTiming(1, { duration: 1700, easing: Easing.out(Easing.quad) }), -1, false));
    else beat.set(0);
    return () => cancelAnimation(beat);
  }, [moving, beat]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.5 * (1 - beat.get()), transform: [{ scale: 1 + beat.get() * 1.7 }] }));
  const tint = color ?? (beating ? colors.success : colors.warning);
  return (
    <View style={styles.box}>
      {moving ? <Animated.View style={[styles.dot, StyleSheet.absoluteFill, { backgroundColor: tint }, ring]} /> : null}
      <View style={[styles.dot, { backgroundColor: tint }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE },
  dot: { width: SIZE, height: SIZE, borderRadius: SIZE / 2 },
});
