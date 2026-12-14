/**
 * Polices des cartes postales : la police du téléphone + sept polices embarquées.
 *
 * Les fichiers de police sont chargés à la demande avec `expo-font`. Tant qu'ils ne sont pas prêts
 * (ou si le chargement échoue), le texte s'affiche avec la police du téléphone : une carte reste
 * toujours lisible.
 */
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue/400Regular';
import { Caveat_700Bold } from '@expo-google-fonts/caveat/700Bold';
import { DancingScript_700Bold } from '@expo-google-fonts/dancing-script/700Bold';
import { Pacifico_400Regular } from '@expo-google-fonts/pacifico/400Regular';
import { PermanentMarker_400Regular } from '@expo-google-fonts/permanent-marker/400Regular';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { SpecialElite_400Regular } from '@expo-google-fonts/special-elite/400Regular';
import { useFonts } from 'expo-font';
import type { TextStyle } from 'react-native';

import type { PostcardFontId } from '@/domain/postcards';

interface FontSpec {
  /** Nom sous lequel la police est enregistrée (`null` : police du téléphone). */
  family: string | null;
  /** Hauteur de ligne, en multiple de la taille : assez grande pour ne couper ni accents ni jambages. */
  lineHeight: number;
  /** Largeur moyenne d'une lettre, en multiple de la taille (sert à faire tenir un texte sur une ligne). */
  glyph: number;
}

export const POSTCARD_FONTS: Record<PostcardFontId, FontSpec> = {
  system: { family: null, lineHeight: 1.22, glyph: 0.58 },
  caveat: { family: 'EscaleCaveat', lineHeight: 1.18, glyph: 0.44 },
  pacifico: { family: 'EscalePacifico', lineHeight: 1.62, glyph: 0.52 },
  playfair: { family: 'EscalePlayfair', lineHeight: 1.26, glyph: 0.6 },
  bebas: { family: 'EscaleBebas', lineHeight: 1.12, glyph: 0.44 },
  elite: { family: 'EscaleElite', lineHeight: 1.24, glyph: 0.58 },
  marker: { family: 'EscaleMarker', lineHeight: 1.36, glyph: 0.66 },
  dancing: { family: 'EscaleDancing', lineHeight: 1.3, glyph: 0.46 },
};

const FONT_FILES: Record<string, number> = {
  EscaleCaveat: Caveat_700Bold,
  EscalePacifico: Pacifico_400Regular,
  EscalePlayfair: PlayfairDisplay_700Bold,
  EscaleBebas: BebasNeue_400Regular,
  EscaleElite: SpecialElite_400Regular,
  EscaleMarker: PermanentMarker_400Regular,
  EscaleDancing: DancingScript_700Bold,
};

/**
 * Charge les polices des cartes. Renvoie `true` quand elles sont prêtes ; `false` pendant le
 * chargement ou en cas d'échec (le rendu utilise alors la police du téléphone).
 */
export function usePostcardFonts(): boolean {
  const [loaded] = useFonts(FONT_FILES);
  return loaded;
}

/** Style de texte d'une police de carte, à la taille donnée (en points). */
export function postcardFontStyle(font: PostcardFontId, size: number, fontsReady: boolean): TextStyle {
  const spec = POSTCARD_FONTS[font] ?? POSTCARD_FONTS.system;
  const lineHeight = Math.round(size * spec.lineHeight * 100) / 100;
  if (spec.family && fontsReady) {
    // Une police embarquée n'a qu'une graisse : on n'en demande pas d'autre (iOS la remplacerait).
    return { fontFamily: spec.family, fontSize: size, lineHeight, fontWeight: 'normal' };
  }
  return { fontSize: size, lineHeight, fontWeight: font === 'system' ? '700' : '600' };
}

/** Taille (en points) pour qu'un texte tienne sur UNE ligne dans une zone de `width` × `height`. */
export function fitSingleLine(text: string, font: PostcardFontId, width: number, height: number, spacing = 0): number {
  const spec = POSTCARD_FONTS[font] ?? POSTCARD_FONTS.system;
  const letters = Math.max(1, Array.from(text).length);
  const byWidth = width / (letters * (spec.glyph + spacing));
  const byHeight = height / spec.lineHeight;
  return Math.max(1, Math.min(byWidth, byHeight));
}
