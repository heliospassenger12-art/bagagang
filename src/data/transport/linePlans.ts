/** FABRIQUÉ par docs/transports/direct/osm.py depuis OpenStreetMap (ODbL). Ne pas modifier à la main. */
import type { LiveKind } from '@/domain/liveTransit';

export interface LinePlan {
  /** Nom du plan (`public/transit/<id>.json`) et de l’adresse (`/live/<id>`). */
  id: string;
  /** Clé dans `DESTINATIONS`, si la ville y est. */
  cityKey: string | null;
  city: string;
  /** Où s’ouvre la carte (latitude, longitude) : là où les lignes se croisent, près du centre. */
  at: readonly [number, number];
  radiusKm: number;
  /** Nombre de lignes de chaque genre. */
  lines: Partial<Record<LiveKind, number>>;
}

export const LINE_PLANS_DATE = '2026-12-26';

export const LINE_PLANS: readonly LinePlan[] = [
  { id: 'lyon', cityKey: 'lyon', city: 'Lyon', at: [45.7576, 4.8331], radiusKm: 20, lines: { metro: 4, tram: 8, funicular: 2, boat: 1 } },
  { id: 'strasbourg', cityKey: 'strasbourg', city: 'Strasbourg', at: [48.5840, 7.7446], radiusKm: 20, lines: { tram: 6 } },
  { id: 'paris', cityKey: 'paris', city: 'Paris', at: [48.8578, 2.3475], radiusKm: 20, lines: { metro: 17, tram: 12, funicular: 1, boat: 3 } },
  { id: 'marseille', cityKey: 'marseille', city: 'Marseille', at: [43.2947, 5.3737], radiusKm: 17, lines: { metro: 2, tram: 3, boat: 5 } },
  { id: 'nice', cityKey: 'nice', city: 'Nice', at: [43.7001, 7.2667], radiusKm: 17, lines: { tram: 4 } },
  { id: 'toulouse', cityKey: 'toulouse', city: 'Toulouse', at: [43.6060, 1.4484], radiusKm: 17, lines: { metro: 2, tram: 1, cable: 1 } },
  { id: 'rome', cityKey: 'rome', city: 'Rome', at: [41.8952, 12.4810], radiusKm: 17, lines: { metro: 4, tram: 6, train: 1, boat: 1 } },
  { id: 'barcelone', cityKey: 'barcelone', city: 'Barcelone', at: [41.3877, 2.1692], radiusKm: 18, lines: { metro: 14, tram: 6, funicular: 3, cable: 2, boat: 1 } },
  { id: 'lisbonne', cityKey: 'lisbonne', city: 'Lisbonne', at: [38.7063, -9.1453], radiusKm: 17, lines: { metro: 4, tram: 9, funicular: 4, boat: 7 } },
  { id: 'londres', cityKey: 'londres', city: 'Londres', at: [51.5066, -0.1230], radiusKm: 22, lines: { metro: 12, tram: 2, cable: 1, boat: 10 } },
  { id: 'madrid', cityKey: 'madrid', city: 'Madrid', at: [40.4170, -3.7032], radiusKm: 19, lines: { metro: 13, tram: 3 } },
  { id: 'amsterdam', cityKey: 'amsterdam', city: 'Amsterdam', at: [52.3775, 4.9010], radiusKm: 17, lines: { metro: 5, tram: 18, boat: 9 } },
  { id: 'berlin', cityKey: 'berlin', city: 'Berlin', at: [52.5202, 13.3859], radiusKm: 21, lines: { metro: 9, tram: 19, train: 16, boat: 1 } },
  { id: 'prague', cityKey: 'prague', city: 'Prague', at: [50.0840, 14.4240], radiusKm: 17, lines: { metro: 3, tram: 38, funicular: 1, boat: 4 } },
  { id: 'vienne', cityKey: 'vienne', city: 'Vienne', at: [48.2085, 16.3719], radiusKm: 18, lines: { metro: 5, tram: 30 } },
  { id: 'budapest', cityKey: 'budapest', city: 'Budapest', at: [47.4977, 19.0415], radiusKm: 17, lines: { metro: 4, tram: 39, train: 5, funicular: 1, cable: 1 } },
  { id: 'milan', cityKey: 'milan', city: 'Milan', at: [45.4637, 9.1885], radiusKm: 18, lines: { metro: 5, tram: 17 } },
  { id: 'florence', cityKey: 'florence', city: 'Florence', at: [43.7766, 11.2493], radiusKm: 17, lines: { tram: 2 } },
  { id: 'venise', cityKey: 'venise', city: 'Venise', at: [45.4374, 12.3354], radiusKm: 17, lines: { tram: 2, funicular: 1, boat: 22 } },
  { id: 'bruxelles', cityKey: 'bruxelles', city: 'Bruxelles', at: [50.8503, 4.3520], radiusKm: 17, lines: { metro: 4, tram: 19, boat: 1 } },
  { id: 'porto', cityKey: 'porto', city: 'Porto', at: [41.1523, -8.6092], radiusKm: 17, lines: { metro: 6, tram: 3, funicular: 1, boat: 1 } },
  { id: 'naples', cityKey: 'naples', city: 'Naples', at: [40.8397, 14.2524], radiusKm: 17, lines: { metro: 3, tram: 4, train: 5, funicular: 4 } },
  { id: 'toulon', cityKey: 'toulon', city: 'Toulon', at: [43.1201, 5.9307], radiusKm: 17, lines: { cable: 1, boat: 4 } },
  { id: 'montpellier', cityKey: 'montpellier', city: 'Montpellier', at: [43.6084, 3.8798], radiusKm: 17, lines: { tram: 6 } },
  { id: 'nantes', cityKey: 'nantes', city: 'Nantes', at: [47.2146, -1.5559], radiusKm: 17, lines: { tram: 5, boat: 4 } },
  { id: 'lille', cityKey: 'lille', city: 'Lille', at: [50.6375, 3.0710], radiusKm: 17, lines: { metro: 2, tram: 3 } },
  { id: 'brest', cityKey: 'brest', city: 'Brest', at: [48.3903, -4.4852], radiusKm: 17, lines: { tram: 2, cable: 1 } },
  { id: 'mulhouse', cityKey: 'mulhouse', city: 'Mulhouse', at: [47.7495, 7.3404], radiusKm: 17, lines: { tram: 4 } },
  { id: 'grenoble', cityKey: null, city: 'Grenoble', at: [45.1889, 5.7194], radiusKm: 17, lines: { tram: 5 } },
  { id: 'rennes', cityKey: null, city: 'Rennes', at: [48.1146, -1.6805], radiusKm: 17, lines: { metro: 2 } },
  { id: 'saint-etienne', cityKey: null, city: 'Saint-Étienne', at: [45.4387, 4.3874], radiusKm: 17, lines: { tram: 3 } },
  { id: 'rouen', cityKey: null, city: 'Rouen', at: [49.4485, 1.1003], radiusKm: 17, lines: { metro: 1, boat: 1 } },
  { id: 'le-havre', cityKey: null, city: 'Le Havre', at: [49.4933, 0.1086], radiusKm: 17, lines: { tram: 3, funicular: 1 } },
  { id: 'reims', cityKey: null, city: 'Reims', at: [49.2543, 4.0308], radiusKm: 17, lines: { tram: 2 } },
  { id: 'dijon', cityKey: null, city: 'Dijon', at: [47.3238, 5.0342], radiusKm: 17, lines: { tram: 2 } },
  { id: 'besancon', cityKey: null, city: 'Besançon', at: [47.2405, 6.0231], radiusKm: 17, lines: { tram: 2 } },
  { id: 'angers', cityKey: null, city: 'Angers', at: [47.4690, -0.5497], radiusKm: 17, lines: { tram: 3 } },
  { id: 'tours', cityKey: null, city: 'Tours', at: [47.3889, 0.6894], radiusKm: 17, lines: { tram: 1 } },
  { id: 'orleans', cityKey: null, city: 'Orléans', at: [47.9015, 1.9028], radiusKm: 17, lines: { tram: 2 } },
  { id: 'le-mans', cityKey: null, city: 'Le Mans', at: [48.0010, 0.1974], radiusKm: 17, lines: { tram: 2 } },
  { id: 'caen', cityKey: null, city: 'Caen', at: [49.1837, -0.3603], radiusKm: 17, lines: { tram: 3 } },
  { id: 'clermont-ferrand', cityKey: null, city: 'Clermont-Ferrand', at: [45.7806, 3.0850], radiusKm: 17, lines: { tram: 1 } },
  { id: 'valenciennes', cityKey: null, city: 'Valenciennes', at: [50.3584, 3.5225], radiusKm: 17, lines: { tram: 2 } },
  { id: 'avignon', cityKey: null, city: 'Avignon', at: [43.9426, 4.8060], radiusKm: 17, lines: { tram: 1 } },
  { id: 'aubagne', cityKey: null, city: 'Aubagne', at: [43.2958, 5.5658], radiusKm: 17, lines: { tram: 1 } },
  { id: 'new-york', cityKey: 'new-york', city: 'New York', at: [40.7546, -73.9881], radiusKm: 22, lines: { metro: 28, tram: 1, cable: 1, boat: 20 } },
  { id: 'istanbul', cityKey: 'istanbul', city: 'Istanbul', at: [41.0174, 28.9732], radiusKm: 22, lines: { metro: 12, tram: 7, funicular: 2, cable: 2, boat: 6 } },
  { id: 'athenes', cityKey: 'athenes', city: 'Athènes', at: [37.9763, 23.7258], radiusKm: 17, lines: { metro: 3, tram: 2, funicular: 1 } },
  { id: 'dublin', cityKey: 'dublin', city: 'Dublin', at: [53.3488, -6.2599], radiusKm: 17, lines: { tram: 2 } },
  { id: 'munich', cityKey: 'munich', city: 'Munich', at: [48.1377, 11.5765], radiusKm: 19, lines: { metro: 8, tram: 18 } },
  { id: 'copenhague', cityKey: 'copenhague', city: 'Copenhague', at: [55.6800, 12.5859], radiusKm: 17, lines: { metro: 4, tram: 2, train: 7, boat: 2 } },
  { id: 'seville', cityKey: 'seville', city: 'Séville', at: [37.3818, -5.9944], radiusKm: 17, lines: { metro: 1, tram: 1 } },
  { id: 'edimbourg', cityKey: 'edimbourg', city: 'Édimbourg', at: [55.9517, -3.1982], radiusKm: 17, lines: { tram: 1 } },
  { id: 'stockholm', cityKey: 'stockholm', city: 'Stockholm', at: [59.3316, 18.0614], radiusKm: 17, lines: { metro: 7, tram: 7, boat: 11 } },
  { id: 'cracovie', cityKey: 'cracovie', city: 'Cracovie', at: [50.0637, 19.9333], radiusKm: 17, lines: { tram: 24 } },
  { id: 'palma', cityKey: 'palma', city: 'Palma de Majorque', at: [39.5765, 2.6545], radiusKm: 17, lines: { metro: 2 } },
  { id: 'valence', cityKey: 'valence', city: 'Valence', at: [39.4677, -0.3775], radiusKm: 17, lines: { metro: 6, tram: 4 } },
  { id: 'malaga', cityKey: 'malaga', city: 'Malaga', at: [36.7176, -4.4235], radiusKm: 17, lines: { tram: 2 } },
  { id: 'hambourg', cityKey: 'hambourg', city: 'Hambourg', at: [53.5524, 9.9937], radiusKm: 17, lines: { metro: 4, train: 4, boat: 8 } },
];
