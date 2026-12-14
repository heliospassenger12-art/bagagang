import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { PressableScale, Text, useTheme } from '@/ui';

export interface TemplateTileProps {
  label: string;
  /** Petite phrase sous le nom (« Un modèle tiré au hasard »). */
  hint?: string;
  /** Phrase lue par VoiceOver (défaut : le nom). */
  accessibilityLabel?: string;
  width: number;
  /** Hauteur de la zone d'aperçu. */
  previewHeight: number;
  onPress: () => void;
  disabled?: boolean;
  /** Aperçu : la carte dessinée par le vrai moteur, ou une icône. */
  children: ReactNode;
  testID?: string;
}

/** Tuile de l'écran « Nouvelle carte » : un aperçu du modèle et son nom. */
export function TemplateTile({ label, hint, accessibilityLabel, width, previewHeight, onPress, disabled, children, testID }: TemplateTileProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={{ width, gap: spacing.xs }}>
      <View style={[styles.preview, { height: previewHeight, borderRadius: radius.md, backgroundColor: colors.surfaceAlt }]}>{children}</View>
      <Text variant="subhead" weight="semibold" numberOfLines={1}>
        {label}
      </Text>
      {hint ? (
        <Text variant="caption" tone="secondary" numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
