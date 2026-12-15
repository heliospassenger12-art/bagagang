import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { useIsOffline } from '@/services/network';
import { Icon, Text, useTheme } from '@/ui';

/** État du réseau en direct. Rassurant dans les deux cas : Escale n'en a pas besoin. */
export function NetworkStatusRow() {
  const { colors, spacing, radius } = useTheme();
  const offline = useIsOffline();
  const title = t(offline ? 'offline.network.offline' : 'offline.network.online');
  const hint = t(offline ? 'offline.network.offlineHint' : 'offline.network.onlineHint');

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${title}. ${hint}`}
      accessibilityLiveRegion="polite"
      testID={offline ? 'network-offline' : 'network-online'}
      style={[
        styles.row,
        {
          gap: spacing.md,
          paddingVertical: spacing.sm,
          paddingHorizontal: spacing.md,
          borderRadius: radius.md,
          backgroundColor: colors.surfaceAlt,
        },
      ]}>
      <Icon name={offline ? 'airplane-outline' : 'wifi-outline'} size={20} tone={offline ? 'warning' : 'success'} />
      <View style={styles.texts}>
        <Text variant="subhead" weight="semibold">
          {title}
        </Text>
        {offline ? (
          <Text variant="footnote" tone="secondary">
            {hint}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  texts: { flex: 1 },
});
