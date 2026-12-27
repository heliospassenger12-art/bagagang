import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { Wordmark } from '@/ui';
import { brand } from '@/ui/brand';

import { PACKS, type PackLook } from './packLook';
import type { StartWay } from './startPaths';

/** Hauteur d'une pochette pour une largeur de 1. */
export const PACK_RATIO = 1.52;
/** Épaisseur du cadre (le filet clair compris) et arrondi du coin, en part de la largeur. */
const FRAME = 0.05;
const LINE = 0.013;
const ROUND = 0.13;
/** Largeur du décor imprimé dans le cadre (image 2:3, agrandie de 1,12), en part de la largeur : `docs/pochettes/eclats.py`. */
export const SCENE_WIDTH = ((PACK_RATIO - 2 * FRAME) * 1.12) / 1.5;

const GLOSS = brand.packs.gloss;
/** Blanc transparent du même blanc : pas de voile gris au milieu du dégradé. */
const clear = (alpha: string) => `${GLOSS}${alpha}`;

/**
 * Une pochette à choisir : un tableau aux coins ronds, dans un cadre de la couleur de son thème, un reflet qui glisse, les
 * voyageurs détachés devant. `offset` : son écart au centre du manège (0 = devant) ; `time` : secondes qui passent.
 */
export function Pack({ way, width, offset, time }: { way: StartWay; width: number; offset: SharedValue<number>; time: SharedValue<number> }) {
  const look = PACKS[way];
  return (
    <View style={{ width, height: width * PACK_RATIO }} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <PackBody look={look} width={width} offset={offset} time={time} />
      <PackPeople look={look} width={width} offset={offset} time={time} />
    </View>
  );
}

/** Le tableau et son cadre : tout sauf les voyageurs. */
export function PackBody({ look, width, offset, time }: { look: PackLook; width: number; offset: SharedValue<number>; time: SharedValue<number> }) {
  const height = width * PACK_RATIO;
  // Le décor glisse à l'opposé du mouvement : on dirait qu'il est au fond.
  const scene = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() * width * 0.05 }, { scale: 1.12 }] }));
  const shine = useAnimatedStyle(() => {
    // Un reflet passe de temps en temps, et suit la main quand on tourne le manège.
    const sweep = (time.get() % 5.2) / 1.5;
    return { transform: [{ translateX: (-1.3 + 2.8 * (sweep < 1 ? sweep : 0) - offset.get() * 1.6) * width }, { rotate: '18deg' }] };
  });
  return (
    <View style={[styles.line, { width, height, padding: width * LINE, borderRadius: width * ROUND }]}>
      <LinearGradient colors={look.frame} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, padding: width * (FRAME - LINE), borderRadius: width * (ROUND - LINE) }}>
        <View style={[styles.scene, { borderRadius: width * (ROUND - FRAME), backgroundColor: look.frame[1] }]}>
          <Animated.View style={[StyleSheet.absoluteFill, scene]}>
            <Image source={look.scene} style={styles.fill} resizeMode="cover" fadeDuration={0} />
          </Animated.View>
          <Animated.View style={[styles.shine, { width: width * 0.45, height: height * 1.5, top: -height * 0.25 }, shine]}>
            <LinearGradient colors={[clear('00'), clear('4D'), clear('1A'), clear('66'), clear('00')]} locations={[0, 0.35, 0.5, 0.62, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.fill} />
          </Animated.View>
          <View style={[styles.logo, { top: width * 0.06 }]}>
            <View style={[styles.plate, { paddingHorizontal: width * 0.055, paddingVertical: width * 0.012, borderRadius: width * 0.08 }]}>
              <Wordmark size={Math.round(width * 0.115)} />
            </View>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

/** Les voyageurs, un peu devant la pochette. */
export function PackPeople({ look, width, offset, time }: { look: PackLook; width: number; offset: SharedValue<number>; time: SharedValue<number> }) {
  const { width: part, ratio, drop } = look.peopleSize;
  const w = width * part;
  const h = w * ratio;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: -offset.get() * width * 0.16 }, { translateY: Math.sin(time.get() * 1.5) * width * 0.008 }, { rotate: `${Math.sin(time.get() * 1.1) * 0.5}deg` }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: (width - w) / 2, bottom: -width * PACK_RATIO * drop, width: w, height: h }, style]}>
      <Image source={look.people} style={styles.fill} resizeMode="contain" fadeDuration={0} />
    </Animated.View>
  );
}

/** Charge les images des pochettes pendant que l'on écrit son prénom : elles sont là dès le premier tour de manège. */
export function PackPreload() {
  return (
    <View style={styles.preload} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Object.values(PACKS).flatMap((look) => [look.scene, look.people, look.shards]).map((source, index) => (
        <Image key={index} source={source} style={styles.speck} fadeDuration={0} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  preload: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, opacity: 0, overflow: 'hidden' },
  speck: { position: 'absolute', width: 1, height: 1 },
  fill: { width: '100%', height: '100%' },
  line: { backgroundColor: brand.colors.sable },
  // `isolation` : Safari garde les coins ronds même quand le décor bouge dedans.
  scene: { flex: 1, overflow: 'hidden', isolation: 'isolate' },
  shine: { position: 'absolute', left: 0 },
  logo: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  plate: { backgroundColor: brand.colors.sable },
});
