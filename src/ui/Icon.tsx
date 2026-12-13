// Import ciblé : on n'embarque que la police Ionicons, pas toutes les familles d'icônes.
import Ionicons from '@expo/vector-icons/Ionicons';
import type { StyleProp, TextStyle } from 'react-native';

import { useTheme } from './ThemeProvider';
import { textToneColor, type TextTone } from './tones';

/** Nom d'une icône Ionicons, ex. `'lock-closed'`. Liste : https://ionic.io/ionicons */
export type IconName = keyof typeof Ionicons.glyphMap;

export interface IconProps {
  name: IconName;
  /** Taille en points (par défaut 22). */
  size?: number;
  /** Couleur précise ; sinon on utilise `tone`. */
  color?: string;
  tone?: TextTone;
  style?: StyleProp<TextStyle>;
  /** À renseigner seulement si l'icône porte un sens à elle seule (sinon elle est ignorée par VoiceOver). */
  accessibilityLabel?: string;
}

export function Icon({ name, size = 22, color, tone = 'default', style, accessibilityLabel }: IconProps) {
  const theme = useTheme();
  return (
    <Ionicons
      name={name}
      size={size}
      color={color ?? textToneColor(theme, tone)}
      style={style}
      // Une icône décorative ne doit pas être lue par le lecteur d'écran.
      accessible={!!accessibilityLabel}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      aria-hidden={!accessibilityLabel}
      // La taille de l'icône est fixée par le composant qui l'utilise.
      allowFontScaling={false}
    />
  );
}
