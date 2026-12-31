import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { useFonts } from 'expo-font';
import { StyleSheet, Text as RNText, type StyleProp, type TextStyle } from 'react-native';

import { brand } from './brand';
import { glued } from './glued';

/** Charge la police du logo. `false` tant qu'elle n'est pas prête : le texte s'affiche alors en gras simple. */
export function useBrandFont(): boolean {
  const [loaded] = useFonts({ [brand.fontFamily]: Fredoka_700Bold });
  return loaded;
}

/** Le nom BagaGang avec ses trois couleurs. `onDark` : sur fond Lagon ou Nuit. */
export function Wordmark({ size = 28, onDark = false }: { size?: number; onDark?: boolean }) {
  const loaded = useBrandFont();
  const [first, second, third] = onDark
    ? [brand.colors.sable, brand.colors.corail, brand.colors.soleil]
    : [brand.colors.lagon, brand.colors.soleil, brand.colors.corail];
  return (
    <RNText
      accessibilityLabel={brand.name}
      maxFontSizeMultiplier={1.2}
      style={[{ fontSize: size, lineHeight: Math.round(size * 1.25), color: first }, loaded ? styles.brand : styles.fallback]}>
      {brand.wordmark[0]}
      <RNText style={{ color: second }}>{brand.wordmark[1]}</RNText>
      <RNText style={{ color: third }}>{brand.wordmark[2]}</RNText>
    </RNText>
  );
}

export interface BrandTitleProps {
  children: string;
  size?: number;
  color: string;
  numberOfLines?: number;
  style?: StyleProp<TextStyle>;
}

/** Grand titre avec la police du logo : réservé aux moments forts (bienvenue, accueil, nouveau voyage). */
export function BrandTitle({ children, size = 32, color, numberOfLines, style }: BrandTitleProps) {
  const loaded = useBrandFont();
  return (
    <RNText
      accessibilityRole="header"
      numberOfLines={numberOfLines}
      maxFontSizeMultiplier={1.3}
      style={[{ fontSize: size, lineHeight: Math.round(size * 1.18), color }, loaded ? styles.brand : styles.fallback, style]}>
      {glued(children)}
    </RNText>
  );
}

const styles = StyleSheet.create({
  brand: { fontFamily: brand.fontFamily },
  fallback: { fontWeight: '800' },
});
