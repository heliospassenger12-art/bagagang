import { useEffect } from 'react';
import { BackHandler, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import type { TripContext } from '@/data/hooks';
import { countdownLabel } from '@/domain/dates';
import { formatTripDates } from '@/domain/oneWay';
import { isRoadTrip, routeLabel } from '@/domain/roadTrip';
import { t } from '@/i18n';
import { haptics } from '@/services/haptics';
import { brand, BrandTitle, Button, motion, Text, useSafeInsets, useTheme } from '@/ui';

import { PrepSuitcase, STICKER_LANDS_AT } from './PrepSuitcase';
import { usePrepProgress } from './usePrepProgress';

/**
 * Fin de la création : la valise du voyage arrive, étiquette au nom de la destination. Ce qui est déjà fait (le
 * gang, un billet importé) s'y colle tout de suite, d'un seul coup. Une seule fois par voyage ; jamais montré
 * avec « Réduire les animations » (`TripStartScreen`).
 */
export function TripLaunch({ ctx, onDone }: { ctx: TripContext; onDone: () => void }) {
  const { trip } = ctx;
  const { spacing } = useTheme();
  const insets = useSafeInsets();
  const { width, height } = useWindowDimensions();
  const { counts, progress } = usePrepProgress(ctx);
  const road = isRoadTrip(trip.destination);
  const place = routeLabel(trip.destination);
  const bag = Math.min(250, width * 0.62, height * 0.32);

  const arrive = useSharedValue(0);
  const appear = useSharedValue(0);
  useEffect(() => {
    arrive.set(withTiming(1, { duration: 380, easing: motion.easeOut }));
    appear.set(withDelay(STICKER_LANDS_AT - 240, withTiming(1, { duration: motion.slow, easing: motion.easeOut })));
    const timer = setTimeout(() => haptics.success(), STICKER_LANDS_AT);
    return () => clearTimeout(timer);
  }, [arrive, appear]);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      onDone();
      return true;
    });
    return () => listener.remove();
  }, [onDone]);
  const bagStyle = useAnimatedStyle(() => ({ opacity: arrive.get(), transform: [{ translateY: (1 - arrive.get()) * 60 }, { scale: 0.86 + arrive.get() * 0.14 }] }));
  const phraseStyle = useAnimatedStyle(() => ({ opacity: appear.get(), transform: [{ translateY: (1 - appear.get()) * 12 }] }));

  const details = [road ? place : formatTripDates(trip), countdownLabel(trip)].filter(Boolean).join(' · ');
  return (
    <View style={styles.root} testID="trip-launch">
      <View style={[styles.center, { paddingTop: insets.top + spacing.lg, paddingHorizontal: spacing.lg, gap: spacing.xl }]}>
        <Animated.View style={[{ width: bag }, bagStyle]}>
          <PrepSuitcase progress={progress} counts={counts} fresh={progress.done} width={bag} />
          {/* L'étiquette, accrochée à la poignée. Le nom est déjà lu dans la phrase. */}
          <View
            style={[styles.tag, { left: bag * 0.5, top: bag * 0.05, maxWidth: bag * 0.66 }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden>
            <View style={styles.hole} />
            <Text variant="headline" numberOfLines={1} style={styles.tagText}>
              {road ? t('trip.start.roadTag') : place}
            </Text>
          </View>
        </Animated.View>
        <Animated.View style={[styles.phrase, { gap: spacing.xs }, phraseStyle]} accessibilityLiveRegion="polite">
          <BrandTitle size={place.length > 24 && !road ? 26 : 34} color={brand.colors.soleil} style={styles.centered}>
            {road ? t('trip.start.launchedRoad') : t('trip.start.launched', { place: place.length > 60 ? trip.name : place })}
          </BrandTitle>
          <Text variant="callout" align="center" numberOfLines={3} style={styles.light}>
            {details}
          </Text>
        </Animated.View>
      </View>
      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: Math.max(insets.bottom, spacing.lg) }}>
        <Button title={t('trip.prep.seeTrip')} variant="accent" size="lg" fullWidth onPress={onDone} testID="trip-launch-done" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: brand.colors.lagon },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  phrase: { alignSelf: 'stretch', alignItems: 'center' },
  centered: { textAlign: 'center' },
  light: { color: brand.colors.sable },
  tag: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    paddingLeft: 9,
    paddingRight: 14,
    borderRadius: 10,
    backgroundColor: brand.colors.sable,
    transform: [{ rotate: '6deg' }],
  },
  hole: { width: 9, height: 9, borderRadius: 5, backgroundColor: brand.colors.nuit },
  tagText: { color: brand.colors.nuit, flexShrink: 1 },
});
