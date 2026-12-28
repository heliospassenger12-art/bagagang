import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandTitle, elevation, PressableScale, useTheme } from '@/ui';

export interface TemplateTileProps {
  label: string;
  /** La couleur de la tuile, et celle du nom écrit dessus. */
  colors: { fill: string; ink: string };
  /** Phrase lue par VoiceOver (défaut : le nom). */
  accessibilityLabel?: string;
  width: number;
  /** Hauteur de la zone d'aperçu. */
  previewHeight: number;
  onPress: () => void;
  disabled?: boolean;
  /** Aperçu : la carte dessinée par le vrai moteur. */
  children: ReactNode;
  testID?: string;
}

/** Tuile de l'écran « Nouvelle carte » : un aperçu du modèle et son nom, sur une couleur franche. */
export function TemplateTile({ label, colors, accessibilityLabel, width, previewHeight, onPress, disabled, children, testID }: TemplateTileProps) {
  const theme = useTheme();
  const { spacing, radius } = theme;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      haptic="light"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={[elevation(theme, 'sm'), { width, borderRadius: radius.xl, backgroundColor: colors.fill, padding: spacing.sm, paddingBottom: spacing.md, gap: spacing.sm }]}>
      <View style={[styles.preview, { height: previewHeight }]}>{children}</View>
      <BrandTitle size={17} color={colors.ink} numberOfLines={1} style={styles.name}>
        {label}
      </BrandTitle>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center', justifyContent: 'center' },
  name: { textAlign: 'center' },
});
