import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { useTheme } from '@/ui';

export interface ChipScrollerProps {
  children: ReactNode;
  accessibilityLabel: string;
  testID?: string;
}

/** Rangée de pastilles qui défile de bord à bord (sort des marges de l'écran). */
export function ChipScroller({ children, accessibilityLabel, testID }: ChipScrollerProps) {
  const { spacing } = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      accessibilityLabel={accessibilityLabel}
      style={{ marginHorizontal: -spacing.lg }}
      contentContainerStyle={[styles.content, { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingVertical: 2 }]}
      testID={testID}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center' },
});
