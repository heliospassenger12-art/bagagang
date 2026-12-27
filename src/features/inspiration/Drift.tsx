import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

import { brand } from '@/ui/brand';

import type { DriftKind } from './envieLook';

/** Un tour complet : toutes les vitesses en sont des multiples, la boucle ne se voit pas. */
const LOOP = 24_000;
/** (place de gauche à droite, départ, tours par boucle, taille) */
const BITS: readonly (readonly [number, number, number, number])[] = [
  [0.08, 0.1, 2, 9], [0.2, 0.62, 3, 6], [0.31, 0.35, 2, 11], [0.44, 0.85, 3, 7], [0.55, 0.2, 2, 8],
  [0.66, 0.5, 3, 10], [0.76, 0.05, 2, 6], [0.86, 0.72, 2, 9], [0.95, 0.4, 3, 7],
];

/** Ce qui flotte devant l'affiche : pétales, neige, éclats de lumière. Immobile et absent avec « Réduire les animations ». */
export function Drift({ kind, color, width, height }: { kind: DriftKind; color: string; width: number; height: number }) {
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const clock = useSharedValue(0);
  useEffect(() => {
    if (reduced || !focused) return;
    clock.set(0);
    clock.set(withRepeat(withTiming(1, { duration: LOOP, easing: Easing.linear }), -1));
    return () => cancelAnimation(clock);
  }, [clock, focused, reduced]);
  if (reduced) return null;
  return (
    <View style={styles.layer} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {BITS.map((bit, index) => (
        <Bit key={`${kind}${index}`} bit={bit} kind={kind} color={color} clock={clock} width={width} height={height} />
      ))}
    </View>
  );
}

function Bit({ bit: [x, start, turns, size], kind, color, clock, width, height }: { bit: readonly [number, number, number, number]; kind: DriftKind; color: string; clock: SharedValue<number>; width: number; height: number }) {
  const style = useAnimatedStyle(() => {
    const go = (clock.get() * turns + start) % 1;
    const sway = Math.sin(go * Math.PI * 4 + start * 9);
    // Les étincelles montent, le reste tombe ; tout apparaît et disparaît en douceur.
    const along = kind === 'spark' ? 1 - go : go;
    return {
      opacity: Math.sin(go * Math.PI) * (kind === 'spark' ? 0.55 + 0.45 * sway : 0.9),
      transform: [{ translateX: x * width + sway * 16 }, { translateY: height * (0.12 + 0.8 * along) }, { rotate: `${go * 360 + start * 200}deg` }],
    };
  });
  const shape = kind === 'petal' ? { width: size * 1.5, height: size, borderTopLeftRadius: size, borderBottomRightRadius: size, borderTopRightRadius: 2, borderBottomLeftRadius: 2 } : { width: size, height: size, borderRadius: size / 2 };
  return <Animated.View style={[styles.bit, shape, { backgroundColor: kind === 'snow' ? brand.packs.gloss : color }, style]} />;
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  bit: { position: 'absolute', left: 0, top: 0 },
});
