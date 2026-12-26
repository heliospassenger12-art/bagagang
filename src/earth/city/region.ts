/**
 * L'allure des immeubles selon la région du monde (toits de tuiles au sud, d'ardoise au nord…).
 * C'est un décor : les vraies couleurs de chaque maison ne sont dans aucune base libre.
 */
export interface RegionStyle {
  /** Part de toits gris (ardoise, zinc) parmi les toits en pente. */
  slate: number;
  /** Part de toits plats parmi les maisons et petits immeubles. */
  flat: number;
  /** Pente des toits (hauteur par mètre de demi-largeur). */
  slope: number;
  /** Part de toits à quatre pans. */
  hip: number;
  /** Sapins plutôt qu'arbres ronds. */
  firs: number;
}

type Box = readonly [west: number, south: number, east: number, north: number];
const inside = (lon: number, lat: number, [w, s, e, n]: Box) => lon >= w && lon <= e && lat >= s && lat <= n;

/** Du plus précis au plus large : la première boîte qui contient le lieu gagne. */
const REGIONS: readonly [Box, RegionStyle][] = [
  // Alsace et Vosges : grands toits de tuiles très pentus
  [[6.9, 47.4, 8.3, 49.1], { slate: 0.12, flat: 0.08, slope: 1, hip: 0.3, firs: 0.25 }],
  // Paris et sa région : zinc et ardoise
  [[1.4, 48.1, 3.4, 49.3], { slate: 0.86, flat: 0.16, slope: 0.72, hip: 0.45, firs: 0.02 }],
  // Bretagne, Normandie, Loire
  [[-5.3, 46.9, 1.4, 50.2], { slate: 0.9, flat: 0.06, slope: 0.85, hip: 0.3, firs: 0.05 }],
  // Nord de la France, Belgique, Pays-Bas
  [[1.4, 49.3, 7.2, 53.6], { slate: 0.45, flat: 0.16, slope: 0.85, hip: 0.25, firs: 0.08 }],
  // Alpes et Pyrénées françaises : chalets, sapins
  [[5.7, 44.6, 7.2, 46.5], { slate: 0.45, flat: 0.06, slope: 0.7, hip: 0.2, firs: 0.8 }],
  [[-1.5, 42.5, 2.6, 43.15], { slate: 0.55, flat: 0.06, slope: 0.7, hip: 0.3, firs: 0.6 }],
  // Moitié sud de la France
  [[-2, 42.3, 7.8, 46.9], { slate: 0.03, flat: 0.08, slope: 0.4, hip: 0.4, firs: 0.06 }],
  // Grèce et Cyclades : toits plats
  [[22.5, 34.7, 28.4, 39.4], { slate: 0, flat: 0.78, slope: 0.35, hip: 0.4, firs: 0.05 }],
  // Italie, Espagne, Portugal, Balkans
  [[-10, 35.8, 23, 46.2], { slate: 0.02, flat: 0.2, slope: 0.38, hip: 0.45, firs: 0.06 }],
  // Îles Britanniques
  [[-10.8, 49.8, 1.9, 60.9], { slate: 0.72, flat: 0.12, slope: 0.75, hip: 0.25, firs: 0.12 }],
  // Laponie et Grand Nord
  [[-25, 63.5, 45, 72], { slate: 0.6, flat: 0.12, slope: 0.6, hip: 0.1, firs: 0.97 }],
  // Pays nordiques
  [[4, 54.5, 32, 63.5], { slate: 0.42, flat: 0.14, slope: 0.75, hip: 0.25, firs: 0.6 }],
  // Allemagne, Suisse, Autriche, Europe centrale
  [[5.9, 45.7, 27, 54.9], { slate: 0.2, flat: 0.12, slope: 0.92, hip: 0.35, firs: 0.35 }],
  // Afrique du Nord, Proche-Orient
  [[-18, 10, 60, 36], { slate: 0, flat: 0.93, slope: 0.3, hip: 0.5, firs: 0 }],
  // Japon
  [[128, 30, 146, 46], { slate: 0.75, flat: 0.45, slope: 0.6, hip: 0.6, firs: 0.35 }],
  // Amérique du Nord
  [[-170, 24, -52, 72], { slate: 0.85, flat: 0.45, slope: 0.6, hip: 0.4, firs: 0.35 }],
  // Russie, Asie du Nord
  [[27, 50, 180, 78], { slate: 0.5, flat: 0.5, slope: 0.6, hip: 0.3, firs: 0.7 }],
];
const ELSEWHERE: RegionStyle = { slate: 0.25, flat: 0.55, slope: 0.45, hip: 0.45, firs: 0.05 };

export function regionStyle(lon: number, lat: number): RegionStyle {
  return REGIONS.find(([box]) => inside(lon, lat, box))?.[1] ?? ELSEWHERE;
}
