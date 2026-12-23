import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { PREP_STEPS, type PrepProgress, type PrepStep } from '@/domain/prepThread';
import { t } from '@/i18n';
import { a11yState, brand, Icon, motion, PaperPlane, PressableScale, Text, useTheme } from '@/ui';

import { prepIcon, stepName } from './prepDisplay';

const NODE = 34;
const NODE_BIG = 44;
/** Le fil ondule : une étape en bas, la suivante en haut. */
const LOW = 58;
const HIGH = 44;
const HEIGHT = 84;
const PLANE = 26;
/** En dessous (très petit écran), six noms ne tiennent pas : seul celui de l'étape regardée s'affiche. */
const NAMES_MIN_WIDTH = 296;
const centerY = (index: number) => (index % 2 === 0 ? LOW : HIGH);

export interface PrepThreadProps {
  progress: PrepProgress;
  /** Étape regardée (plus grande). */
  selected: PrepStep | null;
  /** Absent : le fil est un simple dessin (moment « étape finie »). */
  onSelect?: (step: PrepStep) => void;
  /** Posé sur le fond Lagon. */
  onDark?: boolean;
}

/** Les six étapes reliées par un fil pointillé, l'avion en papier posé sur l'étape en cours. */
export function PrepThread({ progress, selected, onSelect, onDark = false }: PrepThreadProps) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const column = width / PREP_STEPS.length;
  const centerX = (index: number) => column * (index + 0.5);

  // L'avion : au-dessus et à gauche de l'étape en cours ; tout réglé, il a fini le fil (dernière étape).
  const at = progress.current ? PREP_STEPS.indexOf(progress.current) : PREP_STEPS.length - 1;
  const planeX = Math.max(0, centerX(at) - 37);
  const planeY = centerY(at) - 44;
  const x = useSharedValue(planeX);
  const y = useSharedValue(planeY);
  const placed = useRef(false);
  useEffect(() => {
    if (width === 0) return;
    const config = { duration: placed.current && !reduced ? 450 : 0, easing: motion.easeOut };
    x.set(withTiming(planeX, config));
    y.set(withTiming(planeY, config));
    placed.current = true;
  }, [planeX, planeY, reduced, width, x, y]);
  const planeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: y.get() }] }));

  const wave = PREP_STEPS.slice(1).reduce((path, _step, i) => {
    const middle = column * (i + 1);
    return `${path} C${middle} ${centerY(i)} ${middle} ${centerY(i + 1)} ${centerX(i + 1)} ${centerY(i + 1)}`;
  }, `M${centerX(0)} ${LOW}`);

  const ink = onDark ? brand.colors.sable : colors.text;
  const soft = onDark ? brand.colors.sable : colors.textSecondary;
  const idle = onDark ? brand.colors.lagonDeep : colors.surface;

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} testID="prep-thread">
      {width > 0 ? (
        <Svg width={width} height={HEIGHT} style={styles.wave} accessible={false}>
          <Path d={wave} stroke={onDark ? brand.colors.sable : colors.primary} strokeOpacity={0.45} strokeWidth={2.4} strokeDasharray="5 6" strokeLinecap="round" fill="none" />
        </Svg>
      ) : null}
      <View style={styles.row}>
        {PREP_STEPS.map((step, index) => {
          const state = progress.states[step];
          const isCurrent = progress.current === step;
          const big = selected === step;
          const size = big ? NODE_BIG : NODE;
          const fill = state === 'done' ? brand.colors.soleil : isCurrent ? colors.accent : idle;
          const mark =
            state === 'done'
              ? { name: 'checkmark' as const, color: brand.colors.nuit }
              : state === 'started'
                ? // Commencée : trois points (pas seulement une couleur), et un bord plein.
                  { name: 'ellipsis-horizontal' as const, color: isCurrent ? colors.onAccent : onDark ? soft : colors.primary }
                : state === 'skipped'
                ? { name: 'remove' as const, color: soft }
                : { name: prepIcon(step, isCurrent), color: isCurrent ? colors.onAccent : soft };
          const node = (
            <>
              <View style={{ height: HEIGHT }}>
                <View
                  style={[
                    styles.node,
                    {
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      top: centerY(index) - size / 2,
                      backgroundColor: fill,
                      borderWidth: state === 'done' || isCurrent ? (big && !isCurrent ? 2 : 0) : 2,
                      borderStyle: state === 'skipped' ? 'dashed' : 'solid',
                      borderColor: big ? ink : state === 'started' && !onDark ? colors.primary : onDark ? brand.colors.sable : colors.border,
                    },
                  ]}>
                  <Icon name={mark.name} size={size / 2} color={mark.color} />
                </View>
              </View>
              <View style={styles.labelBox}>
                <Text
                  variant="caption"
                  weight={big ? 'bold' : 'medium'}
                  align="center"
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.15}
                  style={[styles.label, { color: big ? ink : soft }]}>
                  {big || width === 0 || width >= NAMES_MIN_WIDTH ? stepName(step) : ''}
                </Text>
              </View>
            </>
          );
          const label = t('trip.prep.stepA11y', {
            step: stepName(step),
            index: index + 1,
            total: PREP_STEPS.length,
            state: isCurrent && state === 'todo' ? t('trip.prep.current') : t(`trip.prep.state.${state}`),
          });
          return onSelect ? (
            <PressableScale
              key={step}
              onPress={() => onSelect(step)}
              haptic="selection"
              accessibilityRole="button"
              accessibilityLabel={label}
              {...a11yState({ selected: big })}
              style={styles.column}
              testID={`prep-step-${step}`}>
              {node}
            </PressableScale>
          ) : (
            <View key={step} style={styles.column} accessible accessibilityLabel={label}>
              {node}
            </View>
          );
        })}
      </View>
      {width > 0 ? (
        <Animated.View style={[styles.plane, planeStyle]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <PaperPlane size={PLANE} color={onDark ? brand.colors.sable : colors.primary} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wave: { position: 'absolute', top: 0, left: 0 },
  row: { flexDirection: 'row' },
  column: { flex: 1, minWidth: 0 },
  node: { position: 'absolute', alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  // « Programme » est plus large que sa colonne sur un petit iPhone : ses voisins, plus courts, lui laissent la place.
  labelBox: { marginHorizontal: -9 },
  label: { fontSize: 11, lineHeight: 15 },
  plane: { position: 'absolute', top: 0, left: 0, pointerEvents: 'none' },
});
