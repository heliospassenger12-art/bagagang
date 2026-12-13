import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { t } from '@/i18n';

import { motion } from './motion';
import { Text } from './Text';
import { useTheme } from './ThemeProvider';
import { tonePalette, type Tone } from './tones';

export interface ProgressBarProps {
  /** Avancement entre 0 et 1 (les valeurs hors limites sont ramenées dans l'intervalle). */
  value: number;
  /** Couleur de la barre (par défaut `primary`). */
  tone?: Tone;
  /** Épaisseur en points (par défaut 8). */
  height?: number;
  /** Texte affiché au-dessus, à droite, ex. « 12/20 ». */
  label?: string;
  /** Par défaut : le pourcentage (« 60 % »). */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Barre d'avancement dont la largeur s'anime quand la valeur change. */
export function ProgressBar({
  value,
  tone = 'primary',
  height = 8,
  label,
  accessibilityLabel,
  style,
  testID,
}: ProgressBarProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const target = clamp01(value);
  const percent = Math.round(target * 100);

  const progress = useSharedValue(target);
  useEffect(() => {
    progress.set(withTiming(target, { duration: motion.slow, easing: motion.easeOut }));
  }, [progress, target]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? label ?? t('common.ui.progressPercent', { percent })}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      // Équivalents compris par les navigateurs (le web ignore `accessibilityValue`).
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      style={[{ gap: spacing.xs }, style]}
      testID={testID}>
      {label ? (
        <Text variant="caption" tone="secondary" align="right">
          {label}
        </Text>
      ) : null}
      <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: colors.surfaceAlt }]}>
        <Animated.View
          style={[
            styles.fill,
            { borderRadius: height / 2, backgroundColor: tonePalette(theme, tone).solid },
            fillStyle,
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden' },
  fill: { height: '100%' },
});
