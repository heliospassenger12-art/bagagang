import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { Gabarito_700Bold } from '@expo-google-fonts/gabarito/700Bold';
import { Gabarito_900Black } from '@expo-google-fonts/gabarito/900Black';
import { Unbounded_800ExtraBold } from '@expo-google-fonts/unbounded/800ExtraBold';
import type { FontSource } from 'expo-font';
import { Platform } from 'react-native';

import type { Theme, TypographyVariant } from './theme';

/**
 * Les typographies à comparer (nuit du 27/12) : « a » est celle d'aujourd'hui, servie à tout le monde. Sur le site, l'adresse
 * `?typo=b`, `c` ou `d` montre les autres sur CE navigateur seulement (`?typo=a` revient). Une fois le choix fait par le
 * propriétaire, ne garder que la gagnante et retirer les autres polices de `package.json`.
 */
interface Face {
  /** Logo et grands titres de marque ; `scale` ramène une police large à la même largeur que les autres. */
  brand: FontSource;
  brandScale: number;
  /** Titres d'écran et de bloc ; `null` : la police du téléphone. */
  title: FontSource | null;
  titleScale: number;
  tracking: number;
  /** Petits titres et boutons. */
  headline: FontSource | null;
}

export const FACES = {
  a: { brand: Fredoka_700Bold, brandScale: 1, title: null, titleScale: 1, tracking: 0, headline: null },
  b: { brand: BricolageGrotesque_800ExtraBold, brandScale: 1.04, title: BricolageGrotesque_800ExtraBold, titleScale: 1.03, tracking: -0.5, headline: BricolageGrotesque_700Bold },
  c: { brand: Unbounded_800ExtraBold, brandScale: 0.8, title: BricolageGrotesque_800ExtraBold, titleScale: 1.03, tracking: -0.5, headline: BricolageGrotesque_700Bold },
  d: { brand: Gabarito_900Black, brandScale: 1.05, title: Gabarito_900Black, titleScale: 1.04, tracking: -0.1, headline: Gabarito_700Bold },
} satisfies Record<string, Face>;
export type FaceKey = keyof typeof FACES;

const KEPT = 'bagagang.typo';

function chosenKey(): FaceKey {
  if (Platform.OS !== 'web') return 'a';
  try {
    const web = globalThis as { location?: { search?: string }; localStorage?: { getItem(key: string): string | null; setItem(key: string, value: string): void } };
    const asked = new URLSearchParams(web.location?.search ?? '').get('typo');
    if (asked && asked in FACES) web.localStorage?.setItem(KEPT, asked);
    const kept = web.localStorage?.getItem(KEPT);
    return kept && kept in FACES ? (kept as FaceKey) : 'a';
  } catch {
    return 'a';
  }
}

export const faceKey: FaceKey = chosenKey();
export const face: Face = FACES[faceKey];

export const TITLE_FONT = 'BagaGangTitre';
export const HEADLINE_FONT = 'BagaGangIntertitre';

const TITLES: readonly TypographyVariant[] = ['largeTitle', 'title', 'title2'];

/** Le thème, avec les titres dans la police choisie (`theme` inchangé si elle garde celle du téléphone). */
export function withFace(theme: Theme, chosen: Pick<Face, 'title' | 'titleScale' | 'tracking' | 'headline'>): Theme {
  if (!chosen.title && !chosen.headline) return theme;
  const typography = { ...theme.typography } as Record<TypographyVariant, Theme['typography'][TypographyVariant] & { fontFamily?: string }>;
  if (chosen.title) {
    for (const key of TITLES) {
      const from = theme.typography[key];
      // Une seule graisse par fichier : le navigateur ne doit pas l'épaissir encore.
      typography[key] = { ...from, fontFamily: TITLE_FONT, fontWeight: '400', fontSize: Math.round(from.fontSize * chosen.titleScale), letterSpacing: chosen.tracking } as never;
    }
  }
  if (chosen.headline) typography.headline = { ...theme.typography.headline, fontFamily: HEADLINE_FONT, fontWeight: '400', letterSpacing: 0 } as never;
  return { ...theme, typography: typography as unknown as Theme['typography'] };
}
