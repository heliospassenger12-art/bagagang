import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { MontageStatus } from '@/domain/types';
import { Icon, Text, tonePalette, useTheme } from '@/ui';

import { STATUS_ICONS, STATUS_TONES, statusLabel } from './montageText';

export interface MontageStatusChipProps {
  status: MontageStatus;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Étiquette d'état d'un montage : brouillon, envoyé vers Photos, vidéo terminée. */
export function MontageStatusChip({ status, style, testID }: MontageStatusChipProps) {
  const theme = useTheme();
  const { radius, spacing } = theme;
  const palette = tonePalette(theme, STATUS_TONES[status] ?? 'neutral');
  const label = statusLabel(status);

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
      testID={testID ?? `montage-status-${status}`}
      style={[
        styles.chip,
        { backgroundColor: palette.soft, borderRadius: radius.pill, paddingHorizontal: spacing.sm + 2, gap: spacing.xs },
        style,
      ]}>
      <Icon name={STATUS_ICONS[status] ?? 'create-outline'} size={14} color={palette.fg} />
      <Text variant="footnote" weight="semibold" numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ color: palette.fg }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 28 },
});
