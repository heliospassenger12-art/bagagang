import { useIsFocused } from 'expo-router';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { backdropShapes, drawAvatar, groundShadow, pageView, placeBackdrop, uncovered, type AvatarLook, type AvatarPage, type AvatarView } from '@/domain/avatar';
import { t } from '@/i18n';
import { AvatarPicture, motion } from '@/ui';

import { between, frameFor, settle, type StageSpace } from './camera';

const MOVE_MS = 460;
/** Dans un navigateur : le dessin est posé une fois sur sa propre couche, puis seulement étiré. Sans cela, il serait redessiné à chaque image. */
const LAYER = (Platform.OS === 'web' ? { willChange: 'transform' } : null) as ViewStyle | null;

export interface AvatarStageProps {
  look: AvatarLook;
  /** La page de réglage ouverte : la caméra s'en approche. `null` : l'avatar en pied. */
  page: AvatarPage | null;
  /** La couleur de la personne (décor « Ma couleur »). */
  mine: string;
  space: StageSpace;
  /** Change à chaque choix, pour que l'avatar réagisse : un frémissement, ou un petit saut quand tout change. */
  beat: { count: number; hop: boolean };
}

/** L'avatar en grand dans son décor. Il respire, il cligne des yeux ; immobile avec « Réduire les animations ». */
export function AvatarStage({ look, page, mine, space, beat }: AvatarStageProps) {
  const { width, height } = space;
  const reduced = useReducedMotion();
  const close = page !== null && pageView(look, page) !== null;
  const depth = useSharedValue(close ? 1 : 0);
  useEffect(() => {
    depth.set(withTiming(close ? 1 : 0, { duration: reduced ? 0 : MOVE_MS, easing: motion.easeOut }));
  }, [close, depth, reduced]);
  const far = useAnimatedStyle(() => ({ transform: [{ scale: 1 + depth.get() * 0.16 }] }));
  const { backdrop } = look;
  const scene = useMemo(() => {
    const view: AvatarView = [0, 0, width, height];
    return { shapes: placeBackdrop(backdropShapes({ backdrop }, mine), view), view };
  }, [backdrop, height, mine, width]);
  return (
    <View style={[styles.stage, { width, height }]} accessible accessibilityRole="image" accessibilityLabel={t('avatar.stage')} testID="avatar-stage">
      <Animated.View style={[StyleSheet.absoluteFill, far]}>
        <AvatarPicture drawing={scene} width={width} height={height} live />
      </Animated.View>
      <Figure look={look} page={page} space={space} beat={beat} />
    </View>
  );
}

const Figure = memo(function Figure({ look, page, space, beat }: Omit<AvatarStageProps, 'mine'>) {
  const { width, height } = space;
  const shown = useMemo(() => (page ? uncovered(look, page) : look), [look, page]);
  const target = useMemo(() => frameFor((page ? pageView(shown, page) : null) ?? drawAvatar(shown).view, space), [page, shown, space]);
  const view = useCamera(target);
  const focused = useIsFocused();
  const awake = !useReducedMotion() && focused;
  const blink = useBlink(awake);
  const { shapes } = useMemo(() => drawAvatar(shown, blink), [blink, shown]);
  const shadow = useMemo(() => [groundShadow(shown)], [shown]);
  const body = useBody(awake, beat);
  return (
    <>
      <View style={StyleSheet.absoluteFill}>
        <AvatarPicture drawing={{ shapes: shadow, view }} width={width} height={height} live />
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, styles.body, LAYER, body]}>
        <AvatarPicture drawing={{ shapes, view }} width={width} height={height} live />
      </Animated.View>
    </>
  );
});

/** Le cadre montré, qui glisse vers celui qu'on demande. */
function useCamera(target: AvatarView): AvatarView {
  const reduced = useReducedMotion();
  const [view, setView] = useState(target);
  const now = useRef(target);
  useEffect(() => {
    const from = now.current;
    if (from.every((value, index) => value === target[index])) return undefined;
    let frame = 0;
    let start: number | null = null;
    const step = (time: number) => {
      start ??= time;
      const part = reduced ? 1 : Math.min(1, (time - start) / MOVE_MS);
      now.current = part < 1 ? between(from, target, settle(part)) : target;
      setView(now.current);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [reduced, target]);
  return view;
}

/** Un clignement de temps en temps, jamais à intervalle fixe. */
function useBlink(on: boolean): boolean {
  const [shut, setShut] = useState(false);
  useEffect(() => {
    if (!on) return undefined;
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      timer = setTimeout(
        () => {
          setShut(true);
          timer = setTimeout(() => {
            setShut(false);
            wait();
          }, 130);
        },
        2400 + Math.random() * 2800,
      );
    };
    wait();
    return () => clearTimeout(timer);
  }, [on]);
  return on && shut;
}

/** La respiration, et la réaction à un choix. Tout part des pieds. */
function useBody(on: boolean, beat: AvatarStageProps['beat']) {
  const time = useSharedValue(0);
  const pop = useSharedValue(0);
  const hop = useSharedValue(0);
  useEffect(() => {
    if (!on) return undefined;
    const start = time.get();
    time.set(withTiming(start + 3600, { duration: 3_600_000, easing: Easing.linear }));
    return () => cancelAnimation(time);
  }, [on, time]);
  useEffect(() => {
    if (!on || beat.count === 0) return;
    if (beat.hop) {
      hop.set(withSequence(withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 170, easing: Easing.in(Easing.quad) })));
      pop.set(withSequence(withTiming(0.5, { duration: 170 }), withTiming(-1, { duration: 210 }), withSpring(0, { damping: 9, stiffness: 240, mass: 0.6 })));
    } else {
      pop.set(withSequence(withTiming(1, { duration: 80, easing: Easing.out(Easing.quad) }), withSpring(0, { damping: 9, stiffness: 260, mass: 0.6 })));
    }
  }, [beat, hop, on, pop]);
  return useAnimatedStyle(() => {
    const breath = 0.0035 * (1 - Math.cos(time.get() * 1.9));
    return { transform: [{ translateY: -24 * hop.get() }, { scaleX: 1 - 0.018 * pop.get() }, { scaleY: 1 + breath + 0.024 * pop.get() }] };
  });
}

const styles = StyleSheet.create({
  stage: { overflow: 'hidden' },
  body: { transformOrigin: 'bottom' },
});
