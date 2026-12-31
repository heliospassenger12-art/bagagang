import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BrandTitle } from './BrandText';
import { PressableScale } from './PressableScale';
import { Text } from './Text';
import { elevation } from './theme';
import { useTheme } from './ThemeProvider';

export interface FramedTileProps {
  label: string;
  /** Une précision sous le nom (l'endroit d'un lieu). */
  hint?: string;
  /** Lignes de la précision (défaut : 1). */
  hintLines?: number;
  /** Une ligne au-dessus du nom (« Pour Malik »). */
  eyebrow?: string;
  /** Sous la précision, dans la couleur `ink` (accès, jour de fermeture). */
  extra?: ReactNode;
  /** La couleur de la tuile, et celle du nom écrit dessus. */
  colors: { fill: string; ink: string };
  /** Phrase lue par VoiceOver (défaut : le nom). */
  accessibilityLabel?: string;
  /** Sans largeur : la tuile prend sa part de la ligne. */
  width?: number;
  /** Toute la ligne (le numéro 1 d'un top). */
  full?: boolean;
  /** Hauteur de la zone d'image. */
  previewHeight: number;
  /** Lignes du nom (défaut : 1). */
  lines?: number;
  onPress: () => void;
  disabled?: boolean;
  children: ReactNode;
  testID?: string;
}

/** Une image encadrée d'une couleur franche, son nom dessous : modèles de cartes postales, « Les tops ». */
export function FramedTile({ label, hint, hintLines = 1, eyebrow, extra, colors, accessibilityLabel, width, full, previewHeight, lines = 1, onPress, disabled, children, testID }: FramedTileProps) {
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
      style={[
        elevation(theme, 'sm'),
        full ? styles.full : width === undefined ? styles.share : { width },
        { borderRadius: radius.xl, backgroundColor: colors.fill, padding: spacing.sm, paddingBottom: spacing.md, gap: spacing.sm },
      ]}>
      <View style={[styles.preview, { height: previewHeight }]}>{children}</View>
      <View style={styles.names}>
        {eyebrow ? (
          <Text variant="caption" weight="bold" align="center" style={{ color: colors.ink }}>
            {eyebrow}
          </Text>
        ) : null}
        <BrandTitle size={17} color={colors.ink} numberOfLines={lines} style={styles.name}>
          {label}
        </BrandTitle>
        {hint ? (
          <Text variant="caption" align="center" numberOfLines={hintLines} style={{ color: colors.ink }}>
            {hint}
          </Text>
        ) : null}
        {extra ? <View style={styles.extra}>{extra}</View> : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  share: { flex: 1, minWidth: 0 },
  full: { width: '100%' },
  preview: { alignItems: 'center', justifyContent: 'center' },
  names: { flexGrow: 1, justifyContent: 'center', gap: 2 },
  extra: { alignItems: 'center', gap: 2 },
  name: { textAlign: 'center' },
});
