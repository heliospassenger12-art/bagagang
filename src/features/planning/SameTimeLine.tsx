import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Icon, Text, useTheme } from '@/ui';

/** « En même temps : Train Paris → Lyon ». Un mot, jamais un refus : on peut vouloir les deux. */
export function SameTimeLine({ titles, testID }: { titles: readonly string[]; testID: string }) {
  const { spacing } = useTheme();
  if (titles.length === 0) return null;
  return (
    <View style={[styles.row, { gap: spacing.sm }]} accessibilityLiveRegion="polite" testID={testID}>
      <Icon name="git-compare-outline" size={18} tone="warning" />
      <Text variant="footnote" style={styles.flex}>
        {t('planning.sameTime', { titles: titles.join(', ') })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
