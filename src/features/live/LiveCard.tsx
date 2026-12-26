import { LinearGradient } from 'expo-linear-gradient';
import { Image, StyleSheet, View } from 'react-native';

import type { LiveNetwork } from '@/data/transport/liveNetworks';
import { t } from '@/i18n';
import { Icon, PressableScale, Text, useTheme } from '@/ui';

import { LiveDot } from './LiveDot';
import { NetworkPicture } from './NetworkPicture';
import { useCityPlan, useWatching } from './useLiveTransit';

const HEIGHT = 178;
/** Les villes dont on a une image, tirée de notre propre carte (`scripts/earth/affiches.cjs`). */
const PICTURES: Partial<Record<string, { light: number; dark: number }>> = {
  bordeaux: { light: require('@/assets/images/earth/direct-jour.webp'), dark: require('@/assets/images/earth/direct-nuit.webp') },
};

/** Sans image de la ville : son vrai réseau, dessiné par l'app. */
function DrawnNetwork({ network }: { network: LiveNetwork }) {
  const { watching } = useWatching();
  const { plan } = useCityPlan(network, watching);
  return <NetworkPicture network={network} plan={plan} height={HEIGHT} />;
}

/** L'entrée de « En direct » : la ville en 3D ou son réseau, son nom, et ce qu'on y voit. */
export function LiveCard({ network, onPress }: { network: LiveNetwork; onPress: () => void }) {
  const { colors, dark, radius, spacing } = useTheme();
  const { city } = network;
  const pictures = PICTURES[network.id];
  return (
    <PressableScale
      onPress={onPress}
      haptic="selection"
      accessibilityRole="button"
      accessibilityLabel={t('live.entryA11y', { city })}
      style={[styles.card, { borderRadius: radius.lg, backgroundColor: colors.surfaceAlt }]}
      testID="live-card">
      {pictures ? <Image source={dark ? pictures.dark : pictures.light} resizeMode="cover" style={styles.image} accessible={false} /> : <DrawnNetwork network={network} />}
      <LinearGradient colors={['transparent', colors.overlay]} locations={[0.3, 1]} style={StyleSheet.absoluteFill} />
      <Text variant="caption" style={[styles.credit, { color: colors.onMedia, backgroundColor: colors.overlay, borderRadius: radius.sm }]} maxFontSizeMultiplier={1}>
        {pictures ? t('live.pictureCredit') : network.credit}
      </Text>
      <View style={[styles.row, { gap: spacing.md, padding: spacing.md }]}>
        <View style={styles.flex}>
          <Text variant="title2" style={{ color: colors.onMedia }}>
            {t('live.cityTitle', { city })}
          </Text>
          <View style={[styles.row, { gap: 6 }]}>
            <LiveDot beating />
            <Text variant="footnote" weight="medium" style={{ color: colors.onMedia }} numberOfLines={1}>
              {t('live.entryHint')}
            </Text>
          </View>
        </View>
        <Icon name="arrow-forward-circle" size={34} color={colors.onMedia} />
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { height: HEIGHT, overflow: 'hidden', justifyContent: 'flex-end' },
  image: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  credit: { position: 'absolute', right: 8, top: 8, paddingHorizontal: 6, paddingVertical: 1, fontSize: 9, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
