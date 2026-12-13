import { StyleSheet, View } from 'react-native';

import { formatRelativeDay } from '@/domain/dates';
import type { ISODate } from '@/domain/types';
import { Text, useTheme } from '@/ui';

export interface DaySeparatorProps {
  day: ISODate;
}

/** Séparateur de jour dans le fil : « Aujourd’hui », « Hier », « mercredi 12 mai ». */
export function DaySeparator({ day }: DaySeparatorProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View style={[styles.row, { paddingVertical: spacing.md }]} testID="chat-day-separator">
      <View
        style={{
          backgroundColor: colors.surfaceAlt,
          borderRadius: radius.pill,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.xs,
        }}>
        <Text variant="caption" tone="secondary" weight="semibold" accessibilityRole="header">
          {formatRelativeDay(day)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { alignItems: 'center' },
});
