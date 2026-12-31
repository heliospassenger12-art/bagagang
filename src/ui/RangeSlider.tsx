import { useLayoutEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { t } from '@/i18n';
import { haptics } from '@/services/haptics';

import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface RangeSliderProps {
  /** Nombre de crans : les poignées vont du cran 0 au cran `steps`. */
  steps: number;
  /** Cran de la poignée de gauche (bas de la fourchette). */
  low: number;
  /** Cran de la poignée de droite (haut de la fourchette). */
  high: number;
  onChange: (low: number, high: number) => void;
  /** Texte lu par VoiceOver pour un cran (ex. « 300 € », « sans limite »). */
  describe: (step: number) => string;
  /** Nom de chaque poignée pour VoiceOver (ex. « Minimum », « Maximum »). */
  lowLabel: string;
  highLabel: string;
  /** Repères écrits sous la barre, à leur place (« 1 000 € ») : on voit d'un coup d'œil jusqu'où elle va. */
  marks?: readonly { step: number; label: string }[];
  testID?: string;
}

/** Taille visible d'une poignée ; la zone de toucher fait 44 pt de haut. */
const THUMB = 28;
const TOUCH = 44;
const MARK = 72;
type Handle = 'low' | 'high';

/**
 * Curseur à deux poignées (fourchette). On glisse le doigt n'importe où sur la barre : la poignée la plus proche avance
 * d'autant. Poser le doigt, ou faire défiler la page en passant dessus, ne change rien. Chaque poignée est réglable à
 * VoiceOver (balayer vers le haut / le bas).
 */
export function RangeSlider({
  steps,
  low,
  high,
  onChange,
  describe,
  lowLabel,
  highLabel,
  marks,
  testID,
}: RangeSliderProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  /** La poignée tenue et son cran au moment où le doigt se pose ; `null` : les deux se touchent, le sens décidera. */
  const held = useRef<{ handle: Handle | null; from: number }>({ handle: 'high', from: 0 });
  // Valeurs à jour pour les gestes (le PanResponder est créé une seule fois).
  const latest = useRef({ low, high, steps, width, onChange });
  useLayoutEffect(() => {
    latest.current = { low, high, steps, width, onChange };
  });

  // Les refs ne sont lues que pendant un geste (jamais pendant l'affichage).
  const stepAt = (x: number) => {
    const { steps: count, width: w } = latest.current;
    const usableWidth = Math.max(1, w - THUMB);
    return Math.min(count, Math.max(0, Math.round(((x - THUMB / 2) / usableWidth) * count)));
  };
  const moveTo = (step: number) => {
    const { low: l, high: h, onChange: change } = latest.current;
    const next = held.current.handle === 'low' ? { low: Math.min(step, h), high: h } : { low: l, high: Math.max(step, l) };
    if (next.low !== l || next.high !== h) {
      haptics.selection();
      change(next.low, next.high);
    }
  };
  const pan = usePanGesture({
    disableReanimated: true,
    // Glisser à l'horizontale règle le curseur ; un geste vertical laisse défiler la page.
    activeOffsetX: [-8, 8],
    failOffsetY: [-10, 10],
    onBegin: (event) => {
      const step = stepAt(event.x);
      const { low: l, high: h } = latest.current;
      const handle = l === h ? null : Math.abs(step - l) < Math.abs(step - h) ? 'low' : 'high';
      held.current = { handle, from: handle === 'low' ? l : h };
    },
    onUpdate: (event) => {
      const { steps: count, width: w } = latest.current;
      const moved = Math.round((event.translationX / Math.max(1, w - THUMB)) * count);
      if (moved !== 0) held.current.handle ??= moved < 0 ? 'low' : 'high';
      if (held.current.handle) moveTo(Math.min(count, Math.max(0, held.current.from + moved)));
    },
  });

  const usable = Math.max(0, width - THUMB);
  const xOf = (step: number) => (steps > 0 ? (step / steps) * usable : 0);

  const nudge = (handle: Handle, delta: number) => {
    if (handle === 'low') onChange(Math.min(high, Math.max(0, low + delta)), high);
    else onChange(low, Math.max(low, Math.min(steps, high + delta)));
  };
  const accessibilityFor = (handle: Handle) => ({
    accessible: true,
    accessibilityRole: 'adjustable' as const,
    accessibilityLabel: handle === 'low' ? lowLabel : highLabel,
    accessibilityValue: { min: 0, max: steps, now: handle === 'low' ? low : high, text: describe(handle === 'low' ? low : high) },
    // Le navigateur ne lit que ces noms-là ; les flèches du clavier y règlent la poignée.
    ...(Platform.OS === 'web'
      ? {
          'aria-valuemin': 0,
          'aria-valuemax': steps,
          'aria-valuenow': handle === 'low' ? low : high,
          'aria-valuetext': describe(handle === 'low' ? low : high),
          tabIndex: 0 as const,
          onKeyDown: (event: object) => {
            const { key, preventDefault } = event as unknown as KeyboardEvent;
            const delta = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[key];
            if (!delta) return;
            preventDefault.call(event);
            nudge(handle, delta);
          },
        }
      : null),
    accessibilityActions: [
      { name: 'increment' as const, label: t('common.ui.increase') },
      { name: 'decrement' as const, label: t('common.ui.decrease') },
    ],
    onAccessibilityAction: (event: AccessibilityActionEvent) => nudge(handle, event.nativeEvent.actionName === 'increment' ? 1 : -1),
  });

  const slider = (
    <GestureDetector gesture={pan}>
      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.area} testID={testID}>
        <View style={[styles.rail, { backgroundColor: colors.border }]} />
        <View
          style={[styles.rail, { backgroundColor: colors.primary, left: xOf(low) + THUMB / 2, right: undefined, width: xOf(high) - xOf(low) }]}
        />
        {(['low', 'high'] as const).map((handle) => (
          <View
            key={handle}
            {...accessibilityFor(handle)}
            testID={testID ? `${testID}-${handle}` : undefined}
            style={[
              styles.thumb,
              {
                left: xOf(handle === 'low' ? low : high),
                backgroundColor: colors.surface,
                borderColor: colors.primary,
                shadowColor: colors.text,
              },
            ]}
          />
        ))}
      </View>
    </GestureDetector>
  );
  if (!marks) return slider;
  return (
    <View>
      {slider}
      {/* Chaque montant est déjà dit par les poignées : inutile de le relire à VoiceOver. */}
      <View style={styles.marks} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {width > 0
          ? marks.map(({ step, label }) => {
              const edge = step <= 0 ? 'left' : step >= steps ? 'right' : null;
              const place = edge === 'left' ? { left: 0 } : edge === 'right' ? { right: 0 } : { left: xOf(step) + THUMB / 2 - MARK / 2, width: MARK };
              return (
                <Text key={step} variant="caption" tone="secondary" numberOfLines={1} align={edge ?? 'center'} style={[styles.mark, place]}>
                  {label}
                </Text>
              );
            })
          : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { height: TOUCH, justifyContent: 'center' },
  rail: { position: 'absolute', left: THUMB / 2, right: THUMB / 2, height: 6, borderRadius: 3 },
  marks: { height: 18 },
  mark: { position: 'absolute', top: 0 },
  thumb: {
    position: 'absolute',
    top: (TOUCH - THUMB) / 2,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 3,
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
});
