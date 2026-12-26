/**
 * Couleurs du globe dessiné (« Le globe »).
 *
 * Ce sont des couleurs d'illustration, identiques en mode clair et sombre (comme `tileColors`) :
 * la mer reste bleue et les pays pastel, quel que soit le thème.
 */
export const globeColors = {
  /** Mer : du clair (en haut à gauche, côté lumière) au profond. */
  oceanLight: '#A6E3F7',
  ocean: '#5CC3EC',
  oceanDeep: '#2F9BD6',
  /** Contour épais du globe, façon dessin. */
  outline: '#153B52',
  /** Halo autour du globe. */
  halo: '#D7F3FF',
  /** Pays : cinq pastels (deux voisins n'ont jamais le même), puis la glace. */
  land: ['#BFE8A3', '#FFE48F', '#FFC9A8', '#F9BCD7', '#D2C1F7', '#FFFFFF'],
  /** Côtes et frontières. */
  coast: '#2C7A63',
  border: '#FFFFFF',
  /** Route d'un road trip : trait sombre en pointillés sur un liseré clair (lisible sur terre comme sur mer). */
  route: '#22313F',
  routeCasing: '#FFFFFF',
  /** Sol neutre quand on est trop près pour dessiner les côtes (papier le jour, ardoise la nuit). */
  plateau: '#F6EDD2',
  plateauNight: '#1B2932',
  /** Cercles de distance autour d'une ville, et leurs chiffres. */
  grid: '#CDB97F',
  gridNight: '#41586A',
  ringText: '#7A6A3A',
  ringTextNight: '#A9BECD',
  /** Reflet et ombre. */
  shine: '#FFFFFF',
  shadow: '#0B1418',
  /** Décor. */
  cloud: '#FFFFFF',
  star: '#FFD43B',
  /** Épingles : une couleur par famille, icône et bord blancs. */
  pinBorder: '#FFFFFF',
  onPin: '#FFFFFF',
  pins: {
    city: '#F2603F',
    idea: '#E6007E',
    sights: '#F2603F',
    museums: '#7B5BD6',
    nature: '#2FA36B',
    water: '#1E88E5',
    fun: '#FF9F1C',
    food: '#D6453D',
    out: '#C2409B',
    /** Étape d'un itinéraire ou d'un road trip : le lagon de la marque. */
    step: '#0A7E8C',
    /** Stations de ski. */
    ski: '#3AA7D8',
    /** Groupe de lieux de genres différents. */
    mixed: '#3D5A6C',
  },
} as const;

export type GlobePinColor = keyof typeof globeColors.pins;
