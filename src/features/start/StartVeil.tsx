import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { haptics } from '@/services/haptics';
import { Icon } from '@/ui';
import { brand } from '@/ui/brand';

import { Crimp, PackBody, PackPeople, PACK_RATIO } from './Pack';
import { PACKS, type PackLook } from './packLook';
import { Rays } from './Rays';
import { SHARD_SHEET, SHARDS } from './shards';
import { closeStartVeil, useStartVeil, type VeilRequest } from './veilStore';

/**
 * On touche une pochette (1,9 s) : elle vient au centre, gonfle et tremble comme si l'image ne tenait plus dedans, se
 * retient un instant… et explose. Le décor déborde et remplit l'écran ; ses éclats, les voyageurs et les autocollants
 * nous arrivent dessus et nous dépassent ; puis on traverse le décor, l'écran suivant est derrière, déjà prêt.
 * Posé à la racine, il survit au changement d'écran. Une seule horloge.
 */
const SWELL_MS = 560;
/** Le souffle retenu : la pochette se resserre juste avant d'éclater. */
const HOLD_MS = 110;
const BURST_AT = SWELL_MS + HOLD_MS;
/** Le son gonfle avant d'éclater : il part un peu plus tôt. */
const SOUND_LEAD = 340;
const FLOOD_MS = 300;
const FLY_MS = 860;
const COVERED_AT = BURST_AT + 640;
const LIFT_AT = COVERED_AT + 170;
const LIFT_MS = 400;
const END = LIFT_AT + LIFT_MS;
const SWELL = 1.28;
/** On n'attend pas les images plus longtemps que ça (elles sont déjà chargées : `PackPreload`). */
const PATIENCE = 250;
const RING = 200;
const STICKER = 76;

/** Avancée d'une partie de l'animation : 0 avant, 1 après. */
function part(clock: number, at: number, duration: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (clock - at) / duration));
}
function out(t: number): number {
  'worklet';
  return 1 - Math.pow(1 - t, 3);
}
/** Grossissement d'une chose qui vient vers nous : lent au loin, énorme quand elle nous dépasse. */
function near(t: number, reach: number): number {
  'worklet';
  return 1 / (1 - reach * t);
}

export function StartVeil() {
  const request = useStartVeil((state) => state.request);
  return request ? <Veil request={request} /> : null;
}

function Veil({ request }: { request: VeilRequest }) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const clock = useSharedValue(0);
  const time = useDerivedValue(() => clock.get() / 1000);
  const still = useSharedValue(0);
  const look = PACKS[request.way];
  const { from, onCovered } = request;
  const { width } = from;
  const height = width * PACK_RATIO;
  const heart = { x: screenWidth / 2, y: screenHeight * 0.5 };
  const shift = { x: heart.x - (from.x + width / 2), y: heart.y - (from.y + height / 2) };
  // Le décor à la taille de l'écran (image 2:3), et la taille qu'il avait dans la pochette.
  const wide = Math.max(screenWidth, screenHeight / 1.5) * 1.06;
  const small = (width * 1.12 * SWELL) / wide;

  // On ne montre rien avant que le décor soit prêt à être dessiné : sinon la pochette clignote.
  const [loaded, setLoaded] = useState(0);
  const [late, setLate] = useState(false);
  const ready = late || loaded > 1;
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), PATIENCE);
    return () => clearTimeout(timer);
  }, []);
  const one = () => setLoaded((count) => count + 1);

  useEffect(() => {
    if (!ready) return;
    clock.set(withTiming(END, { duration: END, easing: Easing.linear }));
    const timers = [
      setTimeout(() => haptics.burst(), BURST_AT - SOUND_LEAD),
      setTimeout(onCovered, COVERED_AT),
      setTimeout(closeStartVeil, END + 40),
    ];
    return () => timers.forEach(clearTimeout);
    // Une demande = un passage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  // À la fin on traverse le décor : il grossit encore en s'effaçant.
  const veil = useAnimatedStyle(() => {
    const go = part(clock.get(), LIFT_AT, LIFT_MS);
    return { opacity: clock.get() > 0 ? 1 - go * go : 0, transform: [{ scale: 1 + 0.5 * go * go }] };
  });
  const sky = useAnimatedStyle(() => ({ opacity: part(clock.get(), 0, 180) }));
  const glow = useAnimatedStyle(() => {
    const go = part(clock.get(), 160, BURST_AT - 160);
    return { opacity: go * go, transform: [{ rotate: `${go * 30}deg` }, { scale: 0.35 + 0.65 * go * go }] };
  });
  const pack = useAnimatedStyle(() => {
    const now = clock.get();
    const come = out(part(now, 0, 420));
    const swell = part(now, 120, SWELL_MS - 120);
    const hold = out(part(now, SWELL_MS, HOLD_MS));
    // Elle respire de plus en plus fort : l'image pousse de l'intérieur.
    const push = Math.sin(now / 38) * 0.05 * swell;
    const big = 1 + (SWELL - 1) * swell * swell - 0.1 * hold;
    return {
      opacity: now < BURST_AT ? 1 : 0,
      transform: [
        { translateX: shift.x * come + Math.sin(now / 8) * 7 * swell * swell },
        { translateY: shift.y * come + Math.cos(now / 10) * 5 * swell * swell },
        { rotate: `${Math.sin(now / 14) * 3 * swell * swell}deg` },
        { scaleX: big * (1 + push) },
        { scaleY: big * (1 - push) },
      ],
    };
  });
  const people = useAnimatedStyle(() => {
    const swell = part(clock.get(), 160, SWELL_MS - 160);
    return { transform: [{ scale: 1 + 0.12 * swell * swell }] };
  });
  // L'image déborde : elle part de son cadre et noie l'écran d'un coup.
  const flood = useAnimatedStyle(() => {
    const now = clock.get();
    const go = part(now, BURST_AT, FLOOD_MS);
    const drift = part(now, BURST_AT, END - BURST_AT);
    return { opacity: now >= BURST_AT ? 1 : 0, transform: [{ scale: small + (1 - small) * out(go) + 0.16 * drift }] };
  });
  const flash = useAnimatedStyle(() => {
    const now = clock.get();
    return { opacity: 0.75 * part(now, BURST_AT - 40, 50) * (1 - part(now, BURST_AT + 20, 190)) };
  });
  const leap = useAnimatedStyle(() => {
    const go = part(clock.get(), BURST_AT, FLY_MS);
    // Ils bondissent, restent un instant en l'air devant nous, puis nous passent dessus.
    const s = SWELL * (0.95 + 0.3 * out(Math.min(1, go * 3))) * near(go * go, 0.72);
    return {
      opacity: go > 0 ? 1 - part(go, 0.8, 0.2) : 0,
      transform: [
        { translateX: shift.x },
        { translateY: shift.y - Math.sin(go * Math.PI) * height * 0.16 + go * go * height * 0.35 },
        { rotate: `${-5 * go}deg` },
        { scale: s },
      ],
    };
  });

  const box = { position: 'absolute', left: from.x, top: from.y, width, height } as const;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.veil, veil]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID="start-veil">
      <Animated.View style={[StyleSheet.absoluteFill, sky]}>
        <LinearGradient colors={look.sky} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: heart.x - screenHeight * 0.7, top: heart.y - screenHeight * 0.7 }, glow]}>
        <Rays size={screenHeight * 1.4} color={brand.colors.creme} strength={1} />
      </Animated.View>

      <Animated.View style={[{ position: 'absolute', left: heart.x - wide / 2, top: heart.y - wide * 0.75, width: wide, height: wide * 1.5 }, flood]}>
        <Image source={look.scene} onLoad={one} style={styles.fill} resizeMode="cover" fadeDuration={0} />
      </Animated.View>
      {[0, 1].map((index) => (
        <Ring key={index} clock={clock} at={BURST_AT + index * 90} center={heart} cover={(Math.hypot(screenWidth, screenHeight) * 1.25) / RING} />
      ))}

      <Animated.View style={[box, pack]}>
        <PackBody look={look} width={width} offset={still} time={time} />
        <Crimp look={look} width={width} side="top" />
        <Animated.View style={[StyleSheet.absoluteFill, people]}>
          <PackPeople look={look} width={width} offset={still} time={time} />
        </Animated.View>
      </Animated.View>

      <Image source={look.shards} onLoad={one} style={styles.speck} fadeDuration={0} />
      {SHARDS.map((_, index) => (
        <Shard key={index} clock={clock} index={index} look={look} width={width} center={heart} />
      ))}
      <Animated.View style={[box, leap]}>
        <PackPeople look={look} width={width} offset={still} time={time} />
      </Animated.View>
      {look.inside.map((item, index) => (
        <Thing key={item.icon} clock={clock} index={index} count={look.inside.length} center={heart} reach={Math.min(screenWidth, 520)}>
          <View style={[styles.sticker, { backgroundColor: item.back }]}>
            <Icon name={item.icon} size={40} color={item.ink} />
          </View>
        </Thing>
      ))}
      <Animated.View style={[StyleSheet.absoluteFill, styles.flash, flash]} />
    </Animated.View>
  );
}

/** Un éclat du décor : il part de sa place, tournoie et grossit jusqu'à sortir de l'écran. */
function Shard({ clock, index, look, width, center }: { clock: SharedValue<number>; index: number; look: PackLook; width: number; center: { x: number; y: number } }) {
  const { columns, rows, cell } = SHARD_SHEET;
  const [x, y] = SHARDS[index]!;
  const size = cell * width;
  const late = (index % 4) * 22;
  const reach = 0.74 + (index % 3) * 0.06;
  const side = x < 0 ? -1 : 1;
  const style = useAnimatedStyle(() => {
    const go = part(clock.get(), BURST_AT + late * 0.4, FLY_MS - 160 + late * 2);
    const s = near(go * go, reach) * (1 + 0.35 * out(go));
    // Du souffle tout de suite, puis la perspective l'écarte encore.
    const blow = (SWELL + 0.55 * out(go)) * near(go * go, reach);
    return {
      opacity: go > 0 ? 1 - part(go, 0.86, 0.14) : 0,
      transform: [
        { translateX: center.x - size / 2 + x * width * blow },
        { translateY: center.y - size / 2 + y * width * blow + go * go * 60 },
        { perspective: 700 },
        { rotateX: `${(index % 2 ? 1 : -1) * 150 * go}deg` },
        { rotateZ: `${side * (40 + (index % 5) * 22) * go}deg` },
        { scale: s },
      ],
    };
  });
  return (
    <Animated.View style={[styles.free, { width: size, height: size, overflow: 'hidden' }, style]}>
      <Image
        source={look.shards}
        style={{ position: 'absolute', left: -(index % columns) * size, top: -Math.floor(index / columns) * size, width: columns * size, height: rows * size }}
        resizeMode="stretch"
        fadeDuration={0}
      />
    </Animated.View>
  );
}

/** Un autocollant projeté vers nous, tout autour. */
function Thing({ clock, index, count, center, reach, children }: { clock: SharedValue<number>; index: number; count: number; center: { x: number; y: number }; reach: number; children: React.ReactNode }) {
  const angle = (index / count) * Math.PI * 2 - 1.25;
  const style = useAnimatedStyle(() => {
    const go = part(clock.get(), BURST_AT + 30 + index * 34, FLY_MS - 60);
    const close = near(go * go, 0.74);
    const far = reach * 0.4 * out(go) * close;
    return {
      opacity: go > 0 ? 1 - part(go, 0.88, 0.12) : 0,
      transform: [
        { translateX: center.x - STICKER / 2 + Math.cos(angle) * far },
        { translateY: center.y - STICKER / 2 + Math.sin(angle) * far * 1.5 },
        { rotate: `${(index % 2 ? 1 : -1) * (60 - 90 * go)}deg` },
        { scale: (0.2 + 0.9 * out(go)) * close },
      ],
    };
  });
  return <Animated.View style={[styles.free, style]}>{children}</Animated.View>;
}

/** L'onde de choc. */
function Ring({ clock, at, center, cover }: { clock: SharedValue<number>; at: number; center: { x: number; y: number }; cover: number }) {
  const style = useAnimatedStyle(() => {
    const go = part(clock.get(), at, 520);
    return { opacity: go > 0 ? 0.75 * (1 - go) : 0, transform: [{ scale: 0.2 + out(go) * cover }] };
  });
  return <Animated.View style={[styles.ring, { left: center.x - RING / 2, top: center.y - RING / 2 }, style]} />;
}

const styles = StyleSheet.create({
  veil: { overflow: 'hidden' },
  fill: { width: '100%', height: '100%' },
  speck: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  flash: { backgroundColor: brand.colors.creme },
  free: { position: 'absolute', left: 0, top: 0 },
  sticker: { width: STICKER, height: STICKER, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: brand.colors.sable },
  ring: { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, borderWidth: 14, borderColor: brand.colors.sable },
});
