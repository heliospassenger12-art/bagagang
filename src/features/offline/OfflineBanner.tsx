import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { t } from '@/i18n';
import { useIsOffline } from '@/services/network';
import { Icon, Text, useTheme } from '@/ui';

export interface OfflineBannerProps {
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/**
 * Bandeau discret « Hors ligne — tout reste accessible ». N'affiche rien tant qu'il y a du réseau
 * (ou tant que le téléphone n'a pas encore dit s'il en a).
 */
export function OfflineBanner({ style, testID = 'offline-banner' }: OfflineBannerProps) {
  const { colors, spacing, radius } = useTheme();
  const offline = useIsOffline();
  if (!offline) return null;

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={t('offline.bannerA11y')}
      accessibilityLiveRegion="polite"
      testID={testID}
      style={[
        styles.base,
        {
          backgroundColor: colors.surfaceAlt,
          borderRadius: radius.md,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.md,
          gap: spacing.sm,
        },
        style,
      ]}>
      <Icon name="cloud-offline-outline" size={18} tone="secondary" />
      <Text variant="footnote" weight="medium" tone="secondary" style={styles.text}>
        {t('offline.banner')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1 },
});
