import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { t } from '@/i18n';
import { darkColors } from '@/ui';

export interface PreviewProgressProps {
  /** Nombre de diapositives. */
  count: number;
  /** Diapositive affichée (0 = la première). */
  index: number;
  /** Avancement de la diapositive affichée, de 0 à 1. */
  progress: SharedValue<number>;
  /** Tout a été vu : toutes les barres sont pleines. */
  ended: boolean;
}

interface SegmentProps {
  state: 'done' | 'current' | 'todo';
  progress: SharedValue<number>;
}

function Segment({ state, progress }: SegmentProps) {
  const fill = useAnimatedStyle(() => {
    const value = state === 'done' ? 1 : state === 'todo' ? 0 : Math.min(1, Math.max(0, progress.get()));
    return { width: `${value * 100}%` };
  }, [state, progress]);
  return (
    <View style={[styles.track, { backgroundColor: darkColors.border }]}>
      <Animated.View style={[styles.fill, { backgroundColor: darkColors.text }, fill]} />
    </View>
  );
}

/** Barre de progression de l'aperçu : un petit trait par diapositive, qui se remplit pendant qu'elle passe. */
export function PreviewProgress({ count, index, progress, ended }: PreviewProgressProps) {
  const segments = Array.from({ length: count }, (_, position) => position);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('montage.preview.progressA11y', { index: index + 1, total: count })}
      accessibilityValue={{ min: 1, max: count, now: index + 1 }}
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={index + 1}
      style={styles.row}
      testID="montage-preview-progress">
      {segments.map((position) => (
        <Segment
          key={position}
          state={ended || position < index ? 'done' : position === index ? 'current' : 'todo'}
          progress={progress}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 3 },
  track: { flex: 1, height: 3, borderRadius: 1.5, overflow: 'hidden' },
  fill: { height: 3, borderRadius: 1.5 },
});
