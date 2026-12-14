import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';

import { t } from '@/i18n';
import { IconButton, Text, useTheme } from '@/ui';

export interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  /** Pas des boutons − et + (et de VoiceOver). */
  step: number;
  /** Valeur affichée à droite du nom (« 120 % », « 15° »). */
  format: (value: number) => string;
  /** Pendant que le curseur glisse : aperçu, sans étape d'historique. */
  onPreview?: (value: number) => void;
  /** Valeur validée (curseur relâché, bouton − ou +). */
  onChange: (value: number) => void;
  testID?: string;
}

const THUMB = 24;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Curseur de réglage : une piste que l'on touche ou fait glisser, encadrée par des boutons − et +
 * pour régler finement (et pour se passer complètement du glissement).
 */
export function SliderRow({ label, value, min, max, step, format, onPreview, onChange, testID }: SliderRowProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const [trackWidth, setTrackWidth] = useState(0);
  // Valeur pendant le glissement (null : on affiche la valeur reçue).
  const [dragging, setDragging] = useState<number | null>(null);
  const draggingRef = useRef<number | null>(null);

  const shown = clamp(dragging ?? value, min, max);
  const ratio = max > min ? (shown - min) / (max - min) : 0;
  const usable = Math.max(1, trackWidth - THUMB);

  const valueAt = (event: GestureResponderEvent) => {
    const x = event.nativeEvent.locationX - THUMB / 2;
    return clamp(min + (clamp(x / usable, 0, 1) * (max - min)), min, max);
  };

  const onLayout = (event: LayoutChangeEvent) => setTrackWidth(event.nativeEvent.layout.width);

  const move = (event: GestureResponderEvent) => {
    const next = valueAt(event);
    draggingRef.current = next;
    setDragging(next);
    onPreview?.(next);
  };

  const release = () => {
    const final = draggingRef.current;
    draggingRef.current = null;
    setDragging(null);
    if (final !== null) onChange(final);
  };

  const nudge = (direction: 1 | -1) => onChange(clamp(Math.round((value + direction * step) / step) * step, min, max));

  return (
    <View style={{ gap: 2 }} testID={testID}>
      <View style={styles.head}>
        <Text variant="caption" tone="secondary">
          {label}
        </Text>
        <Text variant="caption" weight="semibold">
          {format(shown)}
        </Text>
      </View>
      <View style={[styles.row, { gap: spacing.xs }]}>
        <IconButton
          icon="remove"
          size="sm"
          filled
          onPress={() => nudge(-1)}
          disabled={value <= min}
          accessibilityLabel={t('postcards.editor.controls.decrease', { label })}
          testID={testID ? `${testID}-minus` : undefined}
        />
        <View
          style={styles.track}
          onLayout={onLayout}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={move}
          onResponderMove={move}
          onResponderRelease={release}
          onResponderTerminate={release}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ text: format(shown) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(event) => nudge(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
          testID={testID ? `${testID}-track` : undefined}>
          <View style={[styles.rail, styles.inert, { backgroundColor: colors.border }]} />
          <View style={[styles.rail, styles.inert, { backgroundColor: colors.primary, width: THUMB / 2 + ratio * usable, right: undefined }]} />
          <View
            style={[
              styles.thumb,
              styles.inert,
              { left: ratio * usable, backgroundColor: colors.surface, borderColor: colors.primary },
            ]}
          />
        </View>
        <IconButton
          icon="add"
          size="sm"
          filled
          onPress={() => nudge(1)}
          disabled={value >= max}
          accessibilityLabel={t('postcards.editor.controls.increase', { label })}
          testID={testID ? `${testID}-plus` : undefined}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  // 44 pt de haut : la piste se touche facilement même si le trait dessiné est fin.
  track: { flex: 1, height: 44, justifyContent: 'center' },
  rail: { position: 'absolute', left: 0, right: 0, height: 4, borderRadius: 2 },
  thumb: { position: 'absolute', width: THUMB, height: THUMB, borderRadius: THUMB / 2, borderWidth: 2 },
  inert: { pointerEvents: 'none' },
});
