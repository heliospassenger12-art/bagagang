import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { t } from '@/i18n';
import { brand } from '@/ui/brand';

import { Suitcase } from './Suitcase';

/**
 * Petite animation d'ouverture BagaGang (1,8 s en tout, jamais plus de 2 s).
 *
 *   0,00 s  trois valises arrivent du bas, l'une après l'autre, avec un petit rebond ;
 *   0,52 s  le nom « BagaGang » apparaît ;
 *   0,70 s  les trois valises font un saut ensemble ;
 *   0,85 s  la phrase d'accroche apparaît ;
 *   1,50 s  tout s'efface en douceur sur l'app.
 *
 * Un toucher la fait passer tout de suite. Avec « Réduire les animations », le logo
 * s'affiche sans mouvement puis s'efface. Tout tourne sur le fil d'animation (Reanimated),
 * l'app continue de se charger derrière.
 */

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const DROP = 160;
const STAGGER = 90;
const WORDMARK_AT = 520;
const HOP_AT = 700;
const TAGLINE_AT = 850;
const EXIT_AT = 1500;
const EXIT_MS = 300;
const REDUCED_HOLD = 700;
const REDUCED_EXIT_MS = 200;
const SKIP_MS = 160;

/** Les trois valises de la bande : taille, couleur, autocollant. */
const BAND = [
  { width: 78, height: 94, body: brand.colors.soleil, sticker: brand.colors.corail },
  { width: 102, height: 130, body: brand.colors.corail, sticker: brand.colors.soleil },
  { width: 84, height: 108, body: brand.colors.sable, sticker: brand.colors.lagon },
] as const;

export interface LaunchAnimationProps {
  /** Appelée une fois l'animation terminée (ou passée) : on peut alors la retirer. */
  onDone: () => void;
}

export function LaunchAnimation({ onDone }: LaunchAnimationProps) {
  const reduced = useReducedMotion();
  const [fontsLoaded, fontError] = useFonts({ [brand.fontFamily]: Fredoka_700Bold });
  const ready = fontsLoaded || fontError != null;

  const curtain = useSharedValue(1);
  const zoom = useSharedValue(1);
  const hop = useSharedValue(0);
  const drops = [useSharedValue(reduced ? 0 : DROP), useSharedValue(reduced ? 0 : DROP), useSharedValue(reduced ? 0 : DROP)];
  const wordmark = useSharedValue(reduced ? 1 : 0);
  const tagline = useSharedValue(reduced ? 1 : 0);

  const [leaving, setLeaving] = useState(false);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finished = useRef(false);

  const finish = useCallback(
    (afterMs: number) => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
      doneTimer.current = setTimeout(() => {
        if (finished.current) return;
        finished.current = true;
        onDone();
      }, afterMs);
    },
    [onDone],
  );

  // Lancement : une seule fois, dès que la police du nom est prête (ou a échoué).
  useEffect(() => {
    if (!ready) return;
    if (reduced) {
      curtain.set(withDelay(REDUCED_HOLD, withTiming(0, { duration: REDUCED_EXIT_MS })));
      finish(REDUCED_HOLD + REDUCED_EXIT_MS + 20);
    } else {
      drops.forEach((drop, index) => {
        drop.set(withDelay(index * STAGGER, withSpring(0, { duration: 520, dampingRatio: 0.55 })));
      });
      hop.set(
        withDelay(
          HOP_AT,
          withSequence(
            withTiming(-16, { duration: 140, easing: EASE_OUT }),
            withSpring(0, { duration: 360, dampingRatio: 0.5 }),
          ),
        ),
      );
      wordmark.set(withDelay(WORDMARK_AT, withSpring(1, { duration: 420, dampingRatio: 0.65 })));
      tagline.set(withDelay(TAGLINE_AT, withTiming(1, { duration: 220, easing: EASE_OUT })));
      curtain.set(withDelay(EXIT_AT, withTiming(0, { duration: EXIT_MS, easing: EASE_OUT })));
      zoom.set(withDelay(EXIT_AT, withTiming(1.06, { duration: EXIT_MS, easing: EASE_OUT })));
      finish(EXIT_AT + EXIT_MS + 20);
    }
    return () => {
      if (doneTimer.current) clearTimeout(doneTimer.current);
    };
    // Les valeurs partagées gardent la même identité : l'animation ne part qu'une fois.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, reduced]);

  const skip = () => {
    if (leaving) return;
    setLeaving(true);
    curtain.set(withTiming(0, { duration: SKIP_MS, easing: EASE_OUT }));
    finish(SKIP_MS + 20);
  };

  const curtainStyle = useAnimatedStyle(() => ({ opacity: curtain.get() }));
  const stageStyle = useAnimatedStyle(() => ({ transform: [{ scale: zoom.get() }] }));
  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, wordmark.get() * 1.4),
    transform: [{ translateY: (1 - wordmark.get()) * 12 }, { scale: 0.9 + wordmark.get() * 0.1 }],
  }));
  const taglineStyle = useAnimatedStyle(() => ({ opacity: tagline.get() }));

  const fontFamily = fontsLoaded ? brand.fontFamily : undefined;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.curtain, curtainStyle]}>
      <StatusBar style="light" />
      <Pressable
        style={styles.fill}
        onPress={skip}
        accessibilityRole="button"
        accessibilityLabel={brand.name}
        accessibilityHint={t('launch.skipHint')}>
        {ready ? (
          <Animated.View style={[styles.stage, stageStyle]}>
            <View style={styles.band}>
              {BAND.map((bag, index) => (
                <BandSuitcase key={bag.body} drop={drops[index]} hop={hop} hopDelayShare={index}>
                  <Suitcase
                    width={bag.width}
                    height={bag.height}
                    body={bag.body}
                    ink={brand.colors.nuit}
                    sticker={bag.sticker}
                  />
                </BandSuitcase>
              ))}
            </View>
            <Animated.View style={wordmarkStyle}>
              <Text style={[styles.wordmark, fontFamily ? { fontFamily } : styles.wordmarkFallback]}>
                {brand.wordmark[0]}
                <Text style={styles.gang}>{brand.wordmark[1]}</Text>
              </Text>
            </Animated.View>
            <Animated.Text style={[styles.tagline, taglineStyle]}>{t('launch.tagline')}</Animated.Text>
          </Animated.View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

interface BandSuitcaseProps {
  drop: SharedValue<number>;
  hop: SharedValue<number>;
  /** Rang de la valise : celle du milieu saute un peu plus haut. */
  hopDelayShare: number;
  children: React.ReactNode;
}

/** Une valise qui tombe en place puis saute avec les autres. */
function BandSuitcase({ drop, hop, hopDelayShare, children }: BandSuitcaseProps) {
  const lift = hopDelayShare === 1 ? 1.25 : 1;
  const style = useAnimatedStyle(() => ({
    opacity: drop.get() > DROP * 0.85 ? 0 : 1,
    transform: [{ translateY: drop.get() + hop.get() * lift }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  // Couleurs de marque fixes (voir `src/ui/brand.ts`) : l'ouverture est la même en clair et en sombre.
  curtain: { backgroundColor: brand.colors.lagon, zIndex: 1000 },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stage: { alignItems: 'center' },
  band: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 22 },
  wordmark: { fontSize: 56, lineHeight: 66, color: brand.colors.sable, letterSpacing: 0.5 },
  wordmarkFallback: { fontWeight: '800' },
  gang: { color: brand.colors.soleil },
  tagline: { marginTop: 6, fontSize: 17, color: brand.colors.sable, fontWeight: '600' },
});
