/**
 * Couleurs de la marque BagaGang (logo, écran de démarrage, icône).
 *
 * Elles sont fixes : identiques en mode clair et sombre, comme l'icône de l'app.
 * Les écrans, eux, utilisent toujours les couleurs du thème (`useTheme()`).
 * Lagon et Corail sont les mêmes que `primary` et `accent` du thème clair.
 */
export const brand = {
  name: 'BagaGang',
  /** Le nom en deux morceaux : « Gang » prend la couleur Soleil. */
  wordmark: ['Baga', 'Gang'],
  colors: {
    /** Fond de l'écran de démarrage et de l'icône. */
    lagon: '#0A7E8C',
    /** Lagon plus profond, pour les ombres. */
    lagonDeep: '#06606B',
    corail: '#F2603F',
    soleil: '#FFC94A',
    sable: '#F7F4EF',
    nuit: '#0B1418',
  },
  /** Police du logo (chargée par `useBrandFont`). */
  fontFamily: 'BagaGangFredoka',
} as const;
