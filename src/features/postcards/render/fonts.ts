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
  fredoka: { family: 'EscaleFredoka', lineHeight: 1.22, glyph: 0.58 },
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
