import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import { haptics } from '@/services/haptics';
import { Icon } from '@/ui';
import { brand } from '@/ui/brand';

import { FlyingPlane } from './FlyingPlane';
import { Crimp, CRIMP, PackBody, PackPeople, PACK_RATIO } from './Pack';
import { PACKS } from './packLook';
import { Rays } from './Rays';
import { closeStartVeil, useStartVeil, type VeilRequest } from './veilStore';

/**
 * On ouvre la pochette, en un seul geste (2 s) : elle vient au centre et tremble, l'avion en papier découpe son bord, le
 * bord s'envole, la lumière et ce qu'elle contient jaillissent, trois cercles de couleur remplissent l'écran, et ils se
 * retirent sur l'écran suivant, déjà prêt. Posé à la racine, il survit au changement d'écran. Une seule horloge.
 */
const CUT_AT = 260;
const CUT_MS = 430;
const BURST_AT = CUT_AT + CUT_MS;
const FILL_AT = BURST_AT + 430;
const FILL_MS = 420;
const COVERED_AT = FILL_AT + FILL_MS + 90;
const LIFT_AT = COVERED_AT + 110;
const LIFT_MS = 340;
const END = LIFT_AT + LIFT_MS;
const DISC = 200;

/** Avancée d'une partie de l'animation : 0 avant, 1 après, adoucie entre les deux. */
function part(clock: number, at: number, duration: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (clock - at) / duration));
}
function out(t: number): number {
  'worklet';
  return 1 - Math.pow(1 - t, 3);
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
  const cutY = width * CRIMP;
  // Au centre, un peu bas : il reste de la place au-dessus pour ce qui en sort.
  const shift = { x: screenWidth / 2 - (from.x + width / 2), y: screenHeight * 0.55 - (from.y + height / 2) };
  const mouth = { x: screenWidth / 2, y: from.y + shift.y + cutY };

  useEffect(() => {
    clock.set(withTiming(END, { duration: END, easing: Easing.linear }));
    const timers = [
      setTimeout(() => haptics.selection(), CUT_AT),
      setTimeout(() => haptics.success(), BURST_AT),
      setTimeout(onCovered, COVERED_AT),
      setTimeout(closeStartVeil, END + 40),
    ];
    return () => timers.forEach(clearTimeout);
    // Une demande = un passage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const veil = useAnimatedStyle(() => ({ opacity: 1 - part(clock.get(), LIFT_AT, LIFT_MS) }));
  const sky = useAnimatedStyle(() => ({ opacity: part(clock.get(), 0, 180) }));
  const pack = useAnimatedStyle(() => {
    const now = clock.get();
    const come = out(part(now, 0, 380));
    // Elle tremble de plus en plus fort pendant la découpe, puis recule sous le coup.
    const shiver = part(now, CUT_AT, CUT_MS) * (now < BURST_AT ? 1 : 0);
    const kick = part(now, BURST_AT, 460);
    return {
      opacity: now > FILL_AT + FILL_MS ? 0 : 1,
      transform: [
        { translateX: shift.x * come + Math.sin(now / 9) * 3.2 * shiver },
        { translateY: shift.y * come + Math.sin(kick * Math.PI) * 14 + kick * kick * screenHeight * 0.1 },
        { rotate: `${Math.sin(now / 13) * 1.4 * shiver}deg` },
        { scale: 1 + 0.08 * come + 0.05 * Math.sin(Math.min(1, kick * 2) * Math.PI) },
      ],
    };
  });
  // Le bord découpé tournoie vers le haut, à droite.
  const strip = useAnimatedStyle(() => {
    const go = part(clock.get(), BURST_AT - 40, 620);
    return {
      opacity: 1 - part(go, 0.75, 0.25),
      transform: [
        { translateX: go * width * 0.75 },
        { translateY: -out(go) * height * 0.62 + go * go * height * 0.2 },
        { rotate: `${go * 210}deg` },
        { scaleY: Math.cos(go * 9) },
      ],
    };
  });
  const plane = useAnimatedStyle(() => {
    const go = part(clock.get(), CUT_AT - 60, CUT_MS + 220);
    const eased = go * go * (3 - 2 * go);
    return {
      opacity: go > 0 && go < 1 ? 1 : 0,
      transform: [
        { translateX: mouth.x - 24 + (eased - 0.5) * (width * 1.08 + 260) },
        // Il plonge sur la ligne, la suit, puis remonte.
        { translateY: mouth.y - 24 - Math.pow(Math.abs(eased - 0.5) * 2, 3) * screenHeight * 0.2 },
        { rotate: `${(eased < 0.5 ? 1 : -1) * Math.pow(Math.abs(eased - 0.5) * 2, 2) * 34}deg` },
      ],
    };
  });
  const cutMask = useAnimatedStyle(() => ({ transform: [{ translateX: -width * (1 - part(clock.get(), CUT_AT + 50, CUT_MS - 90)) }] }));
  const cutInner = useAnimatedStyle(() => ({ transform: [{ translateX: width * (1 - part(clock.get(), CUT_AT + 50, CUT_MS - 90)) }] }));
  const slit = useAnimatedStyle(() => ({ opacity: 1 - part(clock.get(), BURST_AT + 120, 260) }));
  const rays = useAnimatedStyle(() => {
    const go = part(clock.get(), BURST_AT - 60, 620);
    return { opacity: Math.min(1, go * 5), transform: [{ rotate: `${go * 46}deg` }, { scale: 0.1 + out(go) * 1.15 }] };
  });

  const inside = look.inside;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.veil, veil]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID="start-veil">
      <Animated.View style={[StyleSheet.absoluteFill, sky]}>
        <LinearGradient colors={look.sky} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: mouth.x - screenHeight * 0.8, top: mouth.y - screenHeight * 0.8 }, rays]}>
        <Rays size={screenHeight * 1.6} color={brand.colors.creme} strength={1} />
      </Animated.View>

      <Animated.View style={[{ position: 'absolute', left: from.x, top: from.y, width, height }, pack]}>
        <PackBody look={look} width={width} offset={still} time={time} />
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, height: cutY }, strip]}>
          <Crimp look={look} width={width} side="top" />
        </Animated.View>
        {/* La fente lumineuse, derrière l'avion. */}
        <Animated.View style={[{ position: 'absolute', left: 0, top: cutY - 5, width, height: 10, overflow: 'hidden' }, slit]}>
          <Animated.View style={[styles.slit, cutMask]}>
            <Animated.View style={[styles.slit, cutInner]}>
              <LinearGradient colors={[`${brand.packs.gloss}00`, brand.packs.gloss, `${brand.packs.gloss}00`]} style={StyleSheet.absoluteFill} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
        <Leap clock={clock} width={width}>
          <PackPeople look={look} width={width} offset={still} time={time} />
        </Leap>
      </Animated.View>

      {inside.map((item, index) => (
        <Thing key={item.icon} clock={clock} index={index} count={inside.length} from={mouth} reach={Math.max(screenWidth, screenHeight * 0.5)}>
          <View style={[styles.sticker, { backgroundColor: item.back }]}>
            <Icon name={item.icon} size={36} color={item.ink} />
          </View>
        </Thing>
      ))}
      <Animated.View style={[styles.plane, plane]}>
        <FlyingPlane size={48} />
      </Animated.View>

      {[look.button.back, brand.colors.creme, brand.colors.lagon].map((color, index) => (
        <Disc key={index} clock={clock} at={FILL_AT + index * 75} color={color} center={mouth} cover={(Math.hypot(screenWidth, screenHeight) * 2) / DISC} />
      ))}
    </Animated.View>
  );
}

/** Les voyageurs bondissent hors de la pochette, vers nous. */
function Leap({ clock, width, children }: { clock: SharedValue<number>; width: number; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => {
    const go = part(clock.get(), BURST_AT + 20, 720);
    return { transform: [{ translateY: -Math.sin(go * Math.PI * 0.62) * width * 0.95 }, { rotate: `${-4 * go}deg` }, { scale: 1 + 0.75 * go * go }] };
  });
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

/** Un autocollant qui jaillit en éventail et grossit en passant devant nous. */
function Thing({ clock, index, count, from, reach, children }: {
  clock: SharedValue<number>;
  index: number;
  count: number;
  from: { x: number; y: number };
  reach: number;
  children: React.ReactNode;
}) {
  const angle = -Math.PI / 2 + ((index + 0.5) / count - 0.5) * Math.PI * 1.15;
  const far = reach * (index % 2 ? 0.62 : 0.46);
  const style = useAnimatedStyle(() => {
    const go = part(clock.get(), BURST_AT + index * 26, 760);
    const run = out(go);
    return {
      opacity: go > 0 ? 1 : 0,
      transform: [
        { translateX: from.x - 34 + Math.cos(angle) * far * run },
        { translateY: from.y - 34 + Math.sin(angle) * far * run + go * go * 90 },
        { rotate: `${(index % 2 ? 1 : -1) * (30 - 60 * run)}deg` },
        { scale: 0.2 + 1.35 * run },
      ],
    };
  });
  return <Animated.View style={[styles.plane, style]}>{children}</Animated.View>;
}

function Disc({ clock, at, color, center, cover }: { clock: SharedValue<number>; at: number; color: string; center: { x: number; y: number }; cover: number }) {
  const style = useAnimatedStyle(() => {
    const go = part(clock.get(), at, FILL_MS - 60);
    return { opacity: go > 0 ? 1 : 0, transform: [{ scale: go * go * (3 - 2 * go) * cover }] };
  });
  return <Animated.View style={[styles.disc, { left: center.x - DISC / 2, top: center.y - DISC / 2, backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  veil: { overflow: 'hidden' },
  slit: { width: '100%', height: '100%', overflow: 'hidden' },
  plane: { position: 'absolute', left: 0, top: 0 },
  sticker: { width: 68, height: 68, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: brand.colors.sable },
  disc: { position: 'absolute', width: DISC, height: DISC, borderRadius: DISC / 2 },
});
