import { useEffect } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { haptics } from '@/services/haptics';

import { a11yState } from './a11y';
import { HitZone } from './HitZone';
import { Icon } from './Icon';
import { motion } from './motion';
import { useTheme } from './ThemeProvider';

export interface CheckCircleProps {
  checked: boolean;
  /** Reçoit le nouvel état. Sans `onToggle`, la case est un simple témoin non tactile. */
  onToggle?: (next: boolean) => void;
  /** Diamètre en points (par défaut 28). La zone tactile fait toujours au moins 44 pt. */
  size?: number;
  disabled?: boolean;
  /** Ce que l'on coche, ex. « Passeport ». */
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Case à cocher ronde des listes. Quand on coche : la case rebondit, se
 * remplit de vert et le téléphone donne une petite vibration de réussite.
 */
export function CheckCircle({
  checked,
  onToggle,
  size = 28,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: CheckCircleProps) {
  const theme = useTheme();
  const { colors } = theme;

  // 0 = décochée, 1 = cochée. L'animation suit aussi les changements venus d'ailleurs (autre participant).
  const progress = useSharedValue(checked ? 1 : 0);
  const scale = useSharedValue(1);
  useEffect(() => {
    progress.set(withTiming(checked ? 1 : 0, { duration: motion.base, easing: motion.easeOut }));
  }, [checked, progress]);

  const emptyBorder = colors.textTertiary;
  const fill = colors.success;
  const emptyFill = colors.surface;
  const circleStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], [emptyFill, fill]),
    borderColor: interpolateColor(progress.get(), [0, 1], [emptyBorder, fill]),
    transform: [{ scale: scale.get() }],
  }));
  const markStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ scale: 0.5 + 0.5 * progress.get() }],
  }));

  const toggle = () => {
    if (!onToggle) return;
    const next = !checked;
    if (next) {
      haptics.success();
      // Petit rebond uniquement quand on coche : c'est la récompense.
      scale.set(
        withSequence(
          withTiming(0.82, { duration: 90, easing: motion.easeOut }),
          withSpring(1, { duration: 380, dampingRatio: 0.5 }),
        ),
      );
    } else {
      haptics.light();
    }
    onToggle(next);
  };

  const slop = Math.max(0, (44 - size) / 2);
  const circle = (
    <Animated.View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }, circleStyle]}>
      <Animated.View style={markStyle}>
        <Icon name="checkmark" size={Math.round(size * 0.64)} color={colors.onSuccess} />
      </Animated.View>
    </Animated.View>
  );
  // Simple témoin : c'est la ligne autour qui se coche et qui le dit, une seule fois.
  if (!onToggle)
    return (
      <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID={testID} style={[disabled ? styles.disabled : null, style]}>
        {circle}
      </View>
    );

  return (
    <Pressable
      onPress={toggle}
      disabled={disabled}
      hitSlop={slop}
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      {...a11yState({ checked, disabled })}
      testID={testID}
      style={[disabled ? styles.disabled : null, style]}>
      <HitZone slop={slop} />
      {circle}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  disabled: { opacity: 0.45 },
});
