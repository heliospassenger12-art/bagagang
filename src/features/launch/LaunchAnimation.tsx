import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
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
import { GANG_PICTURES, type GangPictureId } from '@/ui/gangPictures';

import { Suitcase } from './Suitcase';

/**
 * Animation d'ouverture BagaGang : 1,84 s en tout, jamais plus de 2 s.
 *
 * La bande de voyageurs de l'écran d'accueil saute dans la valise, la valise décolle comme un
 * avion en laissant une traînée de fumée blanche, et la fumée se rassemble en un nuage où
 * apparaît « BagaGang ». Puis tout s'efface sur l'app.
 *
 *   Élément        Rôle         Début    Durée   Mouvement                         Lien
 *   Voyageurs      principal    0,12 s   360 ms  saut en arc vers la valise        décalés 0/60/110/150 ms
 *   Valise         principal    0,52 s   —       se tasse à l'arrivée du gang      à l'arrivée des sauts
 *   Valise         principal    0,60 s   600 ms  décolle en courbe, sort en haut   enchaîne après le tassement
 *   Fumée          soutien      —        —       bouffées posées sur la trajectoire suit la valise
 *   Nuage          soutien      1,08 s   320 ms  les bouffées se rassemblent       avant la sortie de la valise
 *   Nom            principal    1,18 s   400 ms  apparaît dans le nuage            quand le nuage est formé
 *   Rideau         —            1,56 s   260 ms  fondu vers l'app                  —
 *
 * Tout tourne sur le fil d'animation (Reanimated). Un toucher passe l'animation. Avec
 * « Réduire les animations », le nuage et le nom s'affichent sans mouvement puis s'effacent.
 */

// --- Scène : tout est placé sur une scène de 360 × 480, agrandie pour l'écran. ---
const STAGE_W = 360;
const STAGE_H = 480;
const GROUND = 410;
const TRAVELER_W = 60;
const TRAVELER_H = 146;
const BAG = { x: 180, w: 100, h: 126 };
const BAG_Y = GROUND - BAG.h / 2;
/** Point du haut de la valise où plongent les voyageurs. */
const MOUTH = { x: BAG.x, y: GROUND - BAG.h + 10 };

const CAST: readonly { id: GangPictureId; x: number; delay: number }[] = [
  { id: 'adultCurly', x: 100, delay: 0 },
  { id: 'adultHat', x: 38, delay: 110 },
  { id: 'adultGlasses', x: 260, delay: 60 },
  { id: 'adultBun', x: 322, delay: 150 },
];

/** Trajectoire de la valise : une courbe qui monte vers la gauche puis part en haut à droite. */
const P0 = { x: BAG.x, y: BAG_Y };
const P1 = { x: 30, y: 250 };
const P2 = { x: 600, y: -300 };

/** Nuage final : centre et bouffées (décalage, rayon). */
const CLOUD = { x: 180, y: 190 };
const PUFFS: readonly { t: number; dx: number; dy: number; r: number }[] = [
  { t: 0.06, dx: -120, dy: 16, r: 30 },
  { t: 0.11, dx: -96, dy: -14, r: 34 },
  { t: 0.16, dx: -70, dy: 30, r: 36 },
  { t: 0.21, dx: -58, dy: -30, r: 40 },
  { t: 0.26, dx: -26, dy: 32, r: 40 },
  { t: 0.31, dx: -16, dy: -40, r: 44 },
  { t: 0.36, dx: 14, dy: 34, r: 40 },
  { t: 0.41, dx: 26, dy: -36, r: 44 },
  { t: 0.46, dx: 52, dy: 30, r: 38 },
  { t: 0.51, dx: 66, dy: -26, r: 40 },
  { t: 0.56, dx: 94, dy: 20, r: 36 },
  { t: 0.61, dx: 104, dy: -8, r: 34 },
  { t: 0.66, dx: 126, dy: 14, r: 28 },
];
/** Rayon d'une bouffée juste après le passage de la valise. */
const TRAIL_R = 17;

// --- Temps (ms) ---
const FADE_IN = 150;
const JUMP_AT = 120;
const JUMP_MS = 360;
const SQUASH_AT = 520;
const TAKEOFF_AT = 600;
const FLIGHT_MS = 600;
const GATHER_AT = 1080;
const GATHER_MS = 320;
const WORDMARK_AT = 1180;
const EXIT_AT = 1560;
const EXIT_MS = 260;
const REDUCED_HOLD = 700;
const REDUCED_EXIT_MS = 200;
const SKIP_MS = 160;

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
/** Décollage : démarre doucement puis prend de la vitesse, comme un avion. */
const EASE_TAKEOFF = Easing.bezier(0.4, 0, 0.7, 0.6);

/** Point et direction (en degrés) sur la trajectoire, pour `t` de 0 à 1. */
function flightPoint(t: number) {
  'worklet';
  const u = 1 - t;
  const x = u * u * P0.x + 2 * u * t * P1.x + t * t * P2.x;
  const y = u * u * P0.y + 2 * u * t * P1.y + t * t * P2.y;
  const dx = 2 * u * (P1.x - P0.x) + 2 * t * (P2.x - P1.x);
  const dy = 2 * u * (P1.y - P0.y) + 2 * t * (P2.y - P1.y);
  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

function clamp01(value: number) {
  'worklet';
  return Math.min(1, Math.max(0, value));
}

export interface LaunchAnimationProps {
  /** Appelée une fois l'animation terminée (ou passée) : on peut alors la retirer. */
  onDone: () => void;
}

export function LaunchAnimation({ onDone }: LaunchAnimationProps) {
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const scale = Math.min(width / STAGE_W, height / STAGE_H, 1.3);
  const [fontsLoaded, fontError] = useFonts({ [brand.fontFamily]: Fredoka_700Bold });
  const ready = fontsLoaded || fontError != null;

  const curtain = useSharedValue(1);
  const appear = useSharedValue(reduced ? 1 : 0);
  const jumps = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];
  const squash = useSharedValue(1);
  const flight = useSharedValue(0);
  const gather = useSharedValue(reduced ? 1 : 0);
  const wordmark = useSharedValue(reduced ? 1 : 0);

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
      // Reanimated saute d'office les animations quand le réglage est actif : on garde ici
      // l'attente et le fondu (aucun mouvement), sinon le logo disparaîtrait aussitôt.
      curtain.set(
        withDelay(
          REDUCED_HOLD,
          withTiming(0, { duration: REDUCED_EXIT_MS, reduceMotion: ReduceMotion.Never }),
          ReduceMotion.Never,
        ),
      );
      finish(REDUCED_HOLD + REDUCED_EXIT_MS + 20);
    } else {
      appear.set(withTiming(1, { duration: FADE_IN, easing: EASE_OUT }));
      CAST.forEach((member, index) => {
        jumps[index].set(
          withDelay(JUMP_AT + member.delay, withTiming(1, { duration: JUMP_MS, easing: Easing.inOut(Easing.quad) })),
        );
      });
      squash.set(
        withDelay(
          SQUASH_AT,
          withSequence(
            withTiming(0.88, { duration: 90, easing: EASE_OUT }),
            withSpring(1, { duration: 300, dampingRatio: 0.45 }),
          ),
        ),
      );
      flight.set(withDelay(TAKEOFF_AT, withTiming(1, { duration: FLIGHT_MS, easing: EASE_TAKEOFF })));
      gather.set(withDelay(GATHER_AT, withTiming(1, { duration: GATHER_MS, easing: EASE_OUT })));
      wordmark.set(withDelay(WORDMARK_AT, withSpring(1, { duration: 400, dampingRatio: 0.62 })));
      curtain.set(withDelay(EXIT_AT, withTiming(0, { duration: EXIT_MS, easing: EASE_OUT })));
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
  const groundStyle = useAnimatedStyle(() => ({
    opacity: reduced ? 0 : appear.get() * (1 - flight.get()),
    transform: [{ translateY: (1 - appear.get()) * 8 }],
  }));
  const bagStyle = useAnimatedStyle(() => {
    const f = flight.get();
    const point = flightPoint(f);
    // Au sol la valise est droite ; en vol elle s'incline dans le sens de la course.
    const lean = (point.angle + 90) * clamp01(f * 5);
    const s = squash.get();
    return {
      opacity: reduced ? 0 : appear.get() * (1 - clamp01((f - 0.85) / 0.15)),
      transform: [
        { translateX: point.x - BAG.w / 2 },
        { translateY: point.y - BAG.h / 2 + (1 - s) * BAG.h * 0.5 + (1 - appear.get()) * 8 },
        { rotate: `${lean}deg` },
        { scaleX: (2 - s) * (1 - f * 0.45) },
        { scaleY: s * (1 - f * 0.45) },
      ],
    };
  });
  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: clamp01(wordmark.get() * 1.4),
    transform: [{ scale: 0.88 + wordmark.get() * 0.12 }],
  }));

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
          <View style={[styles.stage, { transform: [{ scale }] }]}>
            <Animated.View style={[styles.ground, groundStyle]} />
            {PUFFS.map((puff) => (
              <Puff key={puff.t} puff={puff} flight={flight} gather={gather} reduced={reduced} />
            ))}
            <Animated.View style={[styles.abs, { width: BAG.w, height: BAG.h }, bagStyle]}>
              <Suitcase
                width={BAG.w}
                height={BAG.h}
                body={brand.colors.corail}
                ink={brand.colors.nuit}
                sticker={brand.colors.soleil}
              />
            </Animated.View>
            {reduced
              ? null
              : CAST.map((member, index) => (
                  <Jumper key={member.id} id={member.id} x={member.x} jump={jumps[index]} appear={appear} />
                ))}
            <Animated.View style={[styles.wordmarkBox, wordmarkStyle]} pointerEvents="none">
              <Text style={[styles.wordmark, fontsLoaded ? { fontFamily: brand.fontFamily } : styles.wordmarkFallback]}>
                {brand.wordmark[0]}
                <Text style={styles.secondA}>{brand.wordmark[1]}</Text>
                <Text style={styles.gang}>{brand.wordmark[2]}</Text>
              </Text>
            </Animated.View>
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

interface JumperProps {
  id: GangPictureId;
  x: number;
  jump: SharedValue<number>;
  appear: SharedValue<number>;
}

/** Un voyageur qui saute en arc dans la valise, en rapetissant. */
function Jumper({ id, x, jump, appear }: JumperProps) {
  const startY = GROUND - TRAVELER_H / 2;
  // Plus le voyageur est loin de la valise, plus il saute haut.
  const arc = 70 + Math.abs(x - MOUTH.x) * 0.35;
  const style = useAnimatedStyle(() => {
    const p = jump.get();
    const cx = x + (MOUTH.x - x) * p;
    const cy = startY + (MOUTH.y - startY) * p - arc * Math.sin(Math.PI * p);
    const s = 1 - 0.7 * p * p;
    return {
      opacity: appear.get() * (1 - clamp01((p - 0.8) / 0.2)),
      transform: [
        { translateX: cx - TRAVELER_W / 2 },
        { translateY: cy - TRAVELER_H / 2 + (1 - appear.get()) * 8 },
        // Petite vrille vers la valise pendant le saut.
        { rotate: `${(MOUTH.x > x ? 1 : -1) * 25 * Math.sin(Math.PI * p)}deg` },
        { scale: s },
      ],
    };
  });
  return (
    <Animated.View style={[styles.abs, { width: TRAVELER_W, height: TRAVELER_H }, style]}>
      <Image source={GANG_PICTURES[id].source} style={styles.traveler} resizeMode="contain" fadeDuration={0} />
    </Animated.View>
  );
}

interface PuffProps {
  puff: (typeof PUFFS)[number];
  flight: SharedValue<number>;
  gather: SharedValue<number>;
  reduced: boolean;
}

/** Une bouffée de fumée : posée derrière la valise à son passage, puis rassemblée dans le nuage. */
function Puff({ puff, flight, gather, reduced }: PuffProps) {
  const size = puff.r * 2;
  const style = useAnimatedStyle(() => {
    const g = gather.get();
    const born = reduced ? 1 : clamp01((flight.get() - puff.t) * 10);
    const trail = flightPoint(puff.t);
    const x = trail.x + (CLOUD.x + puff.dx - trail.x) * g;
    const y = trail.y + (CLOUD.y + puff.dy - trail.y) * g;
    const r = (TRAIL_R + (puff.r - TRAIL_R) * g) * (0.4 + 0.6 * born);
    return {
      opacity: born,
      transform: [{ translateX: x - puff.r }, { translateY: y - puff.r }, { scale: r / puff.r }],
    };
  });
  return <Animated.View style={[styles.abs, styles.puff, { width: size, height: size, borderRadius: puff.r }, style]} />;
}

const styles = StyleSheet.create({
  traveler: { width: '100%', height: '100%' },
  // Couleurs de marque fixes (voir `src/ui/brand.ts`) : l'ouverture est la même en clair et en sombre.
  curtain: { backgroundColor: brand.colors.lagon, zIndex: 1000 },
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stage: { width: STAGE_W, height: STAGE_H },
  abs: { position: 'absolute', left: 0, top: 0 },
  ground: {
    position: 'absolute',
    left: 20,
    width: STAGE_W - 40,
    top: GROUND - 4,
    height: 10,
    borderRadius: 5,
    backgroundColor: brand.colors.lagonDeep,
  },
  puff: { backgroundColor: brand.colors.sable },
  wordmarkBox: {
    position: 'absolute',
    left: 0,
    width: STAGE_W,
    top: CLOUD.y - 36,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: { fontSize: 50, lineHeight: 62, color: brand.colors.lagon, letterSpacing: 0.5 },
  wordmarkFallback: { fontWeight: '800' },
  secondA: { color: brand.colors.soleil },
  gang: { color: brand.colors.corail },
});
