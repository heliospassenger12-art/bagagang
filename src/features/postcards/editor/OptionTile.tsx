import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, a11yState, useTheme } from '@/ui';

export interface OptionTileProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** Aperçu dessiné dans la tuile (vignette de modèle, schéma de mise en page…). */
  children?: ReactNode;
  /** Largeur maximale du nom sous l'aperçu. */
  labelWidth?: number;
  /** Nombre de lignes permises pour le nom (défaut : 1). */
  labelLines?: number;
  /** Phrase lue par VoiceOver (défaut : le nom). */
  accessibilityLabel?: string;
  disabled?: boolean;
  testID?: string;
}

/** Tuile de choix : un aperçu entouré quand il est sélectionné, et son nom en dessous. */
export function OptionTile({
  label,
  selected = false,
  onPress,
  children,
  labelWidth = 72,
  labelLines = 1,
  accessibilityLabel,
  disabled,
  testID,
}: OptionTileProps) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.tile, { opacity: disabled ? 0.45 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      {...a11yState({ selected, disabled })}
      testID={testID}>
      <View style={[styles.frame, { borderColor: selected ? colors.primary : 'transparent', borderRadius: radius.md }]}>{children}</View>
      <Text
        variant="caption"
        tone={selected ? 'primary' : 'secondary'}
        weight={selected ? 'semibold' : undefined}
        numberOfLines={labelLines}
        align="center"
        style={{ maxWidth: labelWidth }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', gap: 2, minWidth: 48, minHeight: 44 },
  frame: { borderWidth: 2, padding: 2, alignItems: 'center', justifyContent: 'center' },
});
