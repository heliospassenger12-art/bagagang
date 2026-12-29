import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AvatarPicture } from './AvatarPicture';
import { portraitOf } from './avatarPictures';
import { initialsOf } from './initials';
import { Text } from './Text';
import { readableOn } from './theme';
import { useTheme } from './ThemeProvider';

export interface AvatarProps {
  /** Nom du participant : sert aux initiales et à VoiceOver. */
  name: string;
  /** Couleur du participant (`user.color`, hexadécimal). */
  color: string;
  /** Avatar dessiné par la personne (`user.avatar`, une recette). Sans lui, ses initiales. */
  avatar?: string | null;
  /** Diamètre en points (par défaut 36). */
  size?: number;
  /** Anneau autour de l'avatar : sépare des avatars qui se chevauchent ou met en avant un choix. */
  ring?: boolean;
  /** Couleur de l'anneau (par défaut celle des cartes). */
  ringColor?: string;
  style?: StyleProp<ViewStyle>;
}

/** Pastille ronde d'un participant : l'avatar qu'il s'est créé, sinon ses initiales, sur sa couleur. */
export function Avatar({ name, color, avatar, size = 36, ring = false, ringColor, style }: AvatarProps) {
  const theme = useTheme();
  const portrait = portraitOf(avatar, color, size);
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
      {portrait ? (
        <View style={[styles.portrait, { width: size, height: size, borderRadius: size / 2 }]}>
          <AvatarPicture drawing={portrait} width={size} />
        </View>
      ) : (
        <Text
          // La pastille a une taille fixe : on limite l'agrandissement du texte pour qu'il n'en déborde pas.
          maxFontSizeMultiplier={1.2}
          numberOfLines={1}
          style={[styles.initials, { fontSize: size * 0.38, lineHeight: size * 0.5, color: readableOn(color) }]}>
          {initialsOf(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  portrait: { overflow: 'hidden' },
  initials: { fontWeight: '600', letterSpacing: 0 },
});
