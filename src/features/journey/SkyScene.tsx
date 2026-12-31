import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import type { JourneyVehicle } from '@/domain/journey';
import type { JourneySky } from '@/domain/journeySky';
import { globeColors } from '@/ui';
import { sceneColors } from '@/ui/sceneColors';

import { floorOf, portraitTop, portraitWidth } from './sceneBox';
import { sceneLook, type SceneLook } from './sceneLook';
import { PORTRAIT, VehiclePortrait } from './VehiclePortrait';

/** Le rail et ses traverses (points) ; derrière le train passent les poteaux qui portent le fil, plus hauts que lui. */
const RAIL = { high: 3, sleeper: 6, pole: 1.42 };

/** Tout tient dans une seule horloge : chaque couche passe en boucle, d'une durée qui divise celle-ci. */
const LOOP = 36_000;
const CLOUD = 'M14 30a11 11 0 0 1 3-21 15 15 0 0 1 28-2 11 11 0 0 1 9 20 8 8 0 0 1-4 3z';
const MOON = 'M15 2a12 12 0 1 0 11 17A10 10 0 0 1 15 2z';
/** Places (part de la scène) et tailles : toujours les mêmes, pas de hasard. */
const CLOUDS = [
  [0.1, 0.1, 1, 0],
  [0.62, 0.05, 1.25, 0],
  [0.36, 0.24, 0.8, 0.4],
  [0.86, 0.22, 0.9, 0.5],
  [0.02, 0.32, 0.75, 0.6],
  [0.5, 0.02, 1.35, 0.7],
  [0.24, 0.02, 1.2, 0.8],
  [0.74, 0.3, 1, 0.85],
] as const;
const STARS = [
  [0.06, 0.12, 1.3],
  [0.15, 0.3, 0.9],
  [0.24, 0.08, 1.1],
  [0.33, 0.22, 0.8],
  [0.42, 0.06, 1.2],
  [0.52, 0.28, 0.9],
  [0.61, 0.12, 1],
  [0.7, 0.34, 0.8],
  [0.88, 0.08, 1.2],
  [0.95, 0.27, 0.9],
  [0.1, 0.45, 0.8],
  [0.47, 0.42, 0.7],
] as const;

type Clock = SharedValue<number>;

/** Une couche qui défile vers la gauche, posée deux fois bout à bout. */
function Drift({ clock, period, width, height, bottom, top, children }: { clock: Clock; period: number; width: number; height: number; bottom?: number; top?: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: -(((clock.get() % period) / period) * width) }] }));
  return (
    <Animated.View style={[styles.layer, { width: width * 2, height, bottom, top }, style]}>
      {[0, 1].map((side) => (
        <Svg key={side} width={width} height={height} style={{ position: 'absolute', left: side * width }}>
          {children}
        </Svg>
      ))}
    </Animated.View>
  );
}

/** Une ligne de collines, ou de vagues, qui se raccorde à elle-même. */
function ridge(width: number, height: number, base: number, waves: readonly (readonly [turns: number, size: number, shift: number])[]): string {
  const steps = 48;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const x = i / steps;
    const y = waves.reduce((sum, [turns, size, shift]) => sum + Math.sin((x * turns + shift) * Math.PI * 2) * size, base);
    return `${(x * width).toFixed(1)} ${y.toFixed(1)}`;
  });
  return `M0 ${height}L${points.join('L')}L${width} ${height}Z`;
}

/** Une houle de bosses rondes : la mer de nuages. */
function puffs(width: number, height: number, count: number, shift: number) {
  const step = width / count;
  return Array.from({ length: count + 1 }, (_, i) => ({ x: i * step, r: step * (0.62 + 0.2 * Math.sin((i % count) * 2.4 + shift)), y: height * 0.72 }));
}

interface Stage {
  look: SceneLook;
  clock: Clock;
  width: number;
  height: number;
  /** Le véhicule avance : le sol défile. */
  rolling: boolean;
}

function Ground({ vehicle, look, clock, width, height, rolling, floor }: Stage & { vehicle: JourneyVehicle; floor: number }) {
  const { land } = look;
  const low = height - floor;
  const still = LOOP * 1e6;
  const pace = (ms: number) => (rolling ? ms : still);
  if (vehicle === 'plane') {
    if (!rolling) {
      return (
        <Svg width={width} height={low + 26} style={styles.floor}>
          <Path d={ridge(width, low + 26, 14, [[1, 6, 0.1], [2, 4, 0.4]])} fill={land.far} />
          <Rect x={0} y={24} width={width} height={low + 4} fill={land.road} />
          <Line x1={0} x2={width} y1={26 + low * 0.55} y2={26 + low * 0.55} stroke={land.mark} strokeWidth={2.5} strokeDasharray="18 14" />
        </Svg>
      );
    }
    const back = puffs(width, 46, 7, 0.6);
    const front = puffs(width, 34, 5, 2.1);
    return (
      <>
        <Drift clock={clock} period={18_000} width={width} height={46} bottom={0}>
          {back.map(({ x, y, r }, i) => (
            <Circle key={i} cx={x} cy={y + 8} r={r} fill={look.cloud} opacity={0.6} />
          ))}
        </Drift>
        <Drift clock={clock} period={9_000} width={width} height={34} bottom={0}>
          {front.map(({ x, y, r }, i) => (
            <Circle key={i} cx={x} cy={y + r * 0.55} r={r} fill={look.cloud} opacity={0.92} />
          ))}
        </Drift>
      </>
    );
  }
  if (vehicle === 'boat') {
    const sea = low + 12;
    return (
      <>
        <Drift clock={clock} period={12_000} width={width} height={sea} bottom={0}>
          <Path d={ridge(width, sea, 6, [[3, 2.6, 0], [5, 1.4, 0.3]])} fill={land.sea} />
        </Drift>
        <Drift clock={clock} period={rolling ? 6_000 : 18_000} width={width} height={sea - 8} bottom={0}>
          <Path d={ridge(width, sea - 8, 7, [[4, 3, 0.2], [7, 1.3, 0.6]])} fill={land.deep} opacity={0.75} />
          {[0.08, 0.3, 0.55, 0.8].map((x, i) => (
            <Rect key={x} x={x * width} y={12 + (i % 2) * 6} width={22 - (i % 3) * 5} height={2.4} rx={1.2} fill={land.foam} opacity={0.55} />
          ))}
        </Drift>
      </>
    );
  }
  const hills = low + 52;
  const pole = Math.round(portraitWidth('train', width, height) * PORTRAIT.train * RAIL.pole);
  return (
    <>
      <Drift clock={clock} period={pace(36_000)} width={width} height={hills} bottom={0}>
        <Path d={ridge(width, hills, 22, [[1, 11, 0.15], [3, 5, 0.5]])} fill={land.far} />
      </Drift>
      <Drift clock={clock} period={pace(12_000)} width={width} height={hills - 22} bottom={0}>
        <Path d={ridge(width, hills - 22, 14, [[2, 6, 0.3], [3, 4, 0.8]])} fill={land.near} />
        {[0.12, 0.31, 0.58, 0.83].map((x, i) => (
          <Path key={x} d={`M${x * width} ${hills - 22}v-${20 + (i % 2) * 7}`} stroke={land.rail} strokeWidth={2.5} />
        ))}
        {[0.12, 0.31, 0.58, 0.83].map((x, i) => (
          <Circle key={`c${x}`} cx={x * width} cy={hills - 44 - (i % 2) * 7} r={9 + (i % 2) * 2} fill={land.far} />
        ))}
      </Drift>
      {vehicle === 'train' ? (
        <>
          <View style={[styles.floor, { height: low, backgroundColor: land.near }]} />
          <Drift clock={clock} period={pace(3_000)} width={width} height={pole + RAIL.high + RAIL.sleeper} top={floor - pole}>
            <Path d={`M${width * 0.5} ${pole}V1M${width * 0.5 - 16} 8h22`} stroke={land.rail} strokeWidth={2.5} strokeLinejoin="round" fill="none" />
            {Array.from({ length: 16 }, (_, i) => (
              <Rect key={i} x={((i + 0.3) * width) / 16} y={pole + RAIL.high} width={width / 40} height={RAIL.sleeper} fill={land.rail} />
            ))}
          </Drift>
          {/* Le fil et le rail sont les mêmes partout : posés d'un seul trait, sans raccord. */}
          <View style={[styles.line, { top: floor - pole + 9, height: 1, backgroundColor: land.rail }]} />
          <View style={[styles.line, { top: floor, height: RAIL.high, backgroundColor: land.mark }]} />
        </>
      ) : (
        <>
          <View style={[styles.floor, { height: low + 7, backgroundColor: land.road }]} />
          <Drift clock={clock} period={pace(3_000)} width={width} height={4} top={floor + low * 0.52}>
            {Array.from({ length: 6 }, (_, i) => (
              <Rect key={i} x={((i + 0.2) * width) / 6} y={0} width={width / 11} height={3.4} rx={1.7} fill={land.mark} opacity={0.9} />
            ))}
          </Drift>
        </>
      )}
    </>
  );
}

function Portrait({ vehicle, look, clock, width, height, rolling, floor }: Stage & { vehicle: JourneyVehicle; floor: number }) {
  const wide = portraitWidth(vehicle, width, height);
  const tall = wide * PORTRAIT.ratio;
  const flying = vehicle === 'plane' && rolling;
  // Un train ne sautille pas : ses roues restent sur le rail, c'est le décor qui file.
  const swing = flying ? 4 : vehicle === 'boat' ? 2.4 : rolling && vehicle !== 'train' ? 0.7 : 0;
  const lean = vehicle === 'boat' ? 1.3 : flying ? 0.8 : 0;
  const period = flying || vehicle === 'boat' ? 6_000 : 750;
  const style = useAnimatedStyle(() => {
    const turn = ((clock.get() % period) / period) * Math.PI * 2;
    return { transform: [{ translateY: Math.sin(turn) * swing }, { rotate: `${Math.sin(turn + 0.9) * lean}deg` }] };
  });
  const top = flying ? height * 0.42 - tall * 0.52 : portraitTop(vehicle, floor, wide);
  return (
    <Animated.View style={[styles.layer, { left: (width - wide) / 2, top, width: wide, height: tall }, style]}>
      <VehiclePortrait vehicle={vehicle} night={look.lit} width={wide} />
    </Animated.View>
  );
}

/** Pluie ou neige : une nappe qui tombe en boucle. */
function Fall({ look, clock, width, height }: Stage) {
  const snow = look.snow > 0;
  const period = snow ? 6_000 : 900;
  const style = useAnimatedStyle(() => {
    const t = (clock.get() % period) / period;
    return { transform: [{ translateY: (t - 1) * height }, { translateX: snow ? Math.sin(t * Math.PI * 2) * 7 : (1 - t) * height * 0.16 }] };
  });
  const count = Math.round((snow ? 16 : 18) + (snow ? look.snow : look.rain) * 26);
  const drops = Array.from({ length: count }, (_, i) => ({ x: ((i * 0.618) % 1) * width, y: ((i * 0.377 + 0.13) % 1) * height, size: 0.7 + ((i * 7) % 5) / 8 }));
  return (
    <Animated.View style={[styles.layer, { left: 0, top: 0, width, height: height * 2 }, style]}>
      <Svg width={width} height={height * 2}>
        {[0, height].flatMap((shift) =>
          drops.map(({ x, y, size }, i) =>
            snow ? (
              <Circle key={`${shift}${i}`} cx={x} cy={y + shift} r={size * 2.1} fill={sceneColors.snow} opacity={0.9} />
            ) : (
              <Line key={`${shift}${i}`} x1={x} y1={y + shift} x2={x - 2.6 * size} y2={y + shift + 15 * size} stroke={sceneColors.snow} strokeWidth={1.4} strokeLinecap="round" opacity={0.55} />
            ),
          ),
        )}
      </Svg>
    </Animated.View>
  );
}

export interface SkySceneProps {
  vehicle: JourneyVehicle;
  /** Hauteur du soleil là où est le véhicule (degrés ; négative : il fait nuit). */
  sun: number;
  /** `null` : météo inconnue, le ciel est dégagé. */
  sky?: JourneySky | null;
  /** Il avance ; sinon il attend, ou il est arrivé. */
  rolling?: boolean;
  /** Image fixe : dans un message, ou quand personne ne regarde. */
  frozen?: boolean;
  height: number;
  style?: StyleProp<ViewStyle>;
}

/** Le véhicule dans son décor, sous le ciel de l'endroit où il est : jour, couchant ou nuit, soleil, pluie ou neige. */
export const SkyScene = memo(function SkyScene({ vehicle, sun, sky = null, rolling = true, frozen = false, height, style }: SkySceneProps) {
  const calm = useReducedMotion();
  const [width, setWidth] = useState(0);
  const clock = useSharedValue(0);
  const alive = !frozen && !calm;
  useEffect(() => {
    if (!alive) return undefined;
    clock.set(0);
    clock.set(withRepeat(withTiming(LOOP, { duration: LOOP, easing: Easing.linear }), -1, false));
    return () => cancelAnimation(clock);
  }, [alive, clock]);
  // Le soleil bouge lentement : au degré près, rien n'est redessiné pour rien.
  const degrees = Math.round(sun);
  const look = useMemo(() => sceneLook(degrees, sky), [degrees, sky]);
  const floor = floorOf(vehicle, height);
  const stage: Stage = { look, clock, width, height, rolling };
  const above = vehicle === 'plane' && rolling;

  return (
    <View
      style={[styles.scene, { height, backgroundColor: look.sky[1] }, style]}
      onLayout={(event) => setWidth(Math.round(event.nativeEvent.layout.width))}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <LinearGradient colors={look.sky} locations={[0, 0.5, 0.95]} style={StyleSheet.absoluteFill} />
      {width > 0 ? (
        <>
          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            {look.stars > 0.05 ? STARS.map(([x, y, r]) => <Circle key={x} cx={x * width} cy={y * height} r={r} fill={globeColors.star} opacity={look.stars * 0.9} />) : null}
            {look.sun === null ? (
              <Path d={MOON} fill={sceneColors.moon} opacity={1 - look.cover * 0.85} transform={`translate(${width * 0.83} ${height * 0.1}) scale(${height / 170})`} />
            ) : (
              [30, 20, 13].map((r, i) => (
                <Circle key={r} cx={width * 0.85} cy={height * (0.16 + look.sun! * 0.52)} r={(r * height) / 170} fill={look.glow} opacity={[0.22, 0.35, 1][i] * Math.max(0, 1 - look.cover * 1.1)} />
              ))
            )}
          </Svg>
          <Drift clock={clock} period={LOOP} width={width} height={height * 0.7} top={0}>
            {CLOUDS.filter(([, , , from]) => look.cover >= from).map(([x, y, size]) => {
              const scale = size * Math.min(height / 190, width / 260);
              // La couche est posée deux fois bout à bout : un nuage qui dépasserait serait coupé net.
              return <Path key={x} d={CLOUD} fill={look.cloud} opacity={0.86} transform={`translate(${Math.max(0, Math.min(x * width, width - 64 * scale))} ${y * height}) scale(${scale})`} />;
            })}
          </Drift>
          {above ? <Portrait vehicle={vehicle} floor={floor} {...stage} /> : null}
          <Ground vehicle={vehicle} floor={floor} {...stage} />
          {above ? null : <Portrait vehicle={vehicle} floor={floor} {...stage} />}
          {look.snow > 0.02 || look.rain > 0.02 ? <Fall {...stage} /> : null}
          {look.fog > 0.05 ? <View style={[StyleSheet.absoluteFill, { backgroundColor: look.sky[2], opacity: look.fog * 0.55 }]} /> : null}
        </>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  scene: { overflow: 'hidden' },
  layer: { position: 'absolute', left: 0 },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  line: { position: 'absolute', left: 0, right: 0 },
});
