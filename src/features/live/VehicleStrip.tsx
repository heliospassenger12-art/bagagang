import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import type { LineLook, LiveProgress } from '@/domain/liveTransit';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

import { KIND_ICONS } from './liveDisplay';

/** Largeur d'un arrêt sur le ruban, et hauteur du rail. */
const STEP = 82;
const RAIL = 34;
const centre = (place: number) => place * STEP + STEP / 2;

interface VehicleStripProps {
  line: LineLook;
  progress: LiveProgress;
  /** Où est le véhicule entre ses arrêts (3,4 = un peu après le quatrième). */
  place: number;
  /** Temps de son dernier trajet : le dessin avance au même pas que sur la carte. */
  ms: number;
  /** « Mon arrêt » : son numéro dans le plan. */
  mine: number | null;
  onStop: (index: number) => void;
}

/** La ligne à plat : ses arrêts à la suite, le véhicule qui avance entre eux, et le vôtre en orange. */
export function VehicleStrip({ line, progress, place, ms, mine, onStop }: VehicleStripProps) {
  const { colors, spacing } = useTheme();
  const still = useReducedMotion();
  const scroller = useRef<ScrollViewInstance>(null);
  const [width, setWidth] = useState(0);
  const x = useSharedValue(centre(place));
  const { stops, next } = progress;
  const step = Math.max(0, Math.floor(place));

  useEffect(() => {
    x.set(still ? centre(place) : withTiming(centre(place), { duration: Math.min(ms, 14_000), easing: Easing.linear }));
  }, [place, ms, still, x]);

  // Le ruban suit le véhicule d'arrêt en arrêt ; entre deux, on le fait glisser librement.
  const opened = useRef(false);
  useEffect(() => {
    if (width === 0) return;
    scroller.current?.scrollTo({ x: Math.max(0, centre(step) - width * 0.24), animated: opened.current && !still });
    opened.current = true;
  }, [step, width, still]);

  const rider = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() - 15 }] }));
  const done = useAnimatedStyle(() => ({ width: Math.max(0, x.get() - STEP / 2) }));

  return (
    <ScrollView
      ref={scroller}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ marginHorizontal: -spacing.md }}
      testID="live-strip">
      <View style={{ width: stops.length * STEP }}>
        <View style={[styles.rail, { left: STEP / 2, right: STEP / 2, backgroundColor: line.color }]} />
        <Animated.View style={[styles.rail, { left: STEP / 2, backgroundColor: colors.surface, opacity: 0.62 }, done]} />
        <View style={styles.row}>
          {stops.map((stop, i) => {
            const yours = stop.index === mine && i >= next;
            const past = next < 0 || i < next;
            return (
              <PressableScale
                key={`${i}-${stop.index}`}
                onPress={() => onStop(stop.index)}
                disabled={past}
                disabledOpacity={1}
                haptic="selection"
                scaleTo={0.94}
                accessibilityRole="button"
                accessibilityLabel={yours ? t('live.yourStopA11y', { name: stop.name }) : t('live.chooseStopA11y', { name: stop.name })}
                style={styles.stop}
                testID={`live-strip-${i}`}>
                <View style={styles.spot}>
                  <View
                    style={[
                      yours ? styles.yours : styles.dot,
                      { backgroundColor: yours ? colors.accent : colors.surface, borderColor: yours ? colors.surface : line.color, opacity: past ? 0.55 : 1 },
                    ]}
                  />
                </View>
                <Text
                  variant="caption"
                  weight={yours || i === next ? 'semibold' : 'regular'}
                  tone={yours ? 'accent' : past ? 'tertiary' : 'default'}
                  align="center"
                  numberOfLines={2}
                  maxFontSizeMultiplier={1.2}>
                  {stop.name}
                </Text>
              </PressableScale>
            );
          })}
        </View>
        <Animated.View style={[styles.rider, { backgroundColor: line.color, borderColor: colors.surface }, rider]} pointerEvents="none">
          <Icon name={KIND_ICONS[line.kind]} size={16} color={line.textColor} />
        </Animated.View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  stop: { width: STEP, minHeight: 72, paddingHorizontal: 3 },
  spot: { height: RAIL, alignItems: 'center', justifyContent: 'center' },
  rail: { position: 'absolute', top: RAIL / 2 - 3, height: 6, borderRadius: 3 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 3 },
  yours: { width: 22, height: 22, borderRadius: 11, borderWidth: 4 },
  rider: { position: 'absolute', left: 0, top: RAIL / 2 - 15, width: 30, height: 30, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
