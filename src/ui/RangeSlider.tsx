import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { t } from '@/i18n';
import { haptics } from '@/services/haptics';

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
  /**
   * Appelé encore et encore (doucement, puis un peu plus vite) tant que la poignée de droite est tenue
   * tout au bout : l'écran peut alors agrandir le curseur (montrer des montants plus hauts).
   */
  onEdgeHold?: () => void;
  /** Le doigt est levé. */
  onRelease?: () => void;
  testID?: string;
}

/** Taille visible d'une poignée ; la zone de toucher fait 44 pt de haut. */
const THUMB = 28;
const TOUCH = 44;
/** Montée quand on tient la poignée au bout : un cran toutes les 150 ms au début, jusqu'à 25 ms. */
const HOLD_FIRST_MS = 150;
const HOLD_FASTEST_MS = 25;

type Handle = 'low' | 'high';

/**
 * Curseur à deux poignées (fourchette). On glisse le doigt n'importe où sur la barre : la poignée la
 * plus proche suit. Chaque poignée est réglable à VoiceOver (balayer vers le haut / le bas).
 */
export function RangeSlider({
  steps,
  low,
  high,
  onChange,
  describe,
  lowLabel,
  highLabel,
  onEdgeHold,
  onRelease,
  testID,
}: RangeSliderProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const active = useRef<Handle>('high');
  // Valeurs à jour pour les gestes (le PanResponder est créé une seule fois).
  const latest = useRef({ low, high, steps, width, onChange, onEdgeHold, onRelease });
  useLayoutEffect(() => {
    latest.current = { low, high, steps, width, onChange, onEdgeHold, onRelease };
  });

  // Poignée de droite tenue au bout : on fait monter, lentement d'abord puis de plus en plus vite.
  const hold = useRef<{ timer: ReturnType<typeof setTimeout> | null; since: number }>({ timer: null, since: 0 });
  const stopHold = () => {
    if (hold.current.timer) clearTimeout(hold.current.timer);
    hold.current.timer = null;
  };
  const startHold = () => {
    if (hold.current.timer || !latest.current.onEdgeHold) return;
    hold.current.since = Date.now();
    const tick = () => {
      latest.current.onEdgeHold?.();
      const elapsed = Date.now() - hold.current.since;
      hold.current.timer = setTimeout(tick, Math.max(HOLD_FASTEST_MS, HOLD_FIRST_MS * 0.6 ** (elapsed / 1000)));
    };
    hold.current.timer = setTimeout(tick, HOLD_FIRST_MS * 2);
  };
  useEffect(() => stopHold, []);

  // Les refs ne sont lues que pendant un geste (jamais pendant l'affichage).
  const stepAt = (x: number) => {
    const { steps: count, width: w } = latest.current;
    const usableWidth = Math.max(1, w - THUMB);
    return Math.min(count, Math.max(0, Math.round(((x - THUMB / 2) / usableWidth) * count)));
  };
  const moveTo = (step: number) => {
    const { low: l, high: h, steps: count, onChange: change } = latest.current;
    if (active.current === 'high' && step >= count) startHold();
    else stopHold();
    const next = active.current === 'low' ? { low: Math.min(step, h), high: h } : { low: l, high: Math.max(step, l) };
    if (next.low !== l || next.high !== h) {
      haptics.selection();
      change(next.low, next.high);
    }
  };
  const pan = usePanGesture({
    disableReanimated: true,
    // Glisser à l'horizontale règle le curseur ; un geste vertical laisse défiler la page.
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    onBegin: (event) => {
      const step = stepAt(event.x);
      const { low: l, high: h } = latest.current;
      // Poignée la plus proche ; si elles se touchent, on part du côté où le doigt se trouve.
      if (step === l && step === h) active.current = step === 0 ? 'high' : 'low';
      else if (Math.abs(step - l) !== Math.abs(step - h)) active.current = Math.abs(step - l) < Math.abs(step - h) ? 'low' : 'high';
      else active.current = step < l ? 'low' : 'high';
      moveTo(step);
    },
    onUpdate: (event) => moveTo(stepAt(event.x)),
    onFinalize: () => {
      stopHold();
      latest.current.onRelease?.();
    },
  });

  const usable = Math.max(0, width - THUMB);
  const xOf = (step: number) => (steps > 0 ? (step / steps) * usable : 0);

  const accessibilityFor = (handle: Handle) => ({
    accessible: true,
    accessibilityRole: 'adjustable' as const,
    accessibilityLabel: handle === 'low' ? lowLabel : highLabel,
    accessibilityValue: { text: describe(handle === 'low' ? low : high) },
    accessibilityActions: [
      { name: 'increment' as const, label: t('common.ui.increase') },
      { name: 'decrement' as const, label: t('common.ui.decrease') },
    ],
    onAccessibilityAction: (event: AccessibilityActionEvent) => {
      const delta = event.nativeEvent.actionName === 'increment' ? 1 : -1;
      if (handle === 'low') onChange(Math.min(high, Math.max(0, low + delta)), high);
      else if (delta > 0 && high >= steps && onEdgeHold) onEdgeHold();
      else onChange(low, Math.max(low, Math.min(steps, high + delta)));
    },
  });

  return (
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
}

const styles = StyleSheet.create({
  area: { height: TOUCH, justifyContent: 'center' },
  rail: { position: 'absolute', left: THUMB / 2, right: THUMB / 2, height: 6, borderRadius: 3 },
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
