import { useEffect } from 'react';
import { StyleSheet, Text as RNText, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { PrepCounts, PrepProgress, PrepStep } from '@/domain/prepThread';
import { t, tn } from '@/i18n';
import { brand, Icon, motion } from '@/ui';

import { bagLabel, prepIcon, STICKER_COLORS } from './prepDisplay';

/** L'autocollant part juste après l'ouverture, se colle, puis le suivant arrive. */
const LAND_DELAY = 350;
const LAND_MS = 340;
const LAND_STEP = 260;

/** Moment (ms) où le premier autocollant touche la valise : la phrase apparaît en même temps. */
export const STICKER_LANDS_AT = LAND_DELAY + LAND_MS;

/** Hauteur de la valise pour une largeur de 1. */
const RATIO = 1.16;
/** Diamètre d'un autocollant et place de chacun (centre), pour une largeur de 1. Ils se chevauchent un peu, exprès. */
const STICKER = 0.31;
const PLACES: Record<PrepStep, { x: number; y: number; tilt: number }> = {
  gang: { x: 0.29, y: 0.34, tilt: -8 },
  bags: { x: 0.7, y: 0.33, tilt: 7 },
  tickets: { x: 0.32, y: 0.63, tilt: 5 },
  lodging: { x: 0.73, y: 0.61, tilt: -6 },
  wishes: { x: 0.28, y: 0.91, tilt: -5 },
  program: { x: 0.69, y: 0.9, tilt: 6 },
};

export interface PrepSuitcaseProps {
  progress: PrepProgress;
  counts: PrepCounts;
  /** Largeur en points. En dessous de 90 : pastilles de couleur sans texte, avec leur petite icône. */
  width: number;
  /** Autocollants qui viennent se coller à l'affichage (les autres sont déjà là). */
  fresh?: readonly PrepStep[];
  /** Couleur de la poignée et des roulettes (à éclaircir sur un fond sombre). */
  ink?: string;
}

/**
 * La valise du voyage, petit récapitulatif : un autocollant par étape faite. Quand tout est réglé, les étapes
 * passées (« Pas besoin ») reçoivent un autocollant en pointillés : la valise est pleine, sans prétendre qu'elles
 * sont faites. Avec « Réduire les animations », les autocollants sont déjà posés.
 */
export function PrepSuitcase({ progress, counts, width, fresh = [], ink = brand.colors.nuit }: PrepSuitcaseProps) {
  const reduced = useReducedMotion();
  const bump = useSharedValue(1);
  const landing = reduced ? 0 : fresh.length;
  useEffect(() => {
    if (landing === 0) return;
    // La valise encaisse le choc quand le premier autocollant se colle.
    bump.set(withDelay(STICKER_LANDS_AT - 40, withSequence(withTiming(0.95, { duration: 90 }), withSpring(1, { damping: 7, stiffness: 240, mass: 0.6 }))));
  }, [bump, landing]);
  const bumpStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.get() }] }));

  // La valise, elle, n'a son autocollant que réellement complétée (choix du propriétaire) : passée, elle n'en a pas.
  const passed = progress.current === null ? progress.skipped.filter((step) => step !== 'bags') : [];
  const shown = [...progress.done, ...passed];
  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel={bagLabel(progress)}
      style={[{ width, height: width * RATIO }, bumpStyle]}
      testID={`prep-bag-${shown.length}`}>
      <Svg width={width} height={width * RATIO} viewBox="0 0 100 116">
        <Path d="M36 18 V9 a6 6 0 0 1 6 -6 h16 a6 6 0 0 1 6 6 V18" stroke={ink} strokeWidth={5.5} strokeLinecap="round" fill="none" />
        <Rect x={2} y={16} width={96} height={92} rx={15} fill={brand.colors.corail} />
        <Rect x={13} y={16} width={5} height={92} fill={brand.colors.nuit} opacity={0.16} />
        <Rect x={82} y={16} width={5} height={92} fill={brand.colors.nuit} opacity={0.16} />
        <Circle cx={22} cy={110} r={5} fill={ink} />
        <Circle cx={78} cy={110} r={5} fill={ink} />
      </Svg>
      {shown.map((step) => (
        <Sticker
          key={step}
          step={step}
          passed={progress.states[step] === 'skipped'}
          count={counts[step]}
          byCar={step === 'tickets' && counts.byCar === true}
          bag={width}
          delay={fresh.includes(step) && !reduced ? LAND_DELAY + fresh.indexOf(step) * LAND_STEP : null}
        />
      ))}
    </Animated.View>
  );
}

/** Un autocollant rond, bord blanc. `delay` : il arrive de plus haut, en grand, et se colle ; `null` : déjà posé. */
function Sticker({ step, passed, count, byCar, bag, delay }: { step: PrepStep; passed: boolean; count: number; byCar: boolean; bag: number; delay: number | null }) {
  const progress = useSharedValue(delay === null ? 1 : 0);
  useEffect(() => {
    if (delay !== null) progress.set(withDelay(delay, withTiming(1, { duration: LAND_MS, easing: motion.easeSheet })));
  }, [delay, progress]);
  const { x, y, tilt } = PLACES[step];
  const style = useAnimatedStyle(() => {
    const left = 1 - progress.get();
    return {
      opacity: Math.min(1, progress.get() * 4),
      transform: [{ translateY: -bag * 0.45 * left }, { rotate: `${tilt + 26 * left}deg` }, { scale: 1 + 1.1 * left }],
    };
  });
  const size = bag * STICKER;
  const palette = STICKER_COLORS[step];
  const big = bag >= 90;
  return (
    <Animated.View
      style={[
        styles.sticker,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          left: bag * x - size / 2,
          top: bag * y - size / 2,
          borderWidth: Math.max(1, bag * 0.013),
          borderColor: brand.colors.sable,
          borderStyle: passed ? 'dashed' : 'solid',
          backgroundColor: passed ? brand.colors.corail : palette.background,
        },
        style,
      ]}>
      {size >= 15 ? <Icon name={byCar ? 'car' : prepIcon(step, !passed)} size={size * (big ? 0.4 : 0.62)} color={passed ? brand.colors.sable : palette.icon} /> : null}
      {big && !passed && size >= 60 ? (
        <RNText allowFontScaling={false} numberOfLines={1} style={[styles.text, { fontSize: size * 0.145, color: palette.text }]}>
          {byCar ? t('trip.prep.byCar.sticker') : tn(`trip.prep.sticker.${step}`, count)}
        </RNText>
      ) : null}
    </Animated.View>
  );
}

/** La valise en petit, à poser dans la carte. */
export function PrepSuitcaseMini(props: Omit<PrepSuitcaseProps, 'width' | 'fresh'>) {
  return (
    <View style={styles.mini}>
      <PrepSuitcase {...props} width={54} />
    </View>
  );
}

const styles = StyleSheet.create({
  sticker: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  text: { fontWeight: '700', marginTop: 1 },
  mini: { minWidth: 44, minHeight: 62, alignItems: 'center', justifyContent: 'center' },
});
