import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon, Text, useTheme, type IconName } from '@/ui';

export interface StudioSectionProps {
  icon: IconName;
  title: string;
  hint?: string;
  /** À droite du titre (ex. « Personnalisé »). */
  right?: ReactNode;
  children: ReactNode;
  testID?: string;
}

/** Une rubrique de l'écran de réglage du film : pastille, titre, explication, contenu. */
export function StudioSection({ icon, title, hint, right, children, testID }: StudioSectionProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <View style={{ gap: spacing.md }} testID={testID}>
      <View style={[styles.head, { gap: spacing.sm }]}>
        <View style={[styles.bubble, { backgroundColor: colors.primarySoft, borderRadius: radius.md }]}>
          <Icon name={icon} size={18} tone="primary" />
        </View>
        <Text variant="title2" accessibilityRole="header" style={styles.flex}>
          {title}
        </Text>
        {right}
      </View>
      {hint ? (
        <Text variant="footnote" tone="secondary">
          {hint}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center' },
  bubble: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
