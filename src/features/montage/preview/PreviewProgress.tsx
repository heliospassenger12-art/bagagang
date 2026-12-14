import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { clockDuration } from '@/domain/montage';
import { t } from '@/i18n';
import { darkColors } from '@/ui';

export interface PreviewProgressProps {
  /** Début de la diapositive affichée dans le film (ms). */
  startMs: number;
  /** Durée de la diapositive affichée (ms). */
  durationMs: number;
  /** Durée totale du film (ms). */
  totalMs: number;
  /** Avancement de la diapositive affichée, de 0 à 1. */
  progress: SharedValue<number>;
  /** Le film est fini : la barre est pleine. */
  ended: boolean;
  /** Position lue pour les lecteurs d'écran (ms). */
  positionMs: number;
}

/** Barre de progression du film entier, qui avance en continu. */
export function PreviewProgress({ startMs, durationMs, totalMs, progress, ended, positionMs }: PreviewProgressProps) {
  const fill = useAnimatedStyle(() => {
    if (ended || totalMs <= 0) return { width: '100%' };
    const value = (startMs + Math.min(1, Math.max(0, progress.get())) * durationMs) / totalMs;
    return { width: `${Math.min(1, Math.max(0, value)) * 100}%` };
  }, [startMs, durationMs, totalMs, ended, progress]);
  const current = clockDuration(ended ? totalMs : positionMs);
  const total = clockDuration(totalMs);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('montage.preview.seekA11y', { current, total })}
      accessibilityValue={{ min: 0, max: Math.round(totalMs / 1000), now: Math.round((ended ? totalMs : positionMs) / 1000) }}
      style={[styles.track, { backgroundColor: darkColors.border }]}
      testID="montage-preview-progress">
      <Animated.View style={[styles.fill, { backgroundColor: darkColors.primary }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 4, borderRadius: 2, overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2 },
});
