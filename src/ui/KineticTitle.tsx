import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';

import { BrandTitle } from './BrandText';

/** Décalage entre deux mots, et durée de chacun. */
const STEP = 70;
const RISE = 520;
/** Hauteur de ligne de `BrandTitle`. */
const LEADING = 1.18;

/**
 * Titre qui arrive mot à mot, chacun montant derrière un cache, avec un léger dépassement. Joué à l'apparition ; donner une
 * `key` pour le rejouer. VoiceOver lit la phrase entière ; « Réduire les animations » : le titre est là d'emblée.
 */
export function KineticTitle({ children, size = 32, color, align = 'left', leading = LEADING, delay = 0, style, testID }: {
  children: string;
  size?: number;
  color: string;
  align?: 'left' | 'center';
  /** Écart entre deux lignes, en part de la taille : plus serré pour un titre court en grand. */
  leading?: number;
  /** Attente avant le premier mot (ms). */
  delay?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const reduced = useReducedMotion();
  // « ! » et « ? » restent collés au mot d'avant : jamais seuls au début d'une ligne.
  const lines = children.split('\n').map((line) => line.split(/ (?![!?:;»])/));
  const count = lines.reduce((sum, words) => sum + words.length, 0);
  const total = RISE + STEP * (count - 1);
  const clock = useSharedValue(reduced ? total : 0);
  useEffect(() => {
    if (reduced) return;
    clock.set(withDelay(delay, withTiming(total, { duration: total, easing: Easing.linear })));
  }, [clock, delay, reduced, total]);
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={children.replace(/\n/g, ' ')} style={style} testID={testID}>
      {lines.map((words, row) => {
        const before = lines.slice(0, row).reduce((sum, line) => sum + line.length, 0);
        return (
          <View key={row} style={[styles.line, { justifyContent: align === 'center' ? 'center' : 'flex-start', columnGap: size * 0.24, marginTop: row > 0 ? size * (leading - LEADING) : 0 }]}>
            {words.map((word, index) => (
              <Word key={index} at={(before + index) * STEP} clock={clock} size={size} color={color}>
                {word}
              </Word>
            ))}
          </View>
        );
      })}
    </View>
  );
}

function Word({ children, at, clock, size, color }: { children: string; at: number; clock: SharedValue<number>; size: number; color: string }) {
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (clock.get() - at) / RISE)) - 1;
    // Sortie avec un petit dépassement (1,15).
    const p = 1 + 2.15 * t * t * t + 1.15 * t * t;
    return { transform: [{ translateY: (1 - p) * size * 1.25 }, { rotate: `${(1 - p) * 7}deg` }] };
  });
  return (
    // Un peu d'air sous la ligne et au-dessus : les accents et les jambages ne sont pas rognés.
    <View style={[styles.mask, { paddingTop: size * 0.08, marginTop: -size * 0.08, paddingBottom: size * 0.06, marginBottom: -size * 0.06 }]}>
      <Animated.View style={[styles.word, style]}>
        <BrandTitle size={size} color={color}>
          {children}
        </BrandTitle>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', flexWrap: 'wrap' },
  mask: { overflow: 'hidden' },
  word: { transformOrigin: '0% 100%' },
});
