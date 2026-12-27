/**
 * Le monde de couleurs de chaque envie de « Où partir ? » : celui de son affiche (`assets/images/envies/`).
 * Couleurs d'illustration, identiques en mode clair et sombre (comme `brand.ts`).
 *
 * `sky` prolonge le haut de l'affiche (relevé par `docs/envies/installer.py`) ; `deep` : le fond des panneaux, on y écrit en
 * sable ; `pop` : la touche vive, on y écrit en nuit.
 */
export interface EnvieColors {
  sky: string;
  deep: string;
  pop: string;
}

export const envieColors = {
  'cartes-postales': { sky: '#E8AAA6', deep: '#8E2F3C', pop: '#FFC94A' },
  mer: { sky: '#F9DFA4', deep: '#0A6573', pop: '#FFB84D' },
  montagne: { sky: '#E7A3A7', deep: '#5B2E6B', pop: '#FFB067' },
  'grand-nord': { sky: '#152C46', deep: '#0F2A45', pop: '#5BE3B5' },
  villes: { sky: '#F6C17B', deep: '#A23A1C', pop: '#FFD24F' },
  iles: { sky: '#ABD1C8', deep: '#114A73', pop: '#93DE72' },
  histoire: { sky: '#D67B61', deep: '#6E2A1A', pop: '#FFC15A' },
  nature: { sky: '#D0DCCF', deep: '#2F5B2C', pop: '#FFD95A' },
  vignobles: { sky: '#EEBC7F', deep: '#5A1B3A', pop: '#F9B84C' },
  'hors-sentiers': { sky: '#F08887', deep: '#0F4A41', pop: '#FF9DB0' },
} as const satisfies Record<string, EnvieColors>;
