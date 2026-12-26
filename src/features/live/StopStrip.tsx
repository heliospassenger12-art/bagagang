import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { linesHere, type LiveLine, type LivePlan, type LiveWay } from '@/domain/liveTransit';
import { t } from '@/i18n';
import { PressableScale, Text, useTheme } from '@/ui';

import { LineBadge } from './LineBadge';
import { lineTitle } from './liveDisplay';

/** Largeur d'un arrêt sur le ruban, et hauteur du rail. */
const STEP = 88;
const RAIL = 30;
/** Correspondances montrées sous un arrêt ; au-delà : « +2 ». */
const MOST = 3;
/** Au-delà, un mot ne tient plus sur une ligne (« Friedrichstraße ») : il s'écrit plus petit plutôt que d'être coupé. */
const LONG_WORD = 12;
const isLong = (name: string) => name.split(/[\s-]+/).some((word) => word.length > LONG_WORD);

interface StopStripProps {
  plan: LivePlan;
  line: LiveLine;
  way: LiveWay;
  /** L'arrêt choisi : son numéro dans le plan. */
  chosen: number | null;
  onStop: (index: number) => void;
}

/** La ligne à plat : ses arrêts à la suite et leurs correspondances. Toucher un arrêt y emmène la carte. */
export function StopStrip({ plan, line, way, chosen, onStop }: StopStripProps) {
  const { colors, spacing } = useTheme();
  const still = useReducedMotion();
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const stops = useMemo(
    () => way.stops.map((index) => ({ stop: plan.stops[index], changes: linesHere(plan, index).filter((one) => one !== line) })),
    [plan, line, way],
  );
  const place = chosen === null ? -1 : way.stops.indexOf(chosen);

  // L'arrêt choisi (touché sur la carte, le plus souvent) vient au milieu du ruban.
  useEffect(() => {
    if (width > 0 && place >= 0) scroller.current?.scrollTo({ x: Math.max(0, place * STEP + STEP / 2 - width / 2), animated: !still });
  }, [place, width, still]);

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.still, { marginHorizontal: -spacing.md }]}
      testID="plan-strip">
      <View style={{ width: stops.length * STEP }}>
        <View style={[styles.rail, { left: STEP / 2, right: STEP / 2, backgroundColor: line.color }]} />
        <View style={styles.row}>
          {stops.map(({ stop, changes }, i) => {
            const here = i === place;
            const names = changes.map((one) => lineTitle(plan, one)).join(', ');
            return (
              <PressableScale
                key={`${i}-${stop.index}`}
                onPress={() => onStop(stop.index)}
                haptic="selection"
                scaleTo={0.94}
                accessibilityRole="button"
                accessibilityState={{ selected: here }}
                accessibilityLabel={[t('linePlan.stopA11y', { name: stop.name }), names && t('linePlan.changes', { names })].filter(Boolean).join('. ')}
                style={styles.stop}
                testID={`plan-strip-${i}`}>
                <View style={styles.spot}>
                  <View style={[here ? styles.here : styles.dot, { backgroundColor: here ? colors.accent : colors.surface, borderColor: here ? colors.surface : line.color }]} />
                </View>
                <Text variant="caption" weight={here ? 'semibold' : 'regular'} tone={here ? 'accent' : 'default'} align="center" numberOfLines={2} maxFontSizeMultiplier={1.2} style={[styles.name, isLong(stop.name) && styles.small]}>
                  {stop.name}
                </Text>
                <View style={styles.changes}>
                  {changes.slice(0, MOST).map((one) =>
                    one.name.length > 3 ? <View key={one.id} style={[styles.speck, { backgroundColor: one.color }]} /> : <LineBadge key={one.id} line={one} size="xs" />,
                  )}
                  {changes.length > MOST ? (
                    <Text variant="caption" tone="tertiary" maxFontSizeMultiplier={1}>
                      {`+${changes.length - MOST}`}
                    </Text>
                  ) : null}
                </View>
              </PressableScale>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  still: { flexGrow: 0 },
  row: { flexDirection: 'row' },
  stop: { width: STEP, paddingHorizontal: 2, paddingBottom: 2 },
  spot: { height: RAIL, alignItems: 'center', justifyContent: 'center' },
  rail: { position: 'absolute', top: RAIL / 2 - 3, height: 6, borderRadius: 3 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 3 },
  here: { width: 22, height: 22, borderRadius: 11, borderWidth: 4 },
  name: { minHeight: 32 },
  small: { fontSize: 10 },
  changes: { height: 20, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 3 },
  speck: { width: 10, height: 10, borderRadius: 5 },
});
