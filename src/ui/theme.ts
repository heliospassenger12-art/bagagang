/**
 * Thème d'Escale : couleurs (clair et sombre), espacements, arrondis,
 * tailles de texte et ombres.
 *
 * C'est le SEUL fichier de l'app qui contient des couleurs « en dur ».
 * Partout ailleurs on lit le thème avec `useTheme()` : changer une valeur ici
 * la change donc dans tous les écrans, en clair comme en sombre.
 */
import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

export interface ThemeColors {
  /** Fond des écrans. */
  background: string;
  /** Fond des cartes, des champs et des feuilles. */
  surface: string;
  /** Fond discret : pastilles neutres, zones en retrait. */
  surfaceAlt: string;
  border: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  /** Couleur principale : bleu lagon. */
  primary: string;
  onPrimary: string;
  primarySoft: string;
  /** Couleur d'accent : corail, à utiliser avec parcimonie. */
  accent: string;
  onAccent: string;
  accentSoft: string;
  success: string;
  onSuccess: string;
  successSoft: string;
  warning: string;
  onWarning: string;
  warningSoft: string;
  danger: string;
  onDanger: string;
  dangerSoft: string;
  /** Élément privé (cadenas, violet). */
  private: string;
  privateSoft: string;
  /** Élément partagé avec le groupe (personnes, vert). */
  shared: string;
  sharedSoft: string;
  /** Élément partagé avec certaines personnes (ambre). */
  custom: string;
  customSoft: string;
  /** Les mêmes couleurs, un peu plus foncées en clair, pour un TEXTE ou une icône : lisibles par tout le monde (4,5 pour 1). */
  primaryInk: string;
  accentInk: string;
  successInk: string;
  warningInk: string;
  dangerInk: string;
  privateInk: string;
  /** Voile sombre derrière les feuilles et les fenêtres. */
  overlay: string;
  /** Voile posé sur une photo pour garder le texte lisible. */
  scrim: string;
  /** Texte clair posé sur une photo ou un voile sombre (identique en clair et en sombre). */
  onMedia: string;
  /** Fond inversé (bandeau d'information). */
  inverseSurface: string;
  onInverseSurface: string;
  /** Surbrillance d'une ligne pendant l'appui. */
  pressed: string;
}

export const lightColors: ThemeColors = {
  background: '#F7F4EF',
  surface: '#FFFFFF',
  surfaceAlt: '#EFEAE2',
  border: '#E4DDD2',
  text: '#12222B',
  textSecondary: '#5B6972',
  textTertiary: '#5F6C75',
  primary: '#0A7E8C',
  onPrimary: '#FFFFFF',
  primarySoft: '#DFF1F3',
  accent: '#F2603F',
  onAccent: '#FFFFFF',
  accentSoft: '#FDE6DF',
  success: '#1E9E6A',
  onSuccess: '#FFFFFF',
  successSoft: '#DDF3E9',
  warning: '#B87A00',
  onWarning: '#FFFFFF',
  warningSoft: '#FBEFD2',
  danger: '#D6453D',
  onDanger: '#FFFFFF',
  dangerSoft: '#FBE1DF',
  private: '#6B5BD2',
  privateSoft: '#ECE9FB',
  shared: '#1E9E6A',
  sharedSoft: '#DDF3E9',
  custom: '#B87A00',
  customSoft: '#FBEFD2',
  primaryInk: '#08717E',
  accentInk: '#BC3919',
  successInk: '#147A50',
  warningInk: '#8F5E00',
  dangerInk: '#B9302A',
  privateInk: '#6251CB',
  overlay: 'rgba(0,0,0,0.45)',
  scrim: 'rgba(0,0,0,0.38)',
  onMedia: '#FFFFFF',
  inverseSurface: '#12222B',
  onInverseSurface: '#FFFFFF',
  pressed: 'rgba(18,34,43,0.06)',
};

export const darkColors: ThemeColors = {
  background: '#0B1418',
  surface: '#152229',
  surfaceAlt: '#1E2E36',
  border: '#2A3B44',
  text: '#F2F6F7',
  textSecondary: '#9FB0B8',
  textTertiary: '#8BA0A9',
  primary: '#35B8C6',
  onPrimary: '#062A30',
  primarySoft: '#10343A',
  accent: '#FF8466',
  onAccent: '#3A0F05',
  accentSoft: '#3D1F18',
  success: '#4CC38A',
  onSuccess: '#06281A',
  successSoft: '#123226',
  warning: '#F2B84B',
  onWarning: '#3A2D10',
  warningSoft: '#3A2D10',
  danger: '#FF6F66',
  onDanger: '#3F0D0A',
  dangerSoft: '#3F1917',
  private: '#A99BFF',
  privateSoft: '#2A2552',
  shared: '#4CC38A',
  sharedSoft: '#123226',
  custom: '#F2B84B',
  customSoft: '#3A2D10',
  primaryInk: '#35B8C6',
  accentInk: '#FF8466',
  successInk: '#4CC38A',
  warningInk: '#F2B84B',
  dangerInk: '#FF6F66',
  privateInk: '#A99BFF',
  overlay: 'rgba(0,0,0,0.6)',
  scrim: 'rgba(0,0,0,0.45)',
  onMedia: '#FFFFFF',
  inverseSurface: '#F2F6F7',
  onInverseSurface: '#0B1418',
  pressed: 'rgba(242,246,247,0.08)',
};

/** Espacements (en points). Toujours préférer ces valeurs à un nombre libre. */
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export type SpacingKey = keyof typeof spacing;

/** Arrondis. `pill` = complètement arrondi (pastilles, boutons ronds). */
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;
export type RadiusKey = keyof typeof radius;

export type FontWeight = '400' | '500' | '600' | '700';

export interface TypographyStyle {
  fontSize: number;
  lineHeight: number;
  fontWeight: FontWeight;
  letterSpacing: number;
}

/**
 * Tailles de texte, calquées sur celles d'iOS (police système).
 * `lineHeight` suit la taille pour que le texte respire quand l'utilisateur
 * agrandit les caractères dans les réglages du téléphone.
 */
export const typography = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: 0.3 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: 0.3 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: 0.2 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400', letterSpacing: -0.2 },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400', letterSpacing: -0.2 },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: -0.1 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0 },
} as const satisfies Record<string, TypographyStyle>;
export type TypographyVariant = keyof typeof typography;

export interface ThemeShadows {
  none: ViewStyle;
  /** Très léger : pastille sélectionnée. */
  sm: ViewStyle;
  /** Cartes. */
  md: ViewStyle;
  /** Éléments flottants : bouton flottant, bandeau, feuille. */
  lg: ViewStyle;
}

// `boxShadow` fonctionne à l'identique sur iPhone, Android et web.
const lightShadows: ThemeShadows = {
  none: {},
  sm: { boxShadow: '0 1px 3px rgba(18,34,43,0.10)' },
  md: { boxShadow: '0 4px 14px rgba(18,34,43,0.08)' },
  lg: { boxShadow: '0 10px 28px rgba(18,34,43,0.18)' },
};

// En sombre une ombre ne se voit pas sur un fond presque noir : les cartes
// utilisent un filet (voir `elevation`). Seuls les éléments flottants en gardent une.
const darkShadows: ThemeShadows = {
  none: {},
  sm: {},
  md: {},
  lg: { boxShadow: '0 10px 28px rgba(0,0,0,0.55)' },
};

export interface Theme {
  /** `true` pour le thème sombre. */
  dark: boolean;
  scheme: 'light' | 'dark';
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  shadow: ThemeShadows;
}

export const lightTheme: Theme = {
  dark: false,
  scheme: 'light',
  colors: lightColors,
  spacing,
  radius,
  typography,
  shadow: lightShadows,
};

export const darkTheme: Theme = {
  dark: true,
  scheme: 'dark',
  colors: darkColors,
  spacing,
  radius,
  typography,
  shadow: darkShadows,
};

/**
 * « Plus de contraste » : réglage de l'app, ou celui du téléphone. Mêmes teintes, plus foncées en clair, plus claires en sombre, et des bords
 * bien visibles.
 */
const contrastLight: Partial<ThemeColors> = {
  text: '#08141A',
  textSecondary: '#3B474E',
  textTertiary: '#465259',
  border: '#857D70',
  primary: '#07616C',
  primaryInk: '#07616C',
  accent: '#B93616',
  accentInk: '#A93012',
  success: '#0F6843',
  successInk: '#0F6843',
  warning: '#7A5000',
  warningInk: '#7A5000',
  danger: '#A82720',
  dangerInk: '#A82720',
  private: '#5140B8',
  privateInk: '#5140B8',
  shared: '#0F6843',
  custom: '#7A5000',
  scrim: 'rgba(0,0,0,0.6)',
};
const contrastDark: Partial<ThemeColors> = {
  text: '#FFFFFF',
  textSecondary: '#CBD6DB',
  textTertiary: '#B4C2C8',
  border: '#7D929C',
  scrim: 'rgba(0,0,0,0.65)',
};
export const contrastLightTheme: Theme = { ...lightTheme, colors: { ...lightColors, ...contrastLight } };
export const contrastDarkTheme: Theme = { ...darkTheme, colors: { ...darkColors, ...contrastDark } };

/** Épaisseur d'un filet (le trait le plus fin que l'écran sait afficher). */
export const hairline = StyleSheet.hairlineWidth;

/**
 * Relief d'une surface : ombre douce en clair, filet en sombre.
 * À combiner avec `backgroundColor: theme.colors.surface`.
 */
export function elevation(theme: Theme, level: 'sm' | 'md' | 'lg' = 'md'): ViewStyle {
  if (theme.dark) {
    return { ...theme.shadow[level], borderWidth: hairline, borderColor: theme.colors.border };
  }
  return theme.shadow[level];
}

/** Style de texte prêt à l'emploi pour une variante, ex. `textStyle('headline')`. */
export function textStyle(variant: TypographyVariant): TextStyle {
  return typography[variant];
}

const INK_DARK = '#12222B';
const INK_LIGHT = '#FFFFFF';

/**
 * Couleur de texte lisible (claire ou foncée) sur une couleur de fond donnée
 * en hexadécimal, ex. la couleur d'avatar d'un participant.
 */
export function readableOn(hexColor: string): string {
  const hex = hexColor.trim().replace('#', '');
  const full = hex.length === 3 ? hex.replace(/./g, (char) => char + char) : hex;
  if (!/^[0-9a-fA-F]{6}/.test(full)) return INK_LIGHT;
  const red = parseInt(full.slice(0, 2), 16);
  const green = parseInt(full.slice(2, 4), 16);
  const blue = parseInt(full.slice(4, 6), 16);
  // Luminosité perçue (l'œil est plus sensible au vert qu'au bleu).
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
  return luminance > 0.62 ? INK_DARK : INK_LIGHT;
}
