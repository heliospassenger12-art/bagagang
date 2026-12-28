/**
 * Couleurs et matières des cartes postales : palettes proposées dans l'éditeur, nuancier, papiers.
 *
 * Ces couleurs font partie du DESSIN de la carte (elles s'impriment telles quelles) : elles ne
 * dépendent pas du thème clair / sombre de l'app, c'est pourquoi elles vivent ici et non dans le thème.
 */
import type { PostcardBackPaperId, PostcardPaperId, PostcardPatternId } from './postcards';

export const CARD_WHITE = '#FFFFFF';
export const CARD_INK = '#1F2A33';
export const CARD_BLACK = '#111111';

// ---------------------------------------------------------------------------
// Calculs de couleur
// ---------------------------------------------------------------------------

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): Rgb {
  const raw = hex.trim().replace('#', '');
  const full = raw.length === 3 ? raw.replace(/./g, (char) => char + char) : raw;
  if (!/^[0-9a-fA-F]{6}/.test(full)) return { r: 0, g: 0, b: 0 };
  return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16) };
}

function toHex({ r, g, b }: Rgb): string {
  const part = (value: number) => Math.min(255, Math.max(0, Math.round(value))).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

/** Mélange deux couleurs : `amount` = 0 rend `from`, 1 rend `to`. */
export function mixHex(from: string, to: string, amount: number): string {
  const a = parseHex(from);
  const b = parseHex(to);
  const t = Math.min(1, Math.max(0, amount));
  return toHex({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t });
}

/** Version claire d'une couleur (mélangée à du blanc). */
export function tintOf(color: string, amount = 0.6): string {
  return mixHex(color, CARD_WHITE, amount);
}

/** Version foncée d'une couleur (mélangée à du noir). */
export function shadeOf(color: string, amount = 0.28): string {
  return mixHex(color, '#000000', amount);
}

/** Couleur avec transparence : `#RRGGBBAA`. */
export function withAlpha(color: string, alpha: number): string {
  const part = Math.min(255, Math.max(0, Math.round(alpha * 255)))
    .toString(16)
    .padStart(2, '0');
  return `${toHex(parseHex(color))}${part}`.toUpperCase();
}

/** Luminosité perçue, de 0 (noir) à 1 (blanc). */
export function luminanceOf(color: string): number {
  const { r, g, b } = parseHex(color);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/** Encre lisible (foncée ou claire) sur une couleur de fond. */
export function inkOn(background: string): string {
  return luminanceOf(background) > 0.6 ? CARD_INK : CARD_WHITE;
}

/** Teinte (0–360), saturation et luminosité (0–100) vers `#RRGGBB`. */
export function hslToHex(hue: number, saturation: number, lightness: number): string {
  const s = Math.min(100, Math.max(0, saturation)) / 100;
  const l = Math.min(100, Math.max(0, lightness)) / 100;
  const h = ((hue % 360) + 360) % 360;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - chroma / 2;
  const [r, g, b] =
    h < 60 ? [chroma, x, 0] : h < 120 ? [x, chroma, 0] : h < 180 ? [0, chroma, x] : h < 240 ? [0, x, chroma] : h < 300 ? [x, 0, chroma] : [chroma, 0, x];
  return toHex({ r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 });
}

/** L'inverse de `hslToHex` : `#RRGGBB` vers teinte (0–360), saturation et luminosité (0–100). */
export function hexToHsl(hex: string): { hue: number; saturation: number; lightness: number } {
  const { r, g, b } = parseHex(hex);
  const [red, green, blue] = [r / 255, g / 255, b / 255];
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const chroma = max - min;
  const lightness = (max + min) / 2;
  const saturation = chroma === 0 ? 0 : chroma / (1 - Math.abs(2 * lightness - 1));
  let hue = 0;
  if (chroma > 0) {
    if (max === red) hue = 60 * (((green - blue) / chroma + 6) % 6);
    else if (max === green) hue = 60 * ((blue - red) / chroma + 2);
    else hue = 60 * ((red - green) / chroma + 4);
  }
  return { hue, saturation: saturation * 100, lightness: lightness * 100 };
}

// ---------------------------------------------------------------------------
// Palettes proposées
// ---------------------------------------------------------------------------

/** Couleurs rapides (textes, autocollants, cadres, fonds). */
export const POSTCARD_COLORS: readonly string[] = [
  '#FFFFFF',
  '#1F2A33',
  '#F2603F',
  '#F5B700',
  '#1E9E6A',
  '#0A7E8C',
  '#2D6CDF',
  '#6B5BD2',
  '#E0457B',
  '#8A5A2B',
  '#FBF3E0',
  '#9AA5AD',
];

/** Encres du verso (stylos). */
export const POSTCARD_INKS: readonly string[] = [
  '#1F2A33',
  '#1D3FA6',
  '#0A7E8C',
  '#1E7A4F',
  '#8C1D2F',
  '#6B4A2B',
  '#5B3FA6',
  '#6A737B',
  '#F4F1E8',
];

const SHADE_HUES = [0, 22, 42, 75, 140, 175, 205, 230, 265, 300, 335];
const SHADE_LIGHTNESS = [88, 74, 60, 46, 32];

/**
 * Nuancier : une ligne de gris puis une ligne par niveau de luminosité, une colonne par teinte.
 * Calculé une fois ; toutes les valeurs sont des `#RRGGBB`.
 */
export const POSTCARD_SHADES: readonly (readonly string[])[] = [
  SHADE_HUES.map((_, index) => hslToHex(0, 0, 100 - (index * 100) / (SHADE_HUES.length - 1))),
  ...SHADE_LIGHTNESS.map((lightness) => SHADE_HUES.map((hue) => hslToHex(hue, lightness > 80 ? 85 : 72, lightness))),
];

export interface GradientPreset {
  id: string;
  from: string;
  to: string;
  angle: number;
}

/** Dégradés proposés (angle en degrés : 180 = de haut en bas). */
export const POSTCARD_GRADIENTS: readonly GradientPreset[] = [
  { id: 'dawn', from: '#FFD9A0', to: '#FF8E72', angle: 180 },
  { id: 'lagoon', from: '#BFE9F2', to: '#0A7E8C', angle: 180 },
  { id: 'beach', from: '#BFE9F2', to: '#FDF3DC', angle: 180 },
  { id: 'dusk', from: '#2B2D6E', to: '#F2603F', angle: 180 },
  { id: 'night', from: '#0B1026', to: '#2B2D6E', angle: 160 },
  { id: 'rose', from: '#FFE1EC', to: '#F7A8C4', angle: 135 },
  { id: 'meadow', from: '#E3F6C9', to: '#62B58F', angle: 150 },
  { id: 'lavender', from: '#EDE7FF', to: '#A99BFF', angle: 135 },
  { id: 'peach', from: '#FFF1E0', to: '#FFC9A8', angle: 180 },
  { id: 'ink', from: '#3A4750', to: '#12222B', angle: 180 },
];

/** Couleurs par défaut d'un motif : le motif puis le fond. */
export const PATTERN_DEFAULTS: Record<PostcardPatternId, { color: string; ground: string }> = {
  dots: { color: '#FFD23F', ground: '#FF5C8A' },
  stripes: { color: '#F2603F', ground: '#FBF3E0' },
  waves: { color: '#0A7E8C', ground: '#DFF1F3' },
  grid: { color: '#9AA5AD', ground: '#FFFFFF' },
  confetti: { color: '#E0457B', ground: '#FFF7E8' },
  stars: { color: '#F6E7B4', ground: '#1D2A5B' },
  zigzag: { color: '#6B5BD2', ground: '#EDE7FF' },
  rays: { color: '#FFD27A', ground: '#FFB52E' },
};

// ---------------------------------------------------------------------------
// Papiers
// ---------------------------------------------------------------------------

export interface PaperStyle {
  base: string;
  /** Couleur des petites fibres dessinées sur le papier. */
  fiber: string;
}

/** Papiers du recto. */
export const PAPER_STYLES: Record<PostcardPaperId, PaperStyle> = {
  cream: { base: '#FBF3E0', fiber: '#E2D2AC' },
  kraft: { base: '#C9A26B', fiber: '#A9824F' },
  linen: { base: '#F1EDE4', fiber: '#D8D0C0' },
  white: { base: '#FFFFFF', fiber: '#ECECEC' },
};

export interface BackPaperStyle {
  base: string;
  fiber: string | null;
  /** Traits imprimés du verso : séparation, lignes d'adresse, cadre du timbre. */
  line: string;
  /** Lignes d'écriture ou quadrillage. */
  rule: 'none' | 'lines' | 'grid';
  ruleColor: string;
  /** Papier foncé : l'encre par défaut devient claire. */
  dark: boolean;
  /** Encre conseillée sur ce papier. */
  ink: string;
}

/** Papiers du verso. */
export const BACK_PAPER_STYLES: Record<PostcardBackPaperId, BackPaperStyle> = {
  white: { base: '#FFFFFF', fiber: null, line: '#B9C1C7', rule: 'none', ruleColor: '#FFFFFF', dark: false, ink: CARD_INK },
  cream: { base: '#FBF3E0', fiber: '#E2D2AC', line: '#BFAE86', rule: 'none', ruleColor: '#FBF3E0', dark: false, ink: '#3B2F2A' },
  kraft: { base: '#C9A26B', fiber: '#A9824F', line: '#8C6A3C', rule: 'none', ruleColor: '#C9A26B', dark: false, ink: '#2B2118' },
  lined: { base: '#FFFFFF', fiber: null, line: '#B9C1C7', rule: 'lines', ruleColor: '#C9DDF2', dark: false, ink: '#1D3FA6' },
  grid: { base: '#FFFFFF', fiber: null, line: '#B9C1C7', rule: 'grid', ruleColor: '#D6E6F5', dark: false, ink: '#1D3FA6' },
  night: { base: '#14233F', fiber: null, line: '#5A6C91', rule: 'none', ruleColor: '#14233F', dark: true, ink: '#F4F1E8' },
};

/** Matières dessinées par le rendu (indépendantes du thème de l'app). */
export const CARD_MATERIALS = {
  /** Fonds d'un emplacement encore sans photo : chacun prend le suivant, deux voisins diffèrent. */
  emptySlots: ['#FFD27A', '#8FD3D0', '#FFAD98', '#C3B1F0', '#B4DE9B', '#A6D0F5'],
  emptySlotMark: '#FFFFFF',
  /** Bande de pellicule et ses perforations. */
  film: '#15171A',
  filmHole: '#F4F1E8',
  /** Ruban adhésif par défaut. */
  tape: '#F3E3A6',
  /** Ombre portée des photos. */
  shadow: '#0000004D',
  /** Étiquette « PAR AVION ». */
  airmail: '#1D4E9E',
  airmailAccent: '#C8443C',
} as const;

/** Couleurs fixes de quelques dessins (elles ne suivent pas la couleur choisie pour l'autocollant). */
export const ART_COLORS = {
  cone: '#E2A55B',
  coneDark: '#B97A34',
  cherry: '#D6453D',
  trunk: '#8A5A2B',
} as const;

// ---------------------------------------------------------------------------
// Hasard reproductible (fibres du papier, confettis)
// ---------------------------------------------------------------------------

/** Générateur de nombres « au hasard » toujours identiques pour une même graine (0 ≤ valeur < 1). */
export function seededRandom(seed: number): () => number {
  let state = Math.floor(seed) % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 48271) % 2147483647;
    return (state - 1) / 2147483646;
  };
}
