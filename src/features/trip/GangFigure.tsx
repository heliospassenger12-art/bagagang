import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { haptics } from '@/services/haptics';
import type { AvatarAct } from '@/domain/avatar';
import { AvatarPicture, brand, motion, moveOf, PaperPlane, STICKER_PICTURES } from '@/ui';
import { PARACHUTE_PICTURE, type GangPicture, type GangPose } from '@/ui/gangPictures';

import { ARRIVAL_TRACKS, type ArrivalTrack } from './arrivalTracks';
import { avatarPosesOf, entranceOf, GREET_MS, POSE, posesOf, type Arrival, type Entrance } from './arrivals';
import { NAME_HEIGHT } from './stageLayout';

const GLIDE = { duration: 340, easing: motion.easeOut };
const FADE_MS = 900;
/** Sans nouvelles de l'image, on entre en scène quand même. */
const PATIENCE_MS = 700;

/** La valeur enregistrée à l'instant `ms`, entre deux images. */
function sample(list: readonly number[], ms: number, total: number): number {
  'worklet';
  const at = Math.max(0, Math.min(1, ms / total)) * (list.length - 1);
  const low = Math.floor(at);
  const from = list[low] ?? 0;
  return from + ((list[Math.min(list.length - 1, low + 1)] ?? from) - from) * (at - low);
}

/** Où il est de côté à l'instant `ms`, en tailles du personnage. */
function across(track: ArrivalTrack, way: Entrance, ms: number): number {
  'worklet';
  return (sample(track.x, ms, track.ms) * way.drift - way.extra * Math.max(0, 1 - ms / way.lands)) * way.side;
}

const STILL: Entrance = { side: 1, from: 0, lands: 0, drift: 1, lift: 1, extra: 0, slow: 1, tilt: 1 };
/** Le salut s'efface sur la pose choisie : ce qu'il a posé par terre (valise, planche…) réapparaît en douceur. */
const SETTLE_MS = 220;
const ACTS: Readonly<Record<number, AvatarAct>> = { [POSE.jump]: 'jump', [POSE.land]: 'land', [POSE.runLeft]: 'runLeft', [POSE.runRight]: 'runRight', [POSE.greet]: 'greet' };

export interface GangFigureProps {
  /** Largeur et hauteur du dessin, pieds en bas. */
  width: number;
  height: number;
  /** Sa place : coin haut gauche, largeur, et la taille d'un adulte sur cette scène. */
  slot: { x: number; y: number };
  cell: number;
  tall: number;
  stage: number;
  /** `null` : il est déjà là. */
  arrival: Arrival | null;
  /** Un nouveau vient d'atterrir : les autres sautillent. */
  bump: SharedValue<number>;
  onLand: () => void;
  /** Son voyageur illustré ; à défaut (avatar, patte), un dessin du code. */
  art: GangPicture | null;
  flip: boolean;
  /** L'avatar que cette personne s'est fait, et ses entrées à lui. */
  avatar: { recipe: string; as: 'avatar' | 'wheelchair' } | null;
  /** Son voyageur illustré est en fauteuil : il roule jusqu'à sa place, sans se pencher. */
  seated: boolean;
  /** Un animal : il regarde là où il va. */
  runs: boolean;
  drawing: ReactNode;
  /** La taille d'un adulte pour ce dessin : un hamster reste visible au milieu d'une foule. */
  unit: number;
  children: ReactNode;
  accessible: boolean;
  label?: string;
  testID: string;
}

/** Quelqu'un du gang, à sa place, et sa façon d'arriver : un mouvement calculé par un moteur physique, rejoué ici. */
export function GangFigure({ width, height, slot, cell, tall, stage, arrival, bump, onLand, art, avatar, seated, flip, runs, drawing, unit, children, accessible, label, testID }: GangFigureProps) {
  // La façon d'arriver se décide une fois, à la première image : une place qui change ensuite ne relance rien.
  const [entry] = useState(() => {
    if (!arrival || arrival === 'fade') return { track: null, way: STILL, fade: arrival === 'fade' };
    return { track: ARRIVAL_TRACKS[arrival] as ArrivalTrack, way: entranceOf(arrival, { width, height, middle: slot.x + cell / 2, stage, below: slot.y }, seated ? 'wheelchair' : avatar?.as), fade: false };
  });
  const { track, way, fade } = entry;
  // Les images de l'entrée d'abord, le mouvement ensuite ; une fois en place, il ne reste que la pose debout.
  const [done, setDone] = useState(track === null);
  const [loaded, setLoaded] = useState(0);
  const [late, setLate] = useState(false);
  const expected = art ? 1 + (track && art.jump ? 1 : 0) + (track && art.land ? 1 : 0) : 0;
  const ready = late || loaded >= expected;
  const onLoad = () => setLoaded((now) => now + 1);
  // `course` : le mouvement enregistré ; un avatar salue encore un instant une fois arrivé.
  const course = track?.ms ?? FADE_MS;
  const total = course + (track && avatar ? GREET_MS : 0);
  const clock = useSharedValue(track || fade ? way.from / total : 1);

  useEffect(() => {
    if (!track && !fade) return undefined;
    if (!ready) {
      const patience = setTimeout(() => setLate(true), PATIENCE_MS);
      return () => clearTimeout(patience);
    }
    clock.set(withTiming(1, { duration: (total - way.from) * way.slow, easing: fade ? Easing.inOut(Easing.quad) : Easing.linear }));
    if (!track) return undefined;
    const landing = setTimeout(() => {
      haptics.light();
      onLand();
    }, (way.lands - way.from) * way.slow);
    const end = setTimeout(() => setDone(true), (total - way.from) * way.slow + 200);
    return () => {
      clearTimeout(landing);
      clearTimeout(end);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule entrée en scène : `onLand` change à chaque rendu
  }, [clock, fade, ready, total, track, way]);

  const [poses] = useState(() => (track && arrival && arrival !== 'fade' ? (avatar ? avatarPosesOf(arrival) : posesOf(arrival, runs)) : null));

  // La place glisse quand le gang se serre ; la taille aussi.
  const x = useSharedValue(slot.x);
  const y = useSharedValue(slot.y);
  const size = useSharedValue(1);
  const before = useRef(tall);
  useLayoutEffect(() => {
    x.set(withTiming(slot.x, GLIDE));
    y.set(withTiming(slot.y, GLIDE));
    if (before.current !== tall) {
      size.set(before.current / tall);
      size.set(withTiming(1, GLIDE));
      before.current = tall;
    }
  }, [size, slot.x, slot.y, tall, x, y]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }] }));

  const body = useAnimatedStyle(() => {
    const ms = clock.get() * total;
    if (!track) return { opacity: fade ? clock.get() : 1, transform: [{ translateY: clock.get() < 1 ? 0 : -bump.get() * height * 0.05 }, { scale: size.get() }] };
    if (ms >= total) return { opacity: 1, transform: [{ translateY: -bump.get() * height * 0.05 }, { scale: size.get() }] };
    return {
      opacity: 1,
      transform: [
        { translateX: across(track, way, ms) * height },
        { translateY: -sample(track.y, ms, course) * way.lift * height },
        { rotate: `${sample(track.turn, ms, course) * way.side * way.tilt}rad` },
        { scale: size.get() },
      ],
    };
  });
  // Il s'écrase en touchant le sol et s'étire en rebondissant ; sorti de la valise, il grandit.
  const trunk = arrival === 'trunk';
  const soft = useAnimatedStyle(() => {
    const ms = clock.get() * total;
    if (!track || ms >= total) return { transform: [{ scaleX: 1 }, { scaleY: 1 }] };
    const press = sample(track.tall, ms, course);
    const grown = trunk ? Math.min(1, 0.25 + (0.75 * ms) / 260) : 1;
    return { transform: [{ scaleX: (2 - press) * grown }, { scaleY: press * grown }] };
  });
  const shade = useAnimatedStyle(() => {
    const ms = clock.get() * total;
    if (!track || ms >= total) return { opacity: 0.13 * (fade ? clock.get() : 1), transform: [{ translateX: 0 }, { scale: 1 }] };
    const high = Math.max(0, sample(track.y, ms, course) * way.lift);
    return { opacity: 0.13 / (1 + high * 1.6), transform: [{ translateX: across(track, way, ms) * height }, { scale: 1 / (1 + high * 0.35) }] };
  });

  return (
    <Animated.View
      exiting={FadeOut.duration(motion.fast)}
      style={[styles.place, { width: cell, height: tall + NAME_HEIGHT, zIndex: arrival ? 1 : 0 }, place]}
      accessible={accessible}
      accessibilityLabel={accessible ? label : undefined}
      testID={testID}>
      <Animated.View style={[styles.shade, { width: width * 0.9, left: (cell - width * 0.9) / 2, top: tall - 7 }, shade]} />
      {track && arrival === 'parachute' ? <Canopy track={track} total={total} clock={clock} cell={cell} tall={tall} height={height} side={way.side} /> : null}
      {track && arrival === 'plane' ? <Passing track={track} total={total} way={way} clock={clock} cell={cell} tall={tall} height={height} /> : null}
      <Animated.View style={[styles.body, { width, height, left: (cell - width) / 2, top: tall - height }, body]}>
        <Animated.View style={[styles.soft, soft]}>
          <View style={[styles.fill, flip || (runs && way.side === -1) ? styles.flip : null]}>
            {art ? <Poses art={art} poses={poses} clock={clock} tall={unit} width={width} height={height} moving={!done} onLoad={onLoad} /> : poses && !done && avatar ? null : drawing}
            {avatar && poses && !done && track ? <Moves recipe={avatar.recipe} poses={poses} clock={clock} course={course} total={total} width={width} height={height}>{drawing}</Moves> : null}
          </View>
        </Animated.View>
      </Animated.View>
      {track && trunk ? <Trunk clock={clock} total={total} cell={cell} tall={tall} height={height} /> : null}
      {track ? <Dust clock={clock} at={across(track, way, way.lands) * height} from={way.lands / total} span={420 / total} cell={cell} tall={tall} width={width} /> : null}
      {/* Son nom vient avec lui, pas avant. */}
      <Animated.View entering={arrival ? FadeIn.delay(way.lands ? 420 : 120).duration(motion.slow) : undefined} style={styles.over}>
        {children}
      </Animated.View>
    </Animated.View>
  );
}

interface PropProps {
  track: ArrivalTrack;
  /** Durée de l'horloge, salut compris. */
  total: number;
  clock: SharedValue<number>;
  cell: number;
  tall: number;
  height: number;
  side: number;
}

/** La toile du parachute : elle se balance, puis le vent l'emporte. */
function Canopy({ track, total, clock, cell, tall, height, side }: PropProps) {
  const width = height * 1.05;
  const { ms: course, canopy } = track;
  const style = useAnimatedStyle(() => {
    if (!canopy || clock.get() >= 1) return { opacity: 0 };
    const ms = clock.get() * total;
    return {
      opacity: Math.min(1, (course * 0.86 - ms) / 260),
      transform: [{ translateX: sample(canopy.x, ms, course) * height * side }, { translateY: -sample(canopy.y, ms, course) * height }, { rotate: `${sample(canopy.turn, ms, course) * side * 0.6}rad` }],
    };
  });
  return (
    <Animated.View style={[styles.prop, { width, height: width / PARACHUTE_PICTURE.ratio, left: (cell - width) / 2, top: tall - width * 0.32 }, style]}>
      <Image source={PARACHUTE_PICTURE.source} style={styles.fill} resizeMode="contain" fadeDuration={0} />
    </Animated.View>
  );
}

/** L'avion en papier sur lequel il arrive debout : il saute, l'avion continue tout droit. */
function Passing({ track, total, way, clock, cell, tall, height }: Omit<PropProps, 'side'> & { way: Entrance }) {
  const size = height * 1.15;
  const top = (track.y[0] ?? 0) * way.lift;
  const pace = across(track, way, 100) - across(track, way, 0);
  const style = useAnimatedStyle(() => {
    const ms = clock.get() * total;
    return {
      opacity: Math.max(0, Math.min(1, (1100 - ms) / 250)),
      transform: [{ translateX: (across(track, way, 0) + (pace * ms) / 100) * height }, { translateY: -(top + 0.1 * (ms / 1000)) * height }, { scaleX: way.side }],
    };
  });
  return (
    <Animated.View style={[styles.prop, { width: size, left: (cell - size) / 2, top: tall - size * 0.5 }, style]}>
      <PaperPlane size={size} color={brand.colors.sable} />
    </Animated.View>
  );
}

/** La valise d'où il jaillit : elle gonfle, il sort, elle s'efface. */
function Trunk({ clock, total, cell, tall, height }: { clock: SharedValue<number>; total: number; cell: number; tall: number; height: number }) {
  const width = Math.max(height * 0.62, 34);
  const style = useAnimatedStyle(() => {
    const ms = clock.get() * total;
    const shake = ms < 420 ? Math.sin(ms / 28) * 0.05 * (1 - ms / 420) : 0;
    return {
      opacity: Math.max(0, Math.min(1, (760 - ms) / 200)),
      transform: [{ rotate: `${shake}rad` }, { scaleX: 1 + 0.1 * Math.sin(Math.min(1, ms / 260) * Math.PI) }, { scaleY: 1 - 0.14 * Math.sin(Math.min(1, ms / 260) * Math.PI) }],
    };
  });
  return (
    <Animated.View style={[styles.prop, styles.soft, { width, height: width * 0.88, left: (cell - width) / 2, top: tall - width * 0.86 }, style]}>
      <Image source={STICKER_PICTURES.trunk} style={styles.fill} resizeMode="contain" fadeDuration={0} />
    </Animated.View>
  );
}

/** Un peu de poussière sous les pieds, au moment où il touche le sol. */
function Dust({ clock, at, from, span, cell, tall, width }: { clock: SharedValue<number>; at: number; from: number; span: number; cell: number; tall: number; width: number }) {
  const style = useAnimatedStyle(() => {
    const p = (clock.get() - from) / span;
    const on = p > 0 && p < 1;
    return { opacity: on ? 0.75 * (1 - p) : 0, transform: [{ translateX: at }, { scaleX: on ? 0.5 + 0.9 * p : 1 }, { scaleY: on ? 0.6 + 0.6 * p : 1 }] };
  });
  const spread = width * 1.7;
  return (
    <Animated.View style={[styles.prop, { width: spread, left: (cell - spread) / 2, top: tall - spread * 0.16 }, style]}>
      <Svg width={spread} height={spread * 0.24} viewBox="0 0 100 24">
        <Path d="M2 20 a7 7 0 0 1 9 -7 a8 8 0 0 1 14 0 a6 6 0 0 1 7 7 Z M98 20 a7 7 0 0 0 -9 -7 a8 8 0 0 0 -14 0 a6 6 0 0 0 -7 7 Z" fill={brand.people.khaki} />
      </Svg>
    </Animated.View>
  );
}

interface PosesProps {
  art: GangPicture;
  /** La pose à chaque image du mouvement ; `null` : il est déjà là. */
  poses: readonly number[] | null;
  clock: SharedValue<number>;
  tall: number;
  width: number;
  height: number;
  moving: boolean;
  onLoad: () => void;
}

/** Ses poses l'une sur l'autre, pieds au même endroit : une seule se voit à la fois. */
function Poses({ art, poses, clock, tall, width, height, moving, onLoad }: PosesProps) {
  const { stand, jump, land } = POSE;
  const both = poses !== null && moving;
  const seen = both ? { clock, poses: poses.map((pose) => ((pose === land && !art.land) || (pose === jump && !art.jump) ? stand : pose)) } : null;
  return (
    <>
      <Pose art={{ ...art, shift: 0 }} pose={stand} {...{ seen, tall, width, height, onLoad }} />
      {both && art.jump ? <Pose art={art.jump} pose={jump} {...{ seen, tall, width, height, onLoad }} /> : null}
      {both && art.land ? <Pose art={art.land} pose={land} {...{ seen, tall, width, height, onLoad }} /> : null}
    </>
  );
}

interface PoseProps extends Pick<PosesProps, 'tall' | 'width' | 'onLoad'> {
  art: GangPose;
  pose: number;
  seen: { clock: SharedValue<number>; poses: readonly number[] } | null;
  height: number;
}

function Pose({ art, pose, seen, tall, width, height, onLoad }: PoseProps) {
  const high = pose === POSE.stand ? height : art.tall * tall;
  const wide = high * art.ratio;
  const style = useAnimatedStyle(() => {
    if (!seen) return { opacity: pose === 0 ? 1 : 0 };
    const now = seen.clock.get();
    // À l'arrivée, toujours debout, même si les images de l'entrée sont déjà rangées.
    return { opacity: (now >= 1 ? 0 : seen.poses[Math.floor(now * (seen.poses.length - 1))]) === pose ? 1 : 0 };
  });
  return (
    <Animated.View style={[styles.pose, { width: wide, height: high, left: (width - wide) / 2 - (art.shift ?? 0) * tall }, style]}>
      <Image source={art.source} style={styles.fill} resizeMode="contain" fadeDuration={0} onLoad={onLoad} />
    </Animated.View>
  );
}

interface MovesProps {
  recipe: string;
  poses: readonly number[];
  clock: SharedValue<number>;
  /** Durée du mouvement, puis de l'horloge entière (le salut en plus). */
  course: number;
  total: number;
  width: number;
  height: number;
  /** Lui, debout, comme il restera. */
  children: ReactNode;
}

/** Un avatar qui arrive : ses gestes, dessinés pour lui, l'un après l'autre ; à la fin, il ne reste que sa pose à lui. */
function Moves({ recipe, poses, clock, course, total, width, height, children }: MovesProps) {
  const stand = useAnimatedStyle(() => {
    const ms = clock.get() * total;
    return { opacity: ms >= total - SETTLE_MS || poses[Math.min(poses.length - 1, Math.floor((ms / course) * (poses.length - 1)))] === 0 ? 1 : 0 };
  });
  const own = moveOf(recipe, 'stand');
  if (!own) return children;
  // Seulement les gestes de cette entrée-là.
  return (
    <>
      <Animated.View style={[styles.pose, { width, height, left: 0 }, stand]}>{children}</Animated.View>
      {[...new Set(poses)].map((pose) => (ACTS[pose] ? <Move key={pose} act={ACTS[pose]} unit={height / own.view[3]} {...{ recipe, pose, poses, clock, course, total, width }} /> : null))}
    </>
  );
}

function Move({ recipe, act, pose, poses, clock, course, total, width, unit }: Omit<MovesProps, 'children' | 'height'> & { act: AvatarAct; pose: number; unit: number }) {
  const style = useAnimatedStyle(() => {
    const ms = clock.get() * total;
    const now = poses[Math.min(poses.length - 1, Math.floor((ms / course) * (poses.length - 1)))];
    return { opacity: now === pose ? Math.max(0, Math.min(1, (total - ms) / SETTLE_MS)) : 0 };
  });
  const drawing = moveOf(recipe, act);
  if (!drawing) return null;
  const wide = drawing.view[2] * unit;
  const high = drawing.view[3] * unit;
  return (
    <Animated.View style={[styles.pose, { width: wide, height: high, left: (width - wide) / 2 }, style]}>
      <AvatarPicture drawing={drawing} width={wide} height={high} />
    </Animated.View>
  );
}

/** Dans un navigateur, les images du prochain venu se chargent d'avance : il entre dès qu'on touche « + ». */
export function Waiting({ pictures }: { pictures: readonly GangPicture[] }) {
  return (
    <View style={styles.waiting} aria-hidden>
      {pictures.flatMap((art) => [art, art.jump, art.land].map((pose, index) => (pose ? <Image key={`${art.tall}-${art.ratio}-${index}`} source={pose.source} style={styles.dot} fadeDuration={0} /> : null)))}
    </View>
  );
}

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, top: 0 },
  shade: { position: 'absolute', height: 10, borderRadius: 5, backgroundColor: brand.colors.nuit },
  body: { position: 'absolute' },
  over: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, pointerEvents: 'box-none' },
  // Tout se tasse et s'étire depuis les pieds.
  soft: { flex: 1, transformOrigin: 'bottom' },
  prop: { position: 'absolute', pointerEvents: 'none' },
  fill: { width: '100%', height: '100%' },
  pose: { position: 'absolute', bottom: 0 },
  waiting: { position: 'absolute', opacity: 0, pointerEvents: 'none' },
  dot: { position: 'absolute', width: 1, height: 1 },
  flip: { transform: [{ scaleX: -1 }] },
});
