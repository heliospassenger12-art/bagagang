/**
 * Couleurs de remplissage des icônes de la page du voyage (Planning, Envies, Billets…).
 *
 * L'icône pleine est peinte de cette couleur, puis son contour est tracé par-dessus dans la
 * couleur principale du thème : elle reste lisible sur le fond bleu clair comme sur le fond sombre.
 * Ce sont des couleurs d'illustration, identiques en mode clair et sombre (comme `brand.ts`).
 */
export const tileColors = {
  white: '#FFFFFF',
  yellow: '#FFD43B',
  orange: '#FF9F43',
  beige: '#E9D8B4',
  lightGray: '#D5DADF',
  offWhite: '#F6F1E7',
  red: '#EF4444',
  paleYellow: '#FFF1A8',
  /** Rose fluo de « Documents légaux » : la tuile doit sauter aux yeux (texte blanc lisible dessus). */
  flash: '#E6007E',
} as const;

export type TileColor = keyof typeof tileColors;
