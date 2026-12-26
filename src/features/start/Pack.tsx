import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Wordmark } from '@/ui';
import { brand } from '@/ui/brand';

import { PACKS, type PackLook } from './packLook';
import type { StartWay } from './startPaths';

/** Hauteur d'une pochette pour une largeur de 1. */
export const PACK_RATIO = 1.52;
/** Hauteur de chaque bord soudé, en part de la largeur. */
export const CRIMP = 0.075;

const GLOSS = brand.packs.gloss;
/** Blanc transparent du même blanc : pas de voile gris au milieu du dégradé. */
const clear = (alpha: string) => `${GLOSS}${alpha}`;

/**
 * Une pochette à ouvrir, comme un paquet de cartes à collectionner : bords soudés et dentelés, décor imprimé, reflet qui
 * glisse, voyageurs détachés devant. `offset` : son écart au centre du manège (0 = devant) ; `time` : secondes qui passent.
 */
export function Pack({ way, width, offset, time }: { way: StartWay; width: number; offset: SharedValue<number>; time: SharedValue<number> }) {
  const look = PACKS[way];
  return (
    <View style={{ width, height: width * PACK_RATIO }} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <PackBody look={look} width={width} offset={offset} time={time} />
      <Crimp look={look} width={width} side="top" />
      <PackPeople look={look} width={width} offset={offset} time={time} />
    </View>
  );
}

/** Le corps : tout sauf le bord du haut (celui que l'avion découpe) et les voyageurs. */
export function PackBody({ look, width, offset, time }: { look: PackLook; width: number; offset: SharedValue<number>; time: SharedValue<number> }) {
  const crimp = width * CRIMP;
  const height = width * PACK_RATIO - crimp * 2;
  // Le décor glisse à l'opposé du mouvement : on dirait qu'il est au fond.
  const scene = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() * width * 0.1 }, { scale: 1.12 }] }));
  const shine = useAnimatedStyle(() => {
    // Un reflet passe de temps en temps, et suit la main quand on tourne le manège.
    const sweep = (time.get() % 5.2) / 1.5;
    return { transform: [{ translateX: (-1.3 + 2.8 * (sweep < 1 ? sweep : 0) - offset.get() * 1.6) * width }, { rotate: '18deg' }] };
  });
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: crimp, bottom: 0 }}>
      <View style={{ height, overflow: 'hidden', backgroundColor: look.foil[1] }}>
        <Animated.View style={[StyleSheet.absoluteFill, scene]}>
          <Image source={look.scene} style={styles.fill} resizeMode="cover" fadeDuration={0} />
        </Animated.View>
        {/* La pochette est gonflée : clair sur l'arête gauche, sombre sur les bords. */}
        <LinearGradient
          colors={[`${brand.colors.nuit}66`, clear('59'), clear('00'), clear('00'), `${brand.colors.nuit}4D`]}
          locations={[0, 0.045, 0.12, 0.86, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient colors={[`${brand.colors.nuit}40`, `${brand.colors.nuit}00`]} style={[styles.edge, { height: width * 0.09 }]} />
        <Animated.View style={[styles.shine, { width: width * 0.5, height: height * 1.5, top: -height * 0.25 }, shine]}>
          <LinearGradient colors={[clear('00'), clear('73'), clear('26'), clear('8C'), clear('00')]} locations={[0, 0.35, 0.5, 0.62, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.fill} />
        </Animated.View>
        <View style={[styles.logo, { top: width * 0.055 }]}>
          <View style={[styles.plate, { paddingHorizontal: width * 0.055, paddingVertical: width * 0.012, borderRadius: width * 0.08 }]}>
            <Wordmark size={Math.round(width * 0.115)} />
          </View>
        </View>
      </View>
      <Crimp look={look} width={width} side="bottom" />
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

/** Un bord soudé : dents de scie au dehors, stries verticales. */
export function Crimp({ look, width, side }: { look: PackLook; width: number; side: 'top' | 'bottom' }) {
  const height = width * CRIMP;
  const tooth = width / 26;
  const teeth = height * 0.3;
  const top = side === 'top';
  const outer = top ? teeth : height - teeth;
  const tip = top ? 0 : height;
  const inner = top ? height + 0.5 : 0;
  let edge = `M0 ${inner}L0 ${outer}`;
  for (let i = 0; i < 26; i++) edge += `L${((i + 0.5) * tooth).toFixed(2)} ${tip}L${((i + 1) * tooth).toFixed(2)} ${outer}`;
  edge += `L${width} ${inner}Z`;
  let ribs = '';
  for (let i = 1; i < 52; i++) ribs += `M${((i * tooth) / 2).toFixed(2)} ${top ? teeth : 0}V${top ? height : height - teeth}`;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, height: height + 0.5, ...(top ? { top: 0 } : { bottom: 0 }) }}>
      <Svg width={width} height={height + 0.5}>
        <Path d={edge} fill={look.foil[1]} />
        <Path d={ribs} stroke={look.foil[0]} strokeWidth={width / 180} opacity={0.75} />
        <Path d={`M0 ${top ? height - 1 : 1}H${width}`} stroke={look.foil[2]} strokeWidth={2} opacity={0.7} />
      </Svg>
    </View>
  );
}

/** Charge les images des pochettes pendant que l'on écrit son prénom : elles sont là dès le premier tour de manège. */
export function PackPreload() {
  return (
    <View style={styles.preload} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Object.values(PACKS).flatMap((look) => [look.scene, look.people]).map((source, index) => (
        <Image key={index} source={source} style={styles.speck} fadeDuration={0} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  preload: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, opacity: 0, overflow: 'hidden' },
  speck: { position: 'absolute', width: 1, height: 1 },
  fill: { width: '100%', height: '100%' },
  edge: { position: 'absolute', left: 0, right: 0, bottom: 0, transform: [{ rotate: '180deg' }] },
  shine: { position: 'absolute', left: 0 },
  logo: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  plate: { backgroundColor: brand.colors.sable },
});
