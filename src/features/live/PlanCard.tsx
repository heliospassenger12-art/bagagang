import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import type { PlanNetwork } from '@/data/transport/planNetworks';
import { kindsOf } from '@/domain/liveTransit';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';
import { earthColors } from '@/ui/earthColors';

import { kindsLabel } from './liveDisplay';
import { networkArt } from './networkArt';
import { useCityPlan, useWatching } from './useLiveTransit';

const HEIGHT = 178;
/** Traits superposés, du halo au cœur : [largeur, transparence]. */
const NEON = [[11, 0.16], [6, 0.32], [2.6, 1]] as const;

/** L'entrée du « Plan des lignes » : le vrai réseau de la ville, dessiné par l'app. `fallback` tant qu'il n'est pas là. */
export function PlanCard({ network, fallback, onPress }: { network: PlanNetwork; fallback: ReactNode; onPress: () => void }) {
  const { colors, dark, radius, spacing } = useTheme();
  const { watching } = useWatching();
  const { plan } = useCityPlan(network, watching);
  const [width, setWidth] = useState(0);
  const { center, city } = network;
  const lines = useMemo(() => (plan ? networkArt(plan, [center.longitude, center.latitude], width, HEIGHT) : []), [plan, center, width]);
  const palette = earthColors[dark ? 'night' : 'day'];
  if (!plan) return fallback;
  return (
    <PressableScale
      onPress={onPress}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={t('linePlan.entryA11y', { city })}
      style={[styles.card, { borderRadius: radius.lg, backgroundColor: palette.ground }]}
      testID="plan-card">
      <View style={StyleSheet.absoluteFill} onLayout={({ nativeEvent }) => setWidth(Math.round(nativeEvent.layout.width))} pointerEvents="none" accessible={false}>
        <Svg width={width} height={HEIGHT}>
          {dark
            ? NEON.flatMap(([wide, opacity]) => lines.map((line) => <Polyline key={`${wide}/${line.id}`} points={line.points} fill="none" stroke={line.color} strokeWidth={wide} strokeOpacity={opacity} strokeLinejoin="round" strokeLinecap="round" />))
            : [palette.road, null].flatMap((edge) => lines.map((line) => <Polyline key={`${edge ?? ''}/${line.id}`} points={line.points} fill="none" stroke={edge ?? line.color} strokeWidth={edge ? 6 : 3.2} strokeLinejoin="round" strokeLinecap="round" />))}
        </Svg>
        {/* Au loin, les lignes se perdent dans le ciel. */}
        <LinearGradient colors={[palette.ground, 'transparent']} style={styles.sky} />
      </View>
      <LinearGradient colors={['transparent', colors.overlay]} locations={[0.42, 1]} style={StyleSheet.absoluteFill} />
      <Text variant="caption" style={[styles.credit, { color: colors.onMedia, backgroundColor: colors.overlay, borderRadius: radius.sm }]} maxFontSizeMultiplier={1}>
        {t('linePlan.credit')}
      </Text>
      <View style={[styles.row, { gap: spacing.md, padding: spacing.md }]}>
        <View style={styles.flex}>
          <Text variant="title2" style={{ color: colors.onMedia }} accessibilityRole="header" testID="transport-city-title">
            {city}
          </Text>
          <Text variant="footnote" weight="medium" style={{ color: colors.onMedia }} numberOfLines={1}>
            {t('linePlan.entryHint', { kinds: kindsLabel(kindsOf(plan).filter((kind) => kind !== 'bus').slice(0, 3)) })}
          </Text>
        </View>
        <Icon name="arrow-forward-circle" size={34} color={colors.onMedia} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { height: HEIGHT, overflow: 'hidden', justifyContent: 'flex-end' },
  sky: { position: 'absolute', left: 0, right: 0, top: 0, height: 46 },
  credit: { position: 'absolute', right: 8, top: 8, paddingHorizontal: 6, paddingVertical: 1, fontSize: 9, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
