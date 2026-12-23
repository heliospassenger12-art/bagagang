import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View, type ViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { t } from '@/i18n';
import { BrandTitle, PressableScale, Text, useSafeInsets, useTheme, Wordmark } from '@/ui';
import { brand } from '@/ui/brand';

import { flightEase, flightThread, planFlight, timeAt, type Flight, type Point } from './flightPath';
import { FlyingPlane } from './FlyingPlane';
import { Scene, SCENE, SCENE_MS } from './Scenes';
import { START_WAYS, type StartWay } from './startPaths';
import { openStartVeil } from './veilStore';

/**
 * Première ouverture, après le prénom : trois grandes cartes pour commencer, et le tutoriel, discret, dessous.
 *
 * Un seul mouvement : l'avion en papier quitte le titre et relie les cartes par son fil pointillé, comme un itinéraire.
 * Chaque scène se réveille à son passage, puis il se pose à côté du tutoriel. Les textes ne bougent jamais et tout se
 * touche dès la première image.
 *
 *   Élément            Rôle      Début               Durée     Lien
 *   Avion              principal 0                   1,65 s    mène tout le reste
 *   Fil pointillé      soutien   0                   1,65 s    se découvre à la position de l'avion
 *   Valise, billets,   soutien   passage de l'avion  0,76 s    chacune son geste (`Scenes`), en chevauchement
 *   globe
 *   Avion posé         principal fin du vol          —         à côté du lien du tutoriel, puis plus rien ne bouge
 *   Cartes, textes     fixes     —                   —         on les lit
 */
const FLIGHT_MS = 1650;
const CARD_HEIGHT = 132;
const PLANE = 30;
const TUTORIAL_GAP = 8;
/** L'avion part du bout du titre, au-dessus des cartes. */
const TAKEOFF_Y = -78;
const PARKED_ANGLE = -24;

export interface StartChoiceProps {
  /** Prénom, s'il a été donné. */
  name: string | null;
  onChoose: (way: StartWay) => void;
  onTutorial: () => void;
  /** « Plus tard » : l'accueil, sans rien commencer. */
  onLater: () => void;
}

export function StartChoice({ name, onChoose, onTutorial, onLater }: StartChoiceProps) {
  const { colors, spacing } = useTheme();
  const insets = useSafeInsets();
  const reduced = useReducedMotion();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // Petit écran : cartes plus serrées, le lien du tutoriel reste visible sans défiler.
  const gap = windowHeight < 760 ? 14 : 26;
  const width = windowWidth - spacing.lg * 2;
  const edge = Math.min(gap, spacing.lg);
  // Les cartes grandissent avec la taille du texte : le trajet se recalcule sur leurs vraies hauteurs.
  const [heights, setHeights] = useState<readonly number[]>([CARD_HEIGHT, CARD_HEIGHT, CARD_HEIGHT]);
  const [park, setPark] = useState<Point | null>(null);

  const { flight, tops, wakes } = useMemo(() => {
    const rows = heights.map((_, index) => heights.slice(0, index).reduce((sum, height) => sum + height + gap, 0));
    const left = SCENE.width / 2;
    const right = width - left;
    const middle = (index: number) => (rows[index] as number) + (heights[index] as number) / 2;
    const gutter = (index: number) => (rows[index] as number) + (heights[index] as number) + gap / 2;
    const bottom = rows[2] as number;
    const plan = planFlight([
      { x: width - 12, y: TAKEOFF_Y },
      { x: width * 0.62, y: -26 },
      { x: left, y: middle(0) },
      { x: width * 0.4, y: gutter(0) },
      { x: width * 0.62, y: gutter(0) },
      { x: right, y: middle(1) },
      { x: width * 0.6, y: gutter(1) },
      { x: width * 0.38, y: gutter(1) },
      { x: left, y: middle(2) },
      { x: left + 26, y: bottom + (heights[2] as number) + 6 },
      park ?? { x: left, y: bottom + (heights[2] as number) + 38 },
    ]);
    return { flight: plan, tops: rows, wakes: [2, 5, 8].map((stop) => timeAt((plan.stops[stop] as number) - 0.02) * FLIGHT_MS) };
  }, [gap, heights, park, width]);

  const end = Math.max(FLIGHT_MS, (wakes[2] as number) + SCENE_MS);
  // Une seule horloge pour tout l'écran : rien ne peut se désynchroniser.
  const clock = useSharedValue(reduced ? 10_000 : 0);
  const started = useRef(false);
  const measured = park !== null;
  useEffect(() => {
    if (!measured || started.current || reduced) return;
    started.current = true;
    clock.set(withTiming(end, { duration: end, easing: Easing.linear }));
  }, [clock, end, measured, reduced]);

  const arts = useRef<(ViewInstance | null)[]>([]);
  const chosen = useRef(false);
  const choose = (way: StartWay, index: number) => {
    if (chosen.current) return;
    chosen.current = true;
    const art = arts.current[index];
    if (reduced || !art) {
      onChoose(way);
      return;
    }
    art.measureInWindow((x, y, w, h) => openStartVeil({ way, from: { x, y, width: w, height: h }, onCovered: () => onChoose(way) }));
  };

  const thread = flightThread(flight);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, spacing.md) }}
      showsVerticalScrollIndicator={false}
      testID="onboarding-choice">
      <View style={[styles.hero, { paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.xl, paddingBottom: spacing.lg }]}>
        <View style={styles.above} />
        <View style={styles.bar}>
          <Wordmark size={24} onDark />
          <PressableScale onPress={onLater} accessibilityRole="button" style={styles.later} testID="onboarding-later">
            <Text variant="callout" weight="semibold" style={{ color: brand.colors.sable }}>
              {t('onboarding.later')}
            </Text>
          </PressableScale>
        </View>
        <Text variant="callout" weight="medium" style={{ color: brand.colors.sable, marginTop: spacing.xs }}>
          {name ? t('onboarding.welcomeName', { name }) : t('onboarding.welcome')}
        </Text>
        <BrandTitle size={28} color={brand.colors.sable} style={styles.title}>
          {t('onboarding.choiceTitle')}
        </BrandTitle>
      </View>
      <View style={{ marginHorizontal: spacing.lg, marginTop: edge }}>
        {/* Le fil, sous les cartes : visible dans le bandeau et entre elles, jamais sur un texte. */}
        <Thread path={thread} flight={flight} clock={clock} width={width} top={-edge - 76} height={76} way="left" color={brand.colors.sable} />
        <Thread path={thread} flight={flight} clock={clock} width={width} top={(tops[1] as number) - gap} height={gap} way="right" after={wakes[0] as number} color={colors.primary} />
        <Thread path={thread} flight={flight} clock={clock} width={width} top={(tops[2] as number) - gap} height={gap} way="left" after={wakes[1] as number} color={colors.primary} />
        <View style={{ gap }}>
          {START_WAYS.map((way, index) => (
            <WayCard
              key={way}
              way={way}
              clock={clock}
              wake={wakes[index] as number}
              flipped={index === 1}
              onPress={() => choose(way, index)}
              artRef={(view) => {
                arts.current[index] = view;
              }}
              onHeight={(height) => setHeights((now) => (Math.abs((now[index] as number) - height) < 1 ? now : now.map((old, i) => (i === index ? height : old))))}
            />
          ))}
        </View>
        <PressableScale onPress={onTutorial} accessibilityRole="button" style={styles.tutorial} testID="onboarding-tutorial">
          <View
            style={styles.tutorialRow}
            onLayout={({ nativeEvent: { layout } }) => {
              const spot = { x: layout.x + PLANE / 2, y: (tops[2] as number) + (heights[2] as number) + TUTORIAL_GAP + layout.y + layout.height / 2 };
              setPark((now) => (now && Math.abs(now.x - spot.x) < 1 && Math.abs(now.y - spot.y) < 1 ? now : spot));
            }}>
            <View style={{ width: PLANE + 8 }} />
            <Text variant="callout" weight="semibold" tone="primary">
              {t('onboarding.tutorial')}
            </Text>
          </View>
        </PressableScale>
        <Plane flight={flight} clock={clock} />
      </View>
    </ScrollView>
  );
}

function WayCard({ way, clock, wake, flipped, onPress, artRef, onHeight }: {
  way: StartWay;
  clock: SharedValue<number>;
  wake: number;
  /** Une carte sur deux a son image à droite : le fil passe de l'une à l'autre. */
  flipped: boolean;
  onPress: () => void;
  artRef: (view: ViewInstance | null) => void;
  onHeight: (height: number) => void;
}) {
  const { colors, spacing, radius, shadow } = useTheme();
  const local = useDerivedValue(() => clock.get() - wake);
  return (
    <PressableScale
      onPress={onPress}
      onLayout={({ nativeEvent }) => onHeight(nativeEvent.layout.height)}
      haptic="light"
      accessibilityRole="button"
      accessibilityLabel={`${t(`onboarding.ways.${way}.title`)}. ${t(`onboarding.ways.${way}.hint`)}`}
      style={[styles.card, shadow.md, { flexDirection: flipped ? 'row-reverse' : 'row', borderRadius: radius.xl, backgroundColor: colors.surface }]}
      testID={`onboarding-${way}`}>
      <View
        ref={artRef}
        collapsable={false}
        style={[
          styles.art,
          { backgroundColor: way === 'organize' ? brand.colors.creme : way === 'import' ? brand.colors.lagon : brand.colors.nuit },
          flipped ? { borderTopRightRadius: radius.xl, borderBottomRightRadius: radius.xl } : { borderTopLeftRadius: radius.xl, borderBottomLeftRadius: radius.xl },
        ]}>
        <Scene way={way} clock={local} />
      </View>
      <View style={[styles.text, { padding: spacing.lg, gap: spacing.xs }]}>
        <Text variant="headline">{t(`onboarding.ways.${way}.title`)}</Text>
        <Text variant="footnote" tone="secondary">
          {t(`onboarding.ways.${way}.hint`)}
        </Text>
      </View>
    </PressableScale>
  );
}

/** Où en est l'avion à cet instant : rang (à virgule) dans les points du trajet. */
function rankAt(clock: number, last: number) {
  'worklet';
  return flightEase(clock / FLIGHT_MS) * last;
}

function lerpAt(values: readonly number[], rank: number) {
  'worklet';
  const low = Math.floor(rank);
  const high = Math.min(values.length - 1, low + 1);
  const a = values[low] as number;
  return a + ((values[high] as number) - a) * (rank - low);
}

/**
 * Un tronçon du fil. Il est dessiné en entier et se découvre au rythme de l'avion : un cache glisse d'un côté, le dessin
 * de l'autre (deux déplacements, rien à redessiner).
 */
function Thread({ path, flight, clock, width, top, height, way, after = 0, color }: {
  path: string;
  flight: Flight;
  clock: SharedValue<number>;
  width: number;
  top: number;
  height: number;
  way: 'left' | 'right';
  after?: number;
  color: string;
}) {
  const { xs } = flight;
  const hidden = useDerivedValue(() => {
    const now = clock.get();
    if (now <= after) return 1;
    if (now >= FLIGHT_MS) return 0;
    const x = lerpAt(xs, rankAt(now, xs.length - 1)) / width;
    // Une fois l'avion reparti dans l'autre sens, le tronçon reste découvert.
    const done = now > after + 560 ? 1 : way === 'right' ? x : 1 - x;
    return 1 - Math.min(1, Math.max(0, done));
  });
  const side = way === 'right' ? -1 : 1;
  const mask = useAnimatedStyle(() => ({ transform: [{ translateX: side * hidden.get() * width }] }));
  const inner = useAnimatedStyle(() => ({ transform: [{ translateX: -side * hidden.get() * width }] }));
  return (
    <View style={{ position: 'absolute', left: 0, top, width, height, overflow: 'hidden' }} pointerEvents="none">
      <Animated.View style={[styles.mask, mask]}>
        <Animated.View style={inner}>
          <Svg width={width} height={height} viewBox={`0 ${top} ${width} ${height}`} accessible={false}>
            <Path d={path} stroke={color} strokeOpacity={0.75} strokeWidth={2.4} strokeDasharray="5 6" strokeLinecap="round" fill="none" />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function Plane({ flight, clock }: { flight: Flight; clock: SharedValue<number> }) {
  const { xs, ys, headings } = flight;
  const style = useAnimatedStyle(() => {
    const rank = rankAt(clock.get(), xs.length - 1);
    const heading = lerpAt(headings, rank);
    // Il se redresse en se posant ; vers la gauche, il bascule sur l'aile plutôt que de voler sur le dos.
    const landing = Math.min(1, Math.max(0, (rank / (xs.length - 1) - 0.93) / 0.07));
    const turns = Math.round(heading / 360) * 360;
    const angle = heading + (turns + PARKED_ANGLE - heading) * landing;
    const flip = Math.max(-1, Math.min(1, Math.cos((angle * Math.PI) / 180) * 3));
    return {
      transform: [
        { translateX: lerpAt(xs, rank) - PLANE / 2 },
        { translateY: lerpAt(ys, rank) - PLANE / 2 },
        { rotate: `${angle}deg` },
        { scaleY: Math.abs(flip) < 0.25 ? (flip < 0 ? -0.25 : 0.25) : flip },
      ],
    };
  });
  return (
    <Animated.View style={[styles.plane, style]} pointerEvents="none" testID="onboarding-plane">
      <FlyingPlane size={PLANE} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: brand.colors.lagon, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 },
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 600, backgroundColor: brand.colors.lagon },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  later: { minHeight: 44, minWidth: 44, justifyContent: 'center' },
  title: { marginTop: 2 },
  card: { minHeight: CARD_HEIGHT },
  art: { width: SCENE.width, overflow: 'hidden', justifyContent: 'center' },
  text: { flex: 1, justifyContent: 'center' },
  mask: { overflow: 'hidden' },
  tutorial: { minHeight: 52, justifyContent: 'center', marginTop: TUTORIAL_GAP },
  tutorialRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center' },
  plane: { position: 'absolute', left: 0, top: 0 },
});
