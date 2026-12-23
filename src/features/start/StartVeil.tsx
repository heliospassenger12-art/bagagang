import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { brand } from '@/ui/brand';
import { motion } from '@/ui/motion';

import { FlyingPlane } from './FlyingPlane';
import { Scene, SCENE, SCENE_MS } from './Scenes';
import { closeStartVeil, useStartVeil, type VeilRequest } from './veilStore';

const GROW_MS = 380;
/** Le temps que l'écran suivant soit en place dessous. */
const LIFT_AT = 560;
const LIFT_MS = 240;
const DISC = 200;

/**
 * Passage du premier choix à l'écran suivant, en un seul geste (0,8 s) : un disque Lagon s'ouvre depuis la carte
 * touchée, sa scène vient au centre, l'avion l'emporte vers le haut, et le voile se lève sur l'écran déjà prêt.
 */
export function StartVeil() {
  const request = useStartVeil((state) => state.request);
  return request ? <Veil request={request} /> : null;
}

function Veil({ request }: { request: VeilRequest }) {
  const { width, height } = useWindowDimensions();
  const grow = useSharedValue(0);
  const fly = useSharedValue(0);
  const lift = useSharedValue(0);
  const clock = useSharedValue(SCENE_MS + 400);
  const { from, onCovered } = request;
  const center = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
  const cover = (Math.hypot(width, height) * 2) / DISC;

  useEffect(() => {
    grow.set(withTiming(1, { duration: GROW_MS, easing: motion.easeSheet }));
    fly.set(withDelay(120, withTiming(1, { duration: 620, easing: Easing.bezier(0.45, 0, 0.6, 1) })));
    lift.set(withDelay(LIFT_AT, withTiming(1, { duration: LIFT_MS, easing: motion.easeOut })));
    const covered = setTimeout(onCovered, GROW_MS);
    const done = setTimeout(closeStartVeil, LIFT_AT + LIFT_MS + 40);
    return () => {
      clearTimeout(covered);
      clearTimeout(done);
    };
    // Une demande = un passage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const veil = useAnimatedStyle(() => ({ opacity: 1 - lift.get() }));
  const disc = useAnimatedStyle(() => ({ transform: [{ scale: 0.5 + (cover - 0.5) * grow.get() }] }));
  const scene = useAnimatedStyle(() => {
    const g = grow.get();
    const f = fly.get();
    return {
      opacity: 1 - Math.max(0, (f - 0.6) / 0.4),
      transform: [
        { translateX: (width / 2 - center.x) * g + width * 0.1 * f * f },
        { translateY: (height * 0.42 - center.y) * g - height * 0.16 * f * f },
        { rotate: `${-5 * f}deg` },
        { scale: 1 + 0.75 * g - 0.35 * f * f },
      ],
    };
  });
  const plane = useAnimatedStyle(() => {
    const f = fly.get();
    return {
      opacity: f > 0.02 ? 1 : 0,
      transform: [
        { translateX: -40 + (width + 80) * f },
        { translateY: height * 0.62 - height * 0.62 * f * f - 30 * f },
        { rotate: `${-14 - 34 * f}deg` },
        { scale: 1.9 },
      ],
    };
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.veil, veil]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID="start-veil">
      <Animated.View style={[styles.disc, { left: center.x - DISC / 2, top: center.y - DISC / 2 }, disc]} />
      <Animated.View style={[styles.scene, { left: center.x - SCENE.width / 2, top: center.y - SCENE.height / 2 }, scene]}>
        <Scene way={request.way} clock={clock} />
      </Animated.View>
      <Animated.View style={[styles.plane, plane]}>
        <View>
          <FlyingPlane size={34} />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  veil: { overflow: 'hidden' },
  disc: { position: 'absolute', width: DISC, height: DISC, borderRadius: DISC / 2, backgroundColor: brand.colors.lagon },
  scene: { position: 'absolute', borderRadius: 20, overflow: 'hidden' },
  plane: { position: 'absolute', left: 0, top: 0 },
});
