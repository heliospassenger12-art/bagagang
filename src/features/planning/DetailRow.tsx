import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon, iconColors, Text, useTheme, type IconName } from '@/ui';

export interface DetailRowProps {
  icon: IconName;
  label: string;
  value: string;
  /** Lu à la place de la valeur par VoiceOver (ex. un numéro masqué). */
  valueA11y?: string;
  /** Ligne secondaire (ex. l'heure équivalente sur ce téléphone). */
  hint?: string;
  children?: ReactNode;
  testID?: string;
}

/** Ligne « icône · libellé · valeur » des fiches (événement, billet). Le texte peut être sélectionné pour être copié. */
export function DetailRow({ icon, label, value, valueA11y, hint, children, testID }: DetailRowProps) {
  const { spacing } = useTheme();
  return (
    <View style={[styles.row, { gap: spacing.md, paddingVertical: spacing.sm + 2 }]} testID={testID}>
      <Icon name={icon} size={20} color={iconColors(icon).fill} style={styles.icon} />
      <View style={styles.flex}>
        <Text variant="footnote" tone="secondary">
          {label}
        </Text>
        <Text variant="body" selectable={!valueA11y} accessibilityLabel={valueA11y}>
          {value}
        </Text>
        {hint ? (
          <Text variant="footnote" tone="secondary">
            {hint}
          </Text>
        ) : null}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  icon: { marginTop: 2 },
  flex: { flex: 1 },
});
