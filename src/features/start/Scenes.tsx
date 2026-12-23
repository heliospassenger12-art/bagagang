import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Suitcase } from '@/features/launch/Suitcase';
import { globeColors, Icon, type IconName } from '@/ui';
import { brand } from '@/ui/brand';

import type { StartWay } from './startPaths';

/**
 * Les trois petites scènes des premiers choix. Chacune raconte ce que fait la carte :
 * - organiser : les trois questions (quand, qui, combien) deviennent des autocollants qui se collent sur la valise ;
 * - importer : les billets tombent dans une valise qui s'ouvre ;
 * - idées : le globe tourne, puis des repères y éclosent.
 * `clock` : millisecondes depuis que l'avion est passé par la scène (négatif : il n'est pas encore là). Rien que des
 * déplacements et de l'opacité. Dessinées sur 128 × 132, couleurs fixes comme les autres illustrations.
 */
export const SCENE = { width: 128, height: 132 } as const;
/** Tout est posé après ce délai. */
export const SCENE_MS = 760;

type Clock = SharedValue<number>;

function part(now: number, from: number, duration: number) {
  'worklet';
  const p = Math.min(1, Math.max(0, (now - from) / duration));
  return 1 - Math.pow(1 - p, 3);
}

/** Petit choc qui s'amortit, à partir de `at`. */
function knock(now: number, at: number, force: number) {
  'worklet';
  const t = now - at;
  return t <= 0 || t > 320 ? 0 : force * Math.sin((t / 320) * Math.PI * 3) * (1 - t / 320);
}

export function Scene({ way, clock }: { way: StartWay; clock: Clock }) {
  return (
    <View style={[styles.scene, { backgroundColor: BACKGROUND[way] }]} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {way === 'organize' ? <Stickers clock={clock} /> : way === 'import' ? <Tickets clock={clock} /> : <Globe clock={clock} />}
    </View>
  );
}

const BACKGROUND: Record<StartWay, string> = { organize: brand.colors.creme, import: brand.colors.lagon, ideas: brand.people.navy };

// --- Organiser -------------------------------------------------------------------------------------------------------

const STICKERS: readonly { icon: IconName; x: number; y: number; tilt: number; at: number; back: string; ink: string }[] = [
  { icon: 'calendar', x: 48, y: 57, tilt: -12, at: 60, back: brand.colors.soleil, ink: brand.colors.nuit },
  { icon: 'people', x: 80, y: 72, tilt: 9, at: 190, back: brand.colors.lagon, ink: brand.colors.sable },
  { icon: 'wallet', x: 51, y: 91, tilt: -5, at: 300, back: brand.colors.sable, ink: brand.colors.corail },
];
const STICK_MS = 300;

function Stickers({ clock }: { clock: Clock }) {
  const bag = useAnimatedStyle(() => {
    const now = clock.get();
    const shake = STICKERS.reduce((sum, one) => sum + knock(now, one.at + STICK_MS * 0.55, 3.2), 0);
    return { transform: [{ rotate: `${shake}deg` }] };
  });
  return (
    <>
      <View style={styles.shade} />
      <Animated.View style={[StyleSheet.absoluteFill, styles.fromFloor, bag]}>
        <View style={{ position: 'absolute', left: 24, top: 14 }}>
          <Suitcase width={80} height={106} body={brand.colors.corail} ink={brand.colors.nuit} sticker={brand.colors.corail} />
        </View>
        {STICKERS.map((one) => (
          <Sticker key={one.icon} one={one} clock={clock} />
        ))}
      </Animated.View>
    </>
  );
}

function Sticker({ one, clock }: { one: (typeof STICKERS)[number]; clock: Clock }) {
  const style = useAnimatedStyle(() => {
    const p = part(clock.get(), one.at, STICK_MS);
    const left = 1 - p;
    return {
      opacity: Math.min(1, p * 3),
      transform: [{ translateX: 34 * left }, { translateY: -46 * left }, { rotate: `${one.tilt + 70 * left}deg` }, { scale: 1 + 0.9 * left }],
    };
  });
  return (
    <Animated.View style={[styles.sticker, { left: one.x - 15, top: one.y - 15, backgroundColor: one.back }, style]}>
      <Icon name={one.icon} size={15} color={one.ink} />
    </Animated.View>
  );
}

// --- Importer --------------------------------------------------------------------------------------------------------

const TICKETS: readonly { icon: IconName; x: number; y: number; tilt: number; at: number; tint: string }[] = [
  { icon: 'train', x: 48, y: 57, tilt: -17, at: 130, tint: brand.colors.lagonDeep },
  { icon: 'bed', x: 82, y: 58, tilt: 14, at: 230, tint: brand.colors.corail },
  { icon: 'airplane', x: 65, y: 50, tilt: -3, at: 340, tint: brand.colors.lagon },
];

function Tickets({ clock }: { clock: Clock }) {
  const lid = useAnimatedStyle(() => ({ transform: [{ scaleY: 0.12 + 0.88 * part(clock.get(), 0, 260) }] }));
  const front = useAnimatedStyle(() => {
    const now = clock.get();
    return { transform: [{ translateY: TICKETS.reduce((sum, one) => sum + Math.abs(knock(now, one.at + 250, 2.2)), 0) }] };
  });
  return (
    <>
      <Animated.View style={[styles.lid, lid]}>
        <View style={styles.lining} />
      </Animated.View>
      {TICKETS.map((one) => (
        <Ticket key={one.icon} one={one} clock={clock} />
      ))}
      <Animated.View style={[styles.front, front]}>
        <Svg width={96} height={50} viewBox="0 0 96 50">
          <Rect x={0} y={0} width={96} height={44} rx={11} fill={brand.colors.corail} />
          <Rect x={16} y={0} width={7} height={44} fill={brand.colors.nuit} opacity={0.18} />
          <Rect x={73} y={0} width={7} height={44} fill={brand.colors.nuit} opacity={0.18} />
          <Path d="M39 9 v5 a5 5 0 0 0 5 5 h8 a5 5 0 0 0 5 -5 v-5" stroke={brand.colors.nuit} strokeWidth={4} strokeLinecap="round" fill="none" />
          <Circle cx={17} cy={46} r={4} fill={brand.colors.nuit} />
          <Circle cx={79} cy={46} r={4} fill={brand.colors.nuit} />
        </Svg>
      </Animated.View>
    </>
  );
}

function Ticket({ one, clock }: { one: (typeof TICKETS)[number]; clock: Clock }) {
  const style = useAnimatedStyle(() => {
    const p = part(clock.get(), one.at, 340);
    const left = 1 - p;
    return {
      opacity: Math.min(1, p * 4),
      // Vole depuis le haut, en arc, et finit debout dans la valise.
      transform: [{ translateX: -52 * left }, { translateY: -78 * left - 16 * Math.sin(Math.PI * p) }, { rotate: `${one.tilt - 95 * left}deg` }],
    };
  });
  return (
    <Animated.View style={[styles.ticket, { left: one.x - 16, top: one.y - 24 }, style]}>
      <Icon name={one.icon} size={17} color={one.tint} />
      <View style={[styles.bar, { width: 18, backgroundColor: brand.colors.nuit, opacity: 0.7 }]} />
      <View style={[styles.bar, { width: 12, backgroundColor: one.tint, opacity: 0.6 }]} />
    </Animated.View>
  );
}

// --- Idées -----------------------------------------------------------------------------------------------------------

const RADIUS = 45;
const PINS: readonly { icon: IconName; x: number; y: number; at: number; tint: string }[] = [
  { icon: 'heart', x: 47, y: 54, at: 300, tint: brand.colors.corail },
  { icon: 'sunny', x: 84, y: 66, at: 400, tint: brand.colors.soleil },
  { icon: 'restaurant', x: 58, y: 88, at: 480, tint: brand.colors.lagon },
];

function Globe({ clock }: { clock: Clock }) {
  const land = useAnimatedStyle(() => ({ transform: [{ translateX: -118 * (1 - part(clock.get(), -160, 860)) }] }));
  return (
    <>
      <Svg width={SCENE.width} height={SCENE.height} style={StyleSheet.absoluteFill}>
        {STARS.map(([x, y, r]) => (
          <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={brand.colors.sable} opacity={0.8} />
        ))}
      </Svg>
      <View style={styles.globe}>
        <Animated.View style={[styles.land, land]}>
          <Svg width={220} height={RADIUS * 2} viewBox="0 0 220 90">
            {[0, 118].map((shift) => (
              <Path key={shift} transform={`translate(${shift} 0)`} d={LAND} fill={globeColors.land[0]} />
            ))}
            {[0, 118].map((shift) => (
              <Path key={shift} transform={`translate(${shift} 0)`} d={ISLES} fill={globeColors.land[1]} />
            ))}
          </Svg>
        </Animated.View>
        <View style={styles.shine} />
      </View>
      {PINS.map((one) => (
        <Pin key={one.icon} one={one} clock={clock} />
      ))}
    </>
  );
}

function Pin({ one, clock }: { one: (typeof PINS)[number]; clock: Clock }) {
  const style = useAnimatedStyle(() => {
    const now = clock.get();
    const p = part(now, one.at, 260);
    return {
      opacity: Math.min(1, p * 3),
      // Éclot depuis sa pointe, avec un léger dépassement.
      transform: [{ scale: 0.3 + 0.7 * p + knock(now, one.at + 90, 0.14) }],
    };
  });
  return (
    <Animated.View style={[styles.pin, { left: one.x - 13, top: one.y - 32 }, style]}>
      <Svg width={26} height={32} viewBox="0 0 26 32">
        <Path d="M13 31 C10 25 2 20 2 12.5 a11 11 0 0 1 22 0 C24 20 16 25 13 31 Z" fill={one.tint} stroke={brand.colors.sable} strokeWidth={2} />
      </Svg>
      <View style={styles.pinIcon}>
        <Icon name={one.icon} size={12} color={one.tint === brand.colors.soleil ? brand.colors.nuit : brand.colors.sable} />
      </View>
    </Animated.View>
  );
}

const STARS: readonly (readonly [number, number, number])[] = [[14, 20, 1.4], [30, 10, 1], [112, 18, 1.6], [120, 44, 1], [10, 104, 1.2], [116, 112, 1.4], [98, 8, 1]];
const LAND = 'M8 22 C16 10 34 12 38 22 C41 31 30 33 31 42 C32 52 44 52 43 64 C42 76 30 84 23 76 C17 69 22 60 14 52 C6 44 2 32 8 22 Z M66 16 C76 10 92 18 94 28 C96 38 86 42 78 38 C70 35 58 24 66 16 Z';
const ISLES = 'M70 54 C80 48 94 54 94 64 C94 74 82 82 74 76 C67 71 62 60 70 54 Z M52 30 a5 5 0 1 0 0.1 0 Z';

const styles = StyleSheet.create({
  scene: { width: SCENE.width, height: SCENE.height, overflow: 'hidden' },
  fromFloor: { transformOrigin: '50% 92%' },
  shade: { position: 'absolute', left: 22, right: 22, bottom: 9, height: 7, borderRadius: 4, backgroundColor: brand.people.straw },
  sticker: { position: 'absolute', width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: brand.colors.sable, alignItems: 'center', justifyContent: 'center' },
  lid: { position: 'absolute', left: 16, top: 28, width: 96, height: 50, borderTopLeftRadius: 11, borderTopRightRadius: 11, backgroundColor: brand.colors.corail, padding: 6, transformOrigin: '50% 100%' },
  lining: { flex: 1, borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: brand.people.straw },
  front: { position: 'absolute', left: 16, top: 72 },
  ticket: { position: 'absolute', width: 32, height: 48, borderRadius: 5, paddingTop: 5, gap: 4, alignItems: 'center', backgroundColor: brand.colors.sable, borderWidth: 1, borderColor: brand.colors.creme },
  bar: { height: 3, borderRadius: 2 },
  globe: { position: 'absolute', left: 64 - RADIUS, top: 70 - RADIUS, width: RADIUS * 2, height: RADIUS * 2, borderRadius: RADIUS, overflow: 'hidden', backgroundColor: globeColors.ocean },
  land: { position: 'absolute', left: 0, top: 0, width: 220, height: RADIUS * 2 },
  shine: { position: 'absolute', left: 14, top: 9, width: 30, height: 14, borderRadius: 10, backgroundColor: globeColors.shine, opacity: 0.35, transform: [{ rotate: '-28deg' }] },
  pin: { position: 'absolute', width: 26, height: 32, transformOrigin: '50% 100%' },
  pinIcon: { position: 'absolute', left: 0, right: 0, top: 6, alignItems: 'center' },
});
