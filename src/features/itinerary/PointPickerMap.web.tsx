import { StyleSheet, View } from 'react-native';

import { t } from '@/i18n';
import { Icon, Text, useTheme } from '@/ui';

import type { PointPickerMapProps } from './mapTypes';

/** Dans un navigateur, pas de carte tactile : on propose la saisie de coordonnées. */
export const POINT_PICKER_MAP = false;

/** Jumeau « navigateur » de `PointPickerMap.tsx` : explique où trouver la carte et quoi faire ici. */
export function PointPickerMap({ height }: PointPickerMapProps) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View
      style={[
        styles.root,
        {
          minHeight: Math.min(height, 200),
          borderRadius: radius.lg,
          borderColor: colors.border,
          backgroundColor: colors.surfaceAlt,
          padding: spacing.lg,
          gap: spacing.sm,
        },
      ]}
      testID="point-picker-web-note">
      <Icon name="phone-portrait-outline" size={28} tone="secondary" />
      <Text variant="headline" align="center">
        {t('itinerary.picker.webTitle')}
      </Text>
      <Text variant="footnote" tone="secondary" align="center">
        {t('itinerary.picker.webMessage')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
});
