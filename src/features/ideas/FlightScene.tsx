import { LinearGradient } from 'expo-linear-gradient';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming, ZoomIn, type SharedValue } from 'react-native-reanimated';

import { flagOf } from '@/domain/flag';
import { drawLanding, flightOver, type World } from '@/domain/landing';
import { photoCredit, thumbUrl } from '@/domain/placePhotos';
import { lookOf } from '@/features/inspiration/envieLook';
import { FlyingPlane } from '@/features/start/FlyingPlane';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { a11yState, BrandTitle, Button, GlassButton, Icon, InfoButton, OnBand, PressableScale, RemoteImage, RoundIcon, Text, useBarColor, useSafeInsets } from '@/ui';
import { brand } from '@/ui/brand';

import { ideaInfo } from './ideaDisplay';
import { REACHES, type Reach, type Surprise } from './useLandings';

const FLIGHT_MS = 2300;
const PLANE = 132;
/** On tire l'avion au moins de tant avant de le lâcher ; moins, c'est un simple toucher, qui le lance aussi. */
const PULL = 18;
const DOTS = [1, 2, 3, 4, 5];
const SETTLE = { damping: 13, stiffness: 150, mass: 0.8 } as const;
const CLOUD = brand.packs.gloss;
const SHADE = `${brand.colors.creme}B3`;

interface Panel {
  index: number;
  world: World;
}

export interface FlightSceneProps {
  pool: readonly Surprise[];
  reach: Reach;
  onReach: (reach: Reach) => void;
  /** Toucher la carte d'arrivée : en savoir plus. */
  onMore: (surprise: Surprise) => void;
}

/** Déjà vus depuis l'ouverture de l'app : l'avion va ailleurs. */
const seen = new Set<string>();

/** « Lancez l'avion ! » : on tire l'avion en papier, il traverse des mondes dessinés et se pose sur une destination. */
export function FlightScene({ pool, reach, onReach, onMore }: FlightSceneProps) {
  const { width, height: windowHeight } = useWindowDimensions();
  const insets = useSafeInsets();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const height = Math.round(Math.min(640, Math.max(500, windowHeight * 0.76)));
  const [panels, setPanels] = useState<readonly Panel[]>([{ index: 0, world: 'mer' }]);
  const [phase, setPhase] = useState<'ready' | 'flying' | 'landed'>('ready');
  const [found, setFound] = useState<Surprise | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const here = panels[panels.length - 1]!;
  const look = lookOf((phase === 'flying' ? panels[0]! : here).world);
  useBarColor(focused ? look.sky : null);

  /** Combien d'affiches ont défilé. */
  const strip = useSharedValue(0);
  const bob = useSharedValue(0);
  const flight = useSharedValue(0);
  const perched = useSharedValue(0);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);

  useEffect(() => {
    if (!focused || reduced) return;
    bob.set(withRepeat(withSequence(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) })), -1));
    return () => cancelAnimation(bob);
  }, [bob, focused, reduced]);

  const launch = () => {
    if (phase === 'flying') return;
    const next = drawLanding(pool, seen);
    if (!next) return;
    seen.add(next.id);
    if (seen.size >= pool.length) seen.clear();
    // La photo arrive pendant le vol.
    Image.prefetch(thumbUrl(next.photo, 500))?.catch(() => undefined);
    const route = reduced ? [next.world] : flightOver(here.world, next.world);
    const last = here.index + route.length;
    setPanels([here, ...route.map((world, step) => ({ index: here.index + step + 1, world }))]);
    setPhase('flying');
    haptics.medium();
    dragX.set(withSpring(0, SETTLE));
    dragY.set(withSpring(0, SETTLE));
    perched.set(withTiming(0, { duration: 220 }));
    if (reduced) strip.set(last);
    else {
      strip.set(withTiming(last, { duration: FLIGHT_MS, easing: Easing.bezier(0.5, 0, 0.12, 1) }));
      flight.set(0);
      flight.set(withTiming(1, { duration: FLIGHT_MS, easing: Easing.linear }));
    }
    timer.current = setTimeout(
      () => {
        setPanels([{ index: last, world: next.world }]);
        setFound(next);
        setPhase('landed');
        perched.set(reduced ? 1 : withSpring(1, SETTLE));
        haptics.success();
        AccessibilityInfo.announceForAccessibility(t('ideas.landedA11y', { name: next.name, land: next.land }));
      },
      reduced ? 200 : FLIGHT_MS,
    );
  };

  const pan = usePanGesture({
    enabled: phase === 'ready',
    disableReanimated: true,
    minDistance: 6,
    onUpdate: (event) => {
      // Il résiste, comme retenu par un élastique.
      dragX.set(event.translationX * 0.6);
      dragY.set(event.translationY * 0.6);
    },
    onDeactivate: (event) => {
      if (Math.hypot(event.translationX, event.translationY) > PULL) launch();
      else {
        dragX.set(withSpring(0, SETTLE));
        dragY.set(withSpring(0, SETTLE));
      }
    },
  });

  // La carte occupe le milieu de la scène : l'avion se pose sur son coin.
  const middle = insets.top + 58 + (height - insets.top - 58 - 78) / 2;
  const cardWidth = Math.min(width - 48, 330);
  const cardHeight = height - insets.top - 58 - 78 - 26;
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -strip.get() * width }] }));
  const plane = useAnimatedStyle(() => {
    const air = flight.get();
    const flying = air > 0 && air < 1 ? 1 : 0;
    const down = perched.get();
    const loop = flying * Math.sin(Math.PI * air);
    return {
      transform: [
        { translateX: dragX.get() * (1 - down) + loop * 34 + down * (cardWidth / 2 - 14) },
        { translateY: (dragY.get() + (bob.get() - 0.5) * 16 - loop * 74 + flying * Math.sin(air * Math.PI * 5) * 9) * (1 - down) - down * (cardHeight / 2 - 4) },
        { rotate: `${(-14 - Math.max(-60, Math.min(60, dragY.get())) * 0.45 + flying * (-12 * Math.cos(Math.PI * air) + 10)) * (1 - down) - down * 24}deg` },
        { scale: 1 - down * 0.5 },
      ],
    };
  });
  const wind = useAnimatedStyle(() => ({ opacity: Math.sin(Math.PI * flight.get()) * 0.85, transform: [{ translateX: -flight.get() * 40 }] }));

  return (
    <View style={[styles.scene, { height, backgroundColor: look.sky }]} testID="ideas-flight">
      {focused ? <StatusBar style={look.ink === brand.colors.sable ? 'light' : 'dark'} /> : null}
      <Animated.View style={[StyleSheet.absoluteFill, slide]} pointerEvents="none">
        {panels.map(({ index, world }) => (
          <Poster key={index} world={world} left={index * width} width={width} height={height} sharp={index === here.index || index === panels[0]!.index} />
        ))}
        {/* Après les affiches, donc par-dessus les deux voisines. */}
        {panels.slice(1).map(({ index }) => (
          <Cloud key={index} left={index * width} height={height} />
        ))}
      </Animated.View>

      {phase === 'landed' && found ? (
        <View style={[styles.middle, { top: middle - cardHeight / 2, height: cardHeight }]} pointerEvents="box-none">
          <LandingCard key={found.id} surprise={found} width={cardWidth} still={reduced} onPress={() => onMore(found)} />
        </View>
      ) : null}

      <Animated.View style={[styles.wind, { top: middle - 30, left: width / 2 - PLANE * 1.35 }, wind]} pointerEvents="none">
        {[70, 110, 54].map((long, index) => (
          <View key={long} style={[styles.gust, { width: long, marginLeft: index * 14 }]} />
        ))}
      </Animated.View>
      {phase === 'ready' ? DOTS.map((step) => <Dot key={step} step={step} left={width / 2} top={middle} x={dragX} y={dragY} />) : null}
      <View style={[styles.planeSpot, { top: middle - PLANE / 2, left: width / 2 - PLANE / 2 }]} pointerEvents={phase === 'ready' ? 'auto' : 'none'}>
        <GestureDetector gesture={pan}>
          <Animated.View style={plane} collapsable={false}>
            <PressableScale onPress={launch} accessible={false} importantForAccessibility="no" testID="ideas-plane">
              <FlyingPlane size={PLANE} />
            </PressableScale>
          </Animated.View>
        </GestureDetector>
      </View>

      {phase === 'ready' ? (
        <Animated.View exiting={FadeOut.duration(160)} style={[styles.words, { top: insets.top + 70 }]} pointerEvents="none">
          <BrandTitle size={36} color={look.ink} style={styles.center}>
            {t('ideas.launchTitle')}
          </BrandTitle>
          <Text variant="headline" align="center" style={{ color: look.ink }}>
            {t('ideas.launchHint')}
          </Text>
        </Animated.View>
      ) : null}

      <View style={[styles.bar, { top: insets.top + 8 }]} pointerEvents="box-none">
        <RoundIcon icon="chevron-back" accessibilityLabel={t('common.back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} testID="ideas-back" />
        <View style={styles.reaches} accessibilityRole="radiogroup" accessibilityLabel={t('ideas.reach')}>
          {REACHES.map((one) => (
            <PressableScale key={one} onPress={() => onReach(one)} haptic="selection" accessibilityRole="radio" accessibilityLabel={t(`ideas.reaches.${one}`)} {...a11yState({ checked: one === reach })} style={[styles.reach, one === reach && styles.reachOn, width < 360 && styles.tight]} testID={`ideas-reach-${one}`}>
              <Text variant="footnote" weight="bold" maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ color: one === reach ? brand.colors.sable : brand.colors.nuit }}>
                {t(`ideas.reaches.${one}`)}
              </Text>
            </PressableScale>
          ))}
        </View>
        <OnBand.Provider value>
          <InfoButton title={t('ideas.title')} lines={[t('ideas.infoFlight'), ...ideaInfo()]} testID="ideas-info" />
        </OnBand.Provider>
      </View>

      <View style={styles.bottom} pointerEvents="box-none">
        {phase === 'landed' && found ? (
          <Animated.View entering={reduced ? undefined : FadeIn.delay(180)} style={styles.choices}>
            <GlassButton icon="refresh" label={t('ideas.again')} titled onPress={launch} testID="ideas-again" />
            <View style={styles.flex}>
              <Button title={t('ideas.go')} icon="airplane" variant="accent" size="lg" fullWidth onPress={() => router.push(found.trip)} testID="ideas-go" />
            </View>
          </Animated.View>
        ) : phase === 'ready' ? (
          <Button title={t('ideas.launch')} icon="airplane" variant="accent" size="lg" fullWidth onPress={launch} disabled={pool.length === 0} testID="ideas-launch" />
        ) : null}
      </View>
    </View>
  );
}

/** Un monde. Les affiches qui ne font que passer sont en petit : à cette vitesse, on ne le voit pas. */
function Poster({ world, left, width, height, sharp }: { world: World; left: number; width: number; height: number; sharp: boolean }) {
  const look = lookOf(world);
  return (
    <View style={[styles.poster, { left, width, height, backgroundColor: look.sky }]}>
      <Image source={look.mini} fadeDuration={0} resizeMode="cover" style={styles.fill} accessible={false} />
      {sharp ? <Image source={look.poster} fadeDuration={0} resizeMode="cover" style={styles.fill} accessible={false} /> : null}
    </View>
  );
}

/** Les boules d'un nuage : place en largeur, en hauteur (part de la scène), rayon. */
const PUFFS = [
  [-12, 0.02, 62],
  [26, 0.13, 50],
  [-30, 0.2, 54],
  [14, 0.3, 66],
  [-22, 0.42, 58],
  [30, 0.5, 48],
  [-8, 0.6, 68],
  [28, 0.71, 52],
  [-28, 0.79, 56],
  [10, 0.9, 64],
  [-16, 1, 60],
] as const;

/** D'un monde à l'autre, on traverse un nuage. */
function Cloud({ left, height }: { left: number; height: number }) {
  return (
    <View style={[styles.cloud, { left: left - 150, height }]}>
      <LinearGradient colors={[`${CLOUD}00`, `${CLOUD}CC`, `${CLOUD}00`]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      {/* L'ombre du nuage d'abord, puis ses boules blanches. */}
      {[SHADE, CLOUD].map((color, layer) =>
        PUFFS.map(([x, y, size]) => {
          const r = layer === 0 ? size + 9 : size;
          return <View key={`${layer}-${y}`} style={[styles.puff, { backgroundColor: color, left: 150 + x - r, top: y * height - r, width: r * 2, height: r * 2, borderRadius: r }]} />;
        }),
      )}
    </View>
  );
}

/** Pendant qu'on tire l'avion : où il va partir. */
function Dot({ step, left, top, x, y }: { step: number; left: number; top: number; x: SharedValue<number>; y: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.hypot(x.get(), y.get()) / 40) * (1 - step * 0.13),
    transform: [{ translateX: -x.get() * step * 0.75 }, { translateY: -y.get() * step * 0.75 }, { scale: 1.25 - step * 0.12 }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.dot, { left: left - 6, top: top - 6 }, style]} />;
}

/** La destination trouvée : une carte postale, un peu de travers. */
function LandingCard({ surprise, width, still, onPress }: { surprise: Surprise; width: number; still: boolean; onPress: () => void }) {
  const look = lookOf(surprise.world);
  const flag = surprise.country ? `${flagOf(surprise.country)} ` : '';
  return (
    <Animated.View entering={still ? undefined : ZoomIn.springify().damping(13).stiffness(170)} style={[styles.cardSpot, { width }]}>
      <View style={styles.tilt}>
      <PressableScale
        onPress={onPress}
        disabled={!surprise.more}
        disabledOpacity={1}
        haptic="light"
        scaleTo={0.98}
        accessibilityRole="button"
        accessibilityLabel={`${surprise.name}, ${surprise.land}. ${surprise.line}`}
        accessibilityHint={surprise.more ? t('ideas.more') : undefined}
        style={styles.card}
        testID="ideas-landing">
        <View style={[styles.cardIn, { backgroundColor: look.deep }]}>
          <View style={styles.photo}>
            {/* En attendant la photo, ou sans réseau : le dessin de ce monde, annoncé comme tel. */}
            <Image source={look.poster} resizeMode="cover" fadeDuration={0} style={styles.fill} accessible={false} />
            <View style={styles.drawn}>
              <Text variant="caption" weight="bold" style={{ color: brand.colors.nuit }}>
                {t('ideas.drawn')}
              </Text>
            </View>
            <RemoteImage source={{ uri: thumbUrl(surprise.photo, 500) }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors accessible={false} />
          </View>
          <View style={styles.texts}>
            <Text variant="footnote" weight="bold" numberOfLines={1} style={{ color: look.pop }}>
              {`${flag}${surprise.land}`}
            </Text>
            <View style={styles.nameRow}>
              <View style={styles.flex}>
                <BrandTitle size={25} color={brand.colors.sable} numberOfLines={2}>
                  {surprise.name}
                </BrandTitle>
              </View>
              {surprise.more ? <Icon name="chevron-forward" size={22} color={look.pop} /> : null}
            </View>
            <Text variant="subhead" numberOfLines={2} style={{ color: brand.colors.sable }}>
              {surprise.line}
            </Text>
            <Text variant="caption" numberOfLines={1} style={[styles.credit, { color: brand.colors.sable }]}>
              {t('discover.place.photoCredit', { credit: photoCredit(surprise.photo) })}
            </Text>
          </View>
        </View>
      </PressableScale>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  center: { textAlign: 'center' },
  scene: { overflow: 'hidden', borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  poster: { position: 'absolute', top: 0, overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  cloud: { position: 'absolute', top: 0, width: 300 },
  puff: { position: 'absolute' },
  middle: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  planeSpot: { position: 'absolute', width: PLANE, height: PLANE },
  wind: { position: 'absolute', gap: 15 },
  gust: { height: 5, borderRadius: 3, backgroundColor: brand.colors.sable },
  dot: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: brand.colors.sable },
  words: { position: 'absolute', left: 20, right: 20, gap: 2 },
  bar: { position: 'absolute', left: 14, right: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  reaches: { flexShrink: 1, flexDirection: 'row', height: 46, borderRadius: 23, padding: 1, backgroundColor: `${brand.colors.sable}E0` },
  reach: { minWidth: 44, height: 44, borderRadius: 22, paddingHorizontal: 9, alignItems: 'center', justifyContent: 'center', flexShrink: 1 },
  tight: { paddingHorizontal: 5 },
  reachOn: { backgroundColor: brand.colors.lagon },
  bottom: { position: 'absolute', left: 16, right: 16, bottom: 18 },
  choices: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardSpot: { flex: 1 },
  tilt: { flex: 1, transform: [{ rotate: '-2deg' }] },
  card: { flex: 1, padding: 7, borderRadius: 28, backgroundColor: brand.colors.sable, boxShadow: `0px 12px 26px ${brand.colors.nuit}55` },
  cardIn: { flex: 1, borderRadius: 22, overflow: 'hidden' },
  photo: { flex: 1, minHeight: 90, overflow: 'hidden' },
  drawn: { position: 'absolute', left: 10, top: 10, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 11, backgroundColor: `${brand.colors.sable}E6` },
  texts: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, gap: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  credit: { opacity: 0.72, marginTop: 3 },
});
