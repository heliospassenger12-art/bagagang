import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { PlanNetwork } from '@/data/transport/planNetworks';
import { kindsOf } from '@/domain/liveTransit';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

import { kindsLabel } from './liveDisplay';
import { NetworkPicture } from './NetworkPicture';
import { useCityPlan, useWatching } from './useLiveTransit';

const HEIGHT = 178;

/** L'entrée du « Plan des lignes » : le vrai réseau de la ville, dessiné par l'app. `fallback` tant qu'il n'est pas là. */
export function PlanCard({ network, fallback, onPress }: { network: PlanNetwork; fallback: ReactNode; onPress: () => void }) {
  const { colors, radius, spacing } = useTheme();
  const { watching } = useWatching();
  const { plan } = useCityPlan(network, watching);
  const { city } = network;
  if (!plan) return fallback;
  return (
    <PressableScale
      onPress={onPress}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={t('linePlan.entryA11y', { city })}
      style={[styles.card, { borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]}
      testID="plan-card">
      <NetworkPicture network={network} plan={plan} height={HEIGHT} />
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
  credit: { position: 'absolute', right: 8, top: 8, paddingHorizontal: 6, paddingVertical: 1, fontSize: 9, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
