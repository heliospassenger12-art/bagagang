import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { initialsOf } from './initials';
import { Text } from './Text';
import { readableOn } from './theme';
import { useTheme } from './ThemeProvider';

export interface AvatarProps {
  /** Nom du participant : sert aux initiales et à VoiceOver. */
  name: string;
  /** Couleur du participant (`user.color`, hexadécimal). */
  color: string;
  /** Diamètre en points (par défaut 36). */
  size?: number;
  /** Anneau autour de l'avatar : sépare des avatars qui se chevauchent ou met en avant un choix. */
  ring?: boolean;
  /** Couleur de l'anneau (par défaut celle des cartes). */
  ringColor?: string;
  style?: StyleProp<ViewStyle>;
}

/** Pastille ronde aux initiales du participant, sur sa couleur. */
export function Avatar({ name, color, size = 36, ring = false, ringColor, style }: AvatarProps) {
  const theme = useTheme();
  const ringWidth = ring ? 2 : 0;
  const outer = size + ringWidth * 2;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[
        styles.base,
        {
          width: outer,
          height: outer,
          borderRadius: outer / 2,
          borderWidth: ringWidth,
          borderColor: ringColor ?? theme.colors.surface,
          backgroundColor: color,
        },
        style,
      ]}>
      <Text
        // La pastille a une taille fixe : on limite l'agrandissement du texte pour qu'il n'en déborde pas.
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        style={[styles.initials, { fontSize: size * 0.38, lineHeight: size * 0.5, color: readableOn(color) }]}>
        {initialsOf(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  initials: { fontWeight: '600', letterSpacing: 0 },
});
