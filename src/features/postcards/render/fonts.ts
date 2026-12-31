/**
 * Polices des cartes postales : la police du téléphone + huit polices embarquées.
 *
 * Les fichiers de police sont chargés à la demande avec `expo-font`, une seule fois pour toute l'app.
 * Tant qu'ils ne sont pas prêts (ou si le chargement échoue), le texte s'affiche à l'écran avec la
 * police du téléphone : une carte reste toujours lisible. Les images finales, elles, attendent les
 * polices (voir `usePostcardRenders`).
 */
import { BebasNeue_400Regular } from '@expo-google-fonts/bebas-neue/400Regular';
import { Caveat_700Bold } from '@expo-google-fonts/caveat/700Bold';
import { DancingScript_700Bold } from '@expo-google-fonts/dancing-script/700Bold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Pacifico_400Regular } from '@expo-google-fonts/pacifico/400Regular';
import { PermanentMarker_400Regular } from '@expo-google-fonts/permanent-marker/400Regular';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { SpecialElite_400Regular } from '@expo-google-fonts/special-elite/400Regular';
import { isLoaded, loadAsync } from 'expo-font';
import { useEffect, useSyncExternalStore } from 'react';
import type { TextStyle } from 'react-native';

import { backZones } from '@/domain/postcardBack';
import { cardSize, type PostcardDesign, type PostcardFontId } from '@/domain/postcards';
import { POSTCARD_LINE_HEIGHT } from '@/domain/postcardTexts';

interface FontSpec {
  /** Nom sous lequel la police est enregistrée (`null` : police du téléphone). */
  family: string | null;
  /** Hauteur de ligne, en multiple de la taille. */
  lineHeight: number;
  /** Largeur moyenne d'une lettre, en multiple de la taille (sert à faire tenir un texte sur une ligne). */
  glyph: number;
  /** Largeur moyenne d'une minuscule et d'une majuscule, mesurée sur un message en français (police du téléphone : estimée). */
  letters: readonly [number, number];
}

export const POSTCARD_FONTS: Record<PostcardFontId, FontSpec> = {
  system: { family: null, lineHeight: POSTCARD_LINE_HEIGHT.system, glyph: 0.58, letters: [0.54, 0.72] },
  caveat: { family: 'EscaleCaveat', lineHeight: POSTCARD_LINE_HEIGHT.caveat, glyph: 0.44, letters: [0.35, 0.52] },
  pacifico: { family: 'EscalePacifico', lineHeight: POSTCARD_LINE_HEIGHT.pacifico, glyph: 0.52, letters: [0.43, 0.82] },
  playfair: { family: 'EscalePlayfair', lineHeight: POSTCARD_LINE_HEIGHT.playfair, glyph: 0.6, letters: [0.49, 0.7] },
  bebas: { family: 'EscaleBebas', lineHeight: POSTCARD_LINE_HEIGHT.bebas, glyph: 0.44, letters: [0.37, 0.4] },
  elite: { family: 'EscaleElite', lineHeight: POSTCARD_LINE_HEIGHT.elite, glyph: 0.58, letters: [0.56, 0.61] },
  marker: { family: 'EscaleMarker', lineHeight: POSTCARD_LINE_HEIGHT.marker, glyph: 0.66, letters: [0.55, 0.71] },
  dancing: { family: 'EscaleDancing', lineHeight: POSTCARD_LINE_HEIGHT.dancing, glyph: 0.46, letters: [0.37, 0.64] },
  fredoka: { family: 'EscaleFredoka', lineHeight: POSTCARD_LINE_HEIGHT.fredoka, glyph: 0.58, letters: [0.49, 0.65] },
};

const FONT_FILES: Record<string, number> = {
  EscaleCaveat: Caveat_700Bold,
  EscalePacifico: Pacifico_400Regular,
  EscalePlayfair: PlayfairDisplay_700Bold,
  EscaleBebas: BebasNeue_400Regular,
  EscaleElite: SpecialElite_400Regular,
  EscaleMarker: PermanentMarker_400Regular,
  EscaleDancing: DancingScript_700Bold,
  EscaleFredoka: Fredoka_700Bold,
};

// ---------------------------------------------------------------------------
// Chargement, partagé par tout l'écran
// ---------------------------------------------------------------------------

/**
 * - `loading` : chargement en cours ;
 * - `ready` : polices chargées ;
 * - `failed` : échec, ou chargement trop long (`POSTCARD_FONTS_WAIT_MS`). Dans Expo Go, les polices
 *   viennent de l'ordinateur : sans réseau à la première ouverture d'une carte, elles n'arrivent pas.
 *   Si le chargement aboutit plus tard, l'état passe quand même à `ready`.
 */
export type PostcardFontsState = 'loading' | 'ready' | 'failed';

/** Au-delà, on dit que les polices manquent (le chargement continue : elles peuvent encore arriver). */
export const POSTCARD_FONTS_WAIT_MS = 4000;

function allFontsLoaded(): boolean {
  try {
    return Object.keys(FONT_FILES).every((family) => isLoaded(family));
  } catch {
    return false;
  }
}

// Après un rechargement de l'app, les polices peuvent déjà être en mémoire : pas d'attente inutile.
let fontsState: PostcardFontsState = allFontsLoaded() ? 'ready' : 'loading';
/** Vrai pendant une tentative dont le délai n'est pas écoulé. */
let fontsWaiting = false;
let fontsAttempt = 0;
const fontsListeners = new Set<() => void>();

function setFontsState(next: PostcardFontsState) {
  if (fontsState === next) return;
  fontsState = next;
  fontsListeners.forEach((listener) => listener());
}

/** Prévient `listener` à chaque changement d'état. Renvoie la fonction qui arrête l'écoute. */
export function subscribePostcardFonts(listener: () => void): () => void {
  fontsListeners.add(listener);
  return () => {
    fontsListeners.delete(listener);
  };
}

/** État actuel du chargement (hors d'un composant). */
export function getPostcardFontsState(): PostcardFontsState {
  return fontsState;
}

/**
 * Lance (ou relance après un échec) le chargement des polices. Sans effet si elles sont prêtes ou
 * si un chargement est déjà en cours. Ne lève jamais d'erreur.
 */
export function loadPostcardFonts(): void {
  if (fontsState === 'ready' || fontsWaiting) return;
  if (allFontsLoaded()) {
    setFontsState('ready');
    return;
  }
  fontsAttempt += 1;
  const attempt = fontsAttempt;
  fontsWaiting = true;
  setFontsState('loading');
  const giveUp = () => {
    // Une tentative plus récente a pris le relais, ou les polices sont déjà là.
    if (attempt !== fontsAttempt || fontsState !== 'loading') return;
    fontsWaiting = false;
    setFontsState('failed');
  };
  const timer = setTimeout(giveUp, POSTCARD_FONTS_WAIT_MS);
  let loading: Promise<void>;
  try {
    loading = loadAsync(FONT_FILES);
  } catch (error) {
    loading = Promise.reject(error);
  }
  loading.then(
    () => {
      clearTimeout(timer);
      if (attempt === fontsAttempt) fontsWaiting = false;
      // Arrivées, même en retard : tout l'écran se redessine avec elles.
      setFontsState('ready');
    },
    () => {
      clearTimeout(timer);
      giveUp();
    },
  );
}

/** État du chargement des polices (lance le chargement s'il le faut). */
export function usePostcardFontsState(): PostcardFontsState {
  const state = useSyncExternalStore(subscribePostcardFonts, getPostcardFontsState, getPostcardFontsState);
  useEffect(() => {
    loadPostcardFonts();
  }, []);
  return state;
}

/**
 * Charge les polices des cartes. Renvoie `true` quand elles sont prêtes ; `false` pendant le
 * chargement ou en cas d'échec (le rendu utilise alors la police du téléphone).
 */
export function usePostcardFonts(): boolean {
  return usePostcardFontsState() === 'ready';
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

/** Un espace, puis un émoji, en multiple de la taille : les plus larges des polices ci-dessus. */
const SPACE = 0.3;
const EMOJI = 1.3;

function wordWidth(word: string, [lower, upper]: readonly [number, number]): number {
  let width = 0;
  for (const letter of word) width += (letter.codePointAt(0) ?? 0) > 0x2100 ? EMOJI : letter === letter.toLowerCase() ? lower : upper;
  return width;
}

/** Nombre de lignes d'un texte dans une colonne de `room` fois la taille des lettres. Estimation, plutôt large. */
function countLines(text: string, font: PostcardFontId, room: number): number {
  const { letters } = POSTCARD_FONTS[font] ?? POSTCARD_FONTS.system;
  let lines = 0;
  for (const paragraph of text.split('\n')) {
    lines += 1;
    let used = 0;
    for (const word of paragraph.split(' ')) {
      const width = wordWidth(word, letters);
      if (used > 0 && used + SPACE + width > room) {
        lines += 1;
        used = 0;
      }
      used += (used > 0 ? SPACE : 0) + width;
      // Un mot plus long que la ligne est coupé.
      while (used > room) {
        lines += 1;
        used -= room;
      }
    }
  }
  return lines;
}

/** Environ 6,5 points sur une carte A6 imprimée : plus petit, on ne lirait plus. */
const SMALLEST_WRITING = 0.022;

/**
 * Taille d'écriture du verso, en fraction du petit côté : celle choisie, réduite quand le message ne tiendrait pas en
 * entier avec la formule et la signature. L'écran et l'image finale font le même calcul.
 */
export function writingSize({ orientation, back }: PostcardDesign): number {
  if (back.message.trim() === '') return back.size;
  const zone = backZones(orientation).message;
  const card = cardSize(orientation, 1);
  const [width, height] = [(zone.w * card.width) / card.unit, (zone.h * card.height) / card.unit];
  const { lineHeight } = POSTCARD_FONTS[back.font] ?? POSTCARD_FONTS.system;
  // La signature en texte est un peu plus grande que le message.
  const ending = (back.closing.trim() ? 1 : 0) + (back.signatureText.trim() ? 1.18 : 0);
  let size = back.size;
  while (size > SMALLEST_WRITING && (countLines(back.message, back.font, width / size) + ending) * lineHeight * size > height - 0.001) size *= 0.97;
  return Math.min(back.size, Math.max(SMALLEST_WRITING, size));
}
