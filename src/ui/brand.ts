/**
 * Couleurs de la marque BagaGang (logo, écran de démarrage, icône).
 *
 * Elles sont fixes : identiques en mode clair et sombre, comme l'icône de l'app.
 * Les écrans, eux, utilisent toujours les couleurs du thème (`useTheme()`).
 * Lagon et Corail sont les mêmes que `primary` et `accent` du thème clair.
 */
export const brand = {
  name: 'BagaGang',
  /**
   * Le nom en trois morceaux : « Bag », le deuxième « a », « Gang ».
   * Sur fond clair : Lagon (ou Nuit), Soleil, Corail. Sur fond Lagon ou Nuit : Sable, Corail, Soleil.
   */
  wordmark: ['Bag', 'a', 'Gang'],
  colors: {
    /** Fond de l'écran de démarrage et de l'icône. */
    lagon: '#0A7E8C',
    /** Lagon plus profond, pour les ombres. */
    lagonDeep: '#06606B',
    corail: '#F2603F',
    soleil: '#FFC94A',
    sable: '#F7F4EF',
    /** Fond des illustrations (la bande de voyageurs, la valise). */
    creme: '#FEF3E7',
    nuit: '#0B1418',
  },
  /** Couleurs des voyageurs dessinés (mêmes teintes que l'illustration d'accueil). */
  people: {
    skinLight: '#F2B48C',
    skinMedium: '#E7A579',
    skinDark: '#8A5136',
    hair: '#1B2A33',
    straw: '#F2D3A6',
    khaki: '#E9CFA6',
    navy: '#1F3B57',
    teal: '#2E7F86',
    tealDark: '#1E5F66',
    orange: '#E8693F',
    cream: '#FBF3E6',
  },
  /** Pochettes et ciels du premier choix (`src/features/start/packLook.ts`) : mêmes teintes, plus claires ou plus profondes. */
  packs: {
    coralLight: '#FF9A78',
    coralDeep: '#C9452A',
    lagoonLight: '#5CC4CC',
    nightLight: '#4E7BA3',
    nightDeep: '#0E2034',
    dawnTop: '#FFD977',
    dawnMiddle: '#FFC08A',
    dawnBottom: '#FEE3CB',
    dayTop: '#2FA3AF',
    nightMiddle: '#12283D',
    sunDeep: '#E09A1F',
    sandLight: '#F3DDBD',
    sandDeep: '#C79A62',
    gloss: '#FFFFFF',
  },
  /** Police du logo (chargée par `useBrandFont`). */
  fontFamily: 'BagaGangFredoka',
} as const;
