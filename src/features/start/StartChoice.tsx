import { LinearGradient } from 'expo-linear-gradient';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { AlertDot, KineticTitle, PressableScale, Text, useSafeInsets, useBarColor, useTheme } from '@/ui';
import { brand } from '@/ui/brand';

import { FlyingPlane } from './FlyingPlane';
import { Pack, PACK_RATIO } from './Pack';
import { PACKS } from './packLook';
import { Rays } from './Rays';
import { frontOf, nearest, poseAt, ringOffset, settle } from './ring';
import type { StartWay } from './startPaths';
import { openStartVeil } from './veilStore';

/**
 * Le carrousel (première ouverture, puis `/start`) : des pochettes en grand, qui tournent sur un manège sans fin. On
 * glisse, ou on touche une voisine ; toucher la pochette de devant (ou « Ouvrir ») la fait exploser vers nous (`StartVeil`).
 *
 * Deux valeurs mènent tout : `position` (où en est le manège, 0 = première pochette) et `time` (les secondes, pour ce qui
 * vit au repos : rayons, reflet, avion). Transform et opacité seulement. « Réduire les animations » : rien ne tourne
 * tout seul, et la pochette s'ouvre directement.
 */
const SPRING = { damping: 19, stiffness: 170, mass: 0.9 } as const;

export interface StartChoiceProps {
  /** Les pochettes du manège : trois à la première ouverture, cinq quand on a des voyages. */
  ways: readonly StartWay[];
  /** La petite phrase du haut : « Bienvenue Léa ! », « Bonjour Léa ». */
  greeting: string;
  /** Le mot du bouton qui mène à l'accueil. */
  laterLabel: string;
  /** Pastille rouge : l'accueil a une alerte à montrer. */
  laterAlert?: boolean;
  onChoose: (way: StartWay) => void;
  /** Le tutoriel, proposé tant qu'on n'a pas de voyage (ensuite : « Mon compte »). */
  onTutorial?: () => void;
  /** « Plus tard » : l'accueil, sans rien commencer. */
  onLater: () => void;
}

export function StartChoice({ ways, greeting, laterLabel, laterAlert = false, onChoose, onTutorial, onLater }: StartChoiceProps) {
  const count = ways.length;
  const { spacing, radius } = useTheme();
  const insets = useSafeInsets();
  const reduced = useReducedMotion();
  const focused = useIsFocused();
  const { width } = useWindowDimensions();
  const [stage, setStage] = useState(0);
  const [front, setFront] = useState(0);

  // Il arrive en tournant : on voit d'emblée qu'il y a plusieurs pochettes et qu'elles défilent.
  const position = useSharedValue(reduced ? 0 : -2.4);
  const from = useSharedValue(0);
  const time = useSharedValue(0);
  const settled = useSharedValue(reduced);
  const ready = stage > 0;
  useEffect(() => {
    if (reduced || !ready) return;
    position.set(
      withDelay(120, withTiming(0, { duration: 1250, easing: Easing.bezier(0.16, 1, 0.3, 1) }, () => {
        settled.set(true);
      })),
    );
  }, [position, ready, reduced, settled]);
  useEffect(() => {
    if (reduced || !focused) return;
    const start = time.get();
    time.set(withTiming(start + 3600, { duration: 3_600_000, easing: Easing.linear }));
    return () => cancelAnimation(time);
  }, [focused, reduced, time]);

  const seen = (index: number, byHand: boolean) => {
    setFront(index);
    if (byHand) haptics.selection();
  };
  useAnimatedReaction(
    () => frontOf(position.get(), count),
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(seen, now, settled.get());
    },
  );

  const packWidth = Math.max(120, Math.min(width * 0.7, (stage - 36) / PACK_RATIO, 340));
  const reach = Math.min(width * 0.5 + packWidth * 0.14, packWidth * 1.02);
  // Sur le site, le doigt qui se lève après avoir glissé « touche » aussi la pochette : on ne l'écoute pas.
  const dragged = useRef(false);
  const pan = usePanGesture({
    disableReanimated: true,
    activeOffsetX: [-8, 8],
    failOffsetY: [-24, 24],
    onActivate: () => {
      dragged.current = true;
      cancelAnimation(position);
      settled.set(true);
      from.set(position.get());
    },
    onUpdate: (event) => {
      position.set(from.get() - event.translationX / reach);
    },
    onDeactivate: (event) => {
      setTimeout(() => {
        dragged.current = false;
      }, 120);
      const speed = -event.velocityX / reach;
      position.set(withSpring(settle(from.get(), position.get(), speed), { ...SPRING, velocity: speed }));
    },
  });

  const slot = useRef<ViewInstance>(null);
  const chosen = useRef(false);
  // De retour sur le carrousel : les pochettes s'ouvrent à nouveau.
  useEffect(() => {
    if (focused) chosen.current = false;
  }, [focused]);
  const open = (way: StartWay) => {
    if (chosen.current) return;
    chosen.current = true;
    haptics.light();
    if (reduced || !slot.current) {
      onChoose(way);
      return;
    }
    slot.current.measureInWindow((x, y, w, h) => openStartVeil({ way, from: { x, y, width: w, height: h }, onCovered: () => onChoose(way) }));
  };
  const touch = (index: number) => {
    if (dragged.current) return;
    if (index === front) open(ways[index] as StartWay);
    else position.set(withSpring(nearest(index, position.get(), count), SPRING));
  };

  const way = ways[front] as StartWay;
  const look = PACKS[way];
  useBarColor(focused ? look.sky[0] : null);
  return (
    <View style={styles.screen} testID="onboarding-choice">
      {ways.map((key, index) => (
        <Sky key={key} way={key} index={index} count={count} position={position} />
      ))}
      <Halo position={position} time={time} size={Math.max(width * 1.9, 640)} top={insets.top + 110 + stage / 2} />

      <View style={{ paddingTop: insets.top + spacing.xs, paddingHorizontal: spacing.xl }}>
        <View style={styles.bar}>
          <Text variant="callout" weight="medium" style={{ color: look.ink }}>
            {greeting}
          </Text>
          <PressableScale
            onPress={onLater}
            accessibilityRole="button"
            accessibilityLabel={laterAlert ? t('onboarding.homeAlert') : laterLabel}
            style={styles.later} testID="onboarding-later">
            <Text variant="callout" weight="semibold" style={{ color: look.ink }}>
              {laterLabel}
            </Text>
            {laterAlert ? <AlertDot borderColor={look.sky[0]} style={styles.alert} testID="start-alert" /> : null}
          </PressableScale>
        </View>
        <KineticTitle size={27} color={look.ink} align="center" delay={250}>
          {t('onboarding.choiceTitle')}
        </KineticTitle>
      </View>

      <GestureDetector gesture={pan}>
        <View style={styles.stage} onLayout={({ nativeEvent }) => setStage(nativeEvent.layout.height)}>
          {ready ? (
            <>
              <View ref={slot} collapsable={false} pointerEvents="none" style={{ width: packWidth, height: packWidth * PACK_RATIO }} />
              {ways.map((key, index) => (
                <Turning key={key} index={index} count={count} position={position} time={time} width={packWidth} reach={reach} left={(width - packWidth) / 2} top={(stage - packWidth * PACK_RATIO) / 2}>
                  {(offset) => (
                    <Pressable
                      onPress={() => touch(index)}
                      accessibilityRole="button"
                      accessibilityLabel={
                        index === front
                          ? t('onboarding.packA11y', { title: t(`onboarding.ways.${key}.title`), hint: t(`onboarding.ways.${key}.hint`), page: index + 1, total: count })
                          : t('onboarding.showPackA11y', { title: t(`onboarding.ways.${key}.title`) })
                      }
                      testID={`onboarding-${key}`}>
                      <Pack way={key} width={packWidth} offset={offset} time={time} />
                    </Pressable>
                  )}
                </Turning>
              ))}
              {reduced ? null : <Orbit time={time} width={packWidth} center={{ x: width / 2, y: stage / 2 }} />}
            </>
          ) : null}
        </View>
      </GestureDetector>

      <View style={{ paddingHorizontal: spacing.xl, paddingBottom: Math.max(insets.bottom, spacing.sm) }}>
        <View style={styles.words} accessibilityLiveRegion="polite">
          <KineticTitle key={way} size={29} color={look.ink} align="center">
            {t(`onboarding.ways.${way}.title`)}
          </KineticTitle>
          <Text variant="callout" align="center" style={{ color: look.ink, marginTop: spacing.xs }}>
            {t(`onboarding.ways.${way}.hint`)}
          </Text>
        </View>
        <View style={styles.dots}>
          {ways.map((key, index) => (
            <Dot key={key} index={index} count={count} position={position} color={look.ink} />
          ))}
        </View>
        <PressableScale
          onPress={() => open(way)}
          accessibilityRole="button"
          accessibilityLabel={`${t('onboarding.open')} : ${t(`onboarding.ways.${way}.title`)}`}
          style={[styles.button, { backgroundColor: look.button.back, borderRadius: radius.pill }]}
          testID="onboarding-open">
          <Text variant="headline" style={{ color: look.button.ink }}>
            {t('onboarding.open')}
          </Text>
        </PressableScale>
        {onTutorial ? (
          <PressableScale onPress={onTutorial} accessibilityRole="button" style={styles.tutorial} testID="onboarding-tutorial">
            <Text variant="footnote" weight="semibold" style={{ color: look.ink }}>
              {t('onboarding.tutorial')}
            </Text>
          </PressableScale>
        ) : (
          <View style={{ height: spacing.md }} />
        )}
      </View>
    </View>
  );
}

/** Le ciel d'une pochette. Deux ciels voisins se fondent sans jamais laisser voir le fond. */
function Sky({ way, index, count, position }: { way: StartWay; index: number; count: number; position: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (1 - Math.abs(ringOffset(index, position.get(), count))) * 2)) }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <LinearGradient colors={PACKS[way].sky} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

/** L'éventail de lumière derrière la pochette : il tourne lentement, et s'emballe quand le manège tourne. */
function Halo({ position, time, size, top }: { position: SharedValue<number>; time: SharedValue<number>; size: number; top: number }) {
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${time.get() * 3.5 + position.get() * 50}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: '50%', marginLeft: -size / 2, top: top - size / 2 }, style]} pointerEvents="none">
      <Rays size={size} color={brand.colors.creme} strength={0.5} />
    </Animated.View>
  );
}

function Turning({ index, count, position, time, width, reach, left, top, children }: {
  index: number;
  count: number;
  position: SharedValue<number>;
  time: SharedValue<number>;
  width: number;
  reach: number;
  left: number;
  top: number;
  children: (offset: SharedValue<number>) => React.ReactNode;
}) {
  const offset = useDerivedValue(() => ringOffset(index, position.get(), count));
  const style = useAnimatedStyle(() => {
    const pose = poseAt(offset.get(), reach);
    const near = Math.max(0, 1 - Math.abs(offset.get()) * 2);
    // Devant, elle respire : elle flotte et s'incline à peine.
    const seconds = time.get();
    return {
      zIndex: Math.round(20 - Math.abs(offset.get()) * 10),
      opacity: pose.opacity,
      transform: [
        { perspective: 900 },
        { translateX: pose.x },
        { translateY: Math.sin(seconds * 1.3) * 5 * near + Math.abs(offset.get()) * 10 },
        { rotateY: `${pose.turn + Math.sin(seconds * 0.9) * 5 * near}deg` },
        { rotateZ: `${offset.get() * 3}deg` },
        { scale: pose.scale },
      ],
    };
  });
  const shadow = useAnimatedStyle(() => ({ opacity: 0.5 - Math.sin(time.get() * 1.3) * 0.08 }));
  return (
    <Animated.View style={[{ position: 'absolute', left, top, width }, style]}>
      <Animated.View style={[{ position: 'absolute', left: 0, bottom: -width * 0.1 }, shadow]} pointerEvents="none">
        <Svg width={width} height={width * 0.2} viewBox="0 0 100 20" accessible={false}>
          <Defs>
            <RadialGradient id="ground" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={brand.colors.nuit} stopOpacity={1} />
              <Stop offset="1" stopColor={brand.colors.nuit} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={50} cy={10} rx={50} ry={10} fill="url(#ground)" />
        </Svg>
      </Animated.View>
      {children(offset)}
    </Animated.View>
  );
}

/** L'avion en papier tourne autour de la pochette : il passe derrière, puis devant. */
function Orbit({ time, width, center }: { time: SharedValue<number>; width: number; center: { x: number; y: number } }) {
  const style = useAnimatedStyle(() => {
    const angle = time.get() * 0.85 - 1.2;
    const depth = Math.sin(angle);
    return {
      zIndex: depth > 0 ? 30 : 5,
      transform: [
        { translateX: center.x - 16 + Math.cos(angle) * width * 0.66 },
        { translateY: center.y - 16 - width * 0.1 + depth * width * 0.2 - Math.cos(angle) * width * 0.16 },
        // Vers la gauche quand il passe devant, vers la droite derrière.
        { scaleX: -Math.sin(angle) < 0 ? -1 : 1 },
        { rotate: `${-10 + Math.cos(angle) * 12}deg` },
        { scale: 1 + depth * 0.22 },
      ],
    };
  });
  return (
    <Animated.View style={[styles.plane, style]} pointerEvents="none" testID="onboarding-plane">
      <FlyingPlane size={32} />
    </Animated.View>
  );
}

/** Un point ; celui de la pochette de devant s'allonge en trait. */
function Dot({ index, count, position, color }: { index: number; count: number; position: SharedValue<number>; color: string }) {
  const near = useDerivedValue(() => Math.max(0, 1 - Math.abs(ringOffset(index, position.get(), count))));
  const dot = useAnimatedStyle(() => ({ opacity: 0.4 * (1 - near.get()) }));
  const dash = useAnimatedStyle(() => ({ opacity: near.get() }));
  return (
    <View style={styles.dot}>
      <Animated.View style={[styles.point, { backgroundColor: color }, dot]} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.point, { width: 22, backgroundColor: color }, dash]} />
    </View>
  );
}

const styles = StyleSheet.create({
  // `clip` sur le site : `hidden` laisserait le navigateur faire glisser l'écran de côté vers une pochette voisine.
  screen: { flex: 1, overflow: Platform.select({ web: 'clip' as 'hidden', default: 'hidden' }), backgroundColor: brand.colors.nuit },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  alert: { position: 'absolute', right: -6, top: 6 },
  later: { minHeight: 44, minWidth: 44, justifyContent: 'center' },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  plane: { position: 'absolute', left: 0, top: 0 },
  words: { minHeight: 66, justifyContent: 'flex-start' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  dot: { width: 22, height: 7, alignItems: 'center' },
  point: { width: 7, height: 7, borderRadius: 4 },
  button: { minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  tutorial: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
