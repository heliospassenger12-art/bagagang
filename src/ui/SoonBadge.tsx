import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { t } from '@/i18n';

import { Text } from './Text';
import { useTheme } from './ThemeProvider';

export interface SoonBadgeProps {
  style?: StyleProp<ViewStyle>;
}

/** Pastille « Bientôt » : la fonction est prévue mais pas encore disponible. */
export function SoonBadge({ style }: SoonBadgeProps) {
  const theme = useTheme();
  const { colors, spacing, radius } = theme;
  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={t('common.soon')}
      style={[
        styles.base,
        { backgroundColor: colors.surfaceAlt, borderRadius: radius.pill, paddingHorizontal: spacing.sm },
        style,
      ]}>
      <Text variant="caption" weight="semibold" tone="secondary" maxFontSizeMultiplier={1.4} style={styles.label}>
        {t('common.soon')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignSelf: 'flex-start', minHeight: 22, justifyContent: 'center', paddingVertical: 2 },
  label: { textTransform: 'uppercase', letterSpacing: 0.4 },
});
