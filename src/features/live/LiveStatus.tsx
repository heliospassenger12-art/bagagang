import { StyleSheet, View } from 'react-native';

import type { LiveNetwork } from '@/data/transport/liveNetworks';
import { t } from '@/i18n';
import { Button, elevation, Text, useTheme } from '@/ui';

import { LiveDot } from './LiveDot';

interface LiveStatusProps {
  network: LiveNetwork;
  /** Ce que le réseau donne à l'instant : « 52 en route », « Pas de connexion »… */
  status: string;
  live: boolean;
  /** Absent tant que le plan des lignes n'est pas arrivé. */
  onLines?: () => void;
}

/** En haut de la carte : la ville, ce qui y roule, et le bouton des lignes. */
export function LiveStatus({ network, status, live, onLines }: LiveStatusProps) {
  const theme = useTheme();
  const { colors, radius, spacing } = theme;
  // Le réseau n'est nommé que quand il parle : sinon, toute la place va à ce qui ne va pas.
  const line = live ? t('live.network', { status, brand: network.brand }) : status;
  return (
    <View style={[styles.pill, elevation(theme, 'md'), { gap: spacing.sm, backgroundColor: colors.surface, borderRadius: radius.xl, paddingLeft: spacing.lg, paddingRight: spacing.sm }]} testID="live-status">
      <View style={styles.flex} accessible accessibilityRole="header" accessibilityLabel={`${t('live.cityTitle', { city: network.city })}. ${line}`}>
        <Text variant="headline" numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {t('live.cityTitle', { city: network.city })}
        </Text>
        <View style={styles.row}>
          <LiveDot beating={live} />
          <Text variant="caption" weight="medium" tone={live ? 'success' : 'secondary'} numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.flex} testID="live-status-text">
            {line}
          </Text>
        </View>
      </View>
      {onLines ? <Button title={t('live.lines')} icon="git-branch-outline" size="sm" variant="tonal" onPress={onLines} testID="live-lines-open" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  flex: { flex: 1 },
});
