import type { GeoPoint } from '@/domain/itinerary';
import { RECAP_BORDER, type RecapEarth } from '@/domain/recap';
import type { EarthCamera, EarthFrame, EarthLine } from '@/earth/protocol';
import type { EarthPicture } from '@/features/earth/earthMapTypes';
import { frameOfPoints, lonLat } from '@/features/earth/frames';
import { globeColors } from '@/ui/globeColors';

/** Ce que la Terre en 3D montre sur le résumé : un trajet, un endroit, ou une ville vue de biais. */
export interface RecapView {
  initial: EarthCamera;
  frame?: EarthFrame;
  lines: EarthLine[];
  /** Les étapes à pointer sur l'image ; aucune pour une ville, qui remplit tout le timbre. */
  spots: (readonly [number, number])[];
}

/** La carte est dessinée plus grande que le timbre : les noms y sont plus fins et l'image partagée reste nette. */
export const RECAP_SCALE = 2;
const CITY = { zoom: 14.7, pitch: 56 };
/** Un endroit seul (région, village, station) : le pays autour de lui, en degrés de part et d'autre. */
const AROUND = 5;
const PLACE_ZOOM = 4;

function countryAround({ latitude, longitude }: GeoPoint): GeoPoint[] {
  // Vers le pôle, les degrés de longitude se resserrent.
  const wide = AROUND / Math.max(0.2, Math.cos((latitude * Math.PI) / 180));
  return [-1, 1].map((side) => ({ latitude: latitude + side * AROUND, longitude: longitude + side * wide }));
}

/** `city` : le seul point du voyage est une ville connue du catalogue. */
export function recapView(points: readonly GeoPoint[], city: boolean): RecapView {
  const [first] = points;
  const spots = points.map(lonLat);
  const [lon, lat] = spots[0] ?? [0, 0];
  if (points.length > 1) {
    return {
      initial: { lon, lat, zoom: PLACE_ZOOM },
      frame: frameOfPoints(points, { maxZoom: 9, flat: true }),
      lines: [{ id: 'route', points: spots, color: globeColors.pins.city, width: 5, arc: true }],
      spots,
    };
  }
  if (first && city) return { initial: { lon, lat, ...CITY }, lines: [], spots: [] };
  return { initial: { lon, lat, zoom: PLACE_ZOOM }, frame: first && frameOfPoints(countryAround(first), { flat: true }), lines: [], spots };
}

/** L'image de la carte, ramenée à la taille du timbre. `null` si une étape n'y est pas : on garde alors le dessin. */
export function recapEarth(picture: EarthPicture | null, inner: { width: number; height: number }): RecapEarth | null {
  if (!picture) return null;
  const stops: RecapEarth['stops'] = [];
  for (const spot of picture.spots) {
    const [x, y] = spot ? [spot.x / RECAP_SCALE, spot.y / RECAP_SCALE] : [-1, -1];
    if (x < 0 || y < 0 || x > inner.width || y > inner.height) return null;
    stops.push({ x, y });
  }
  return { uri: picture.uri, stops, credit: picture.credit };
}

/** L'intérieur du timbre, sans sa bordure blanche. */
export const insideStamp = ({ width, height }: { width: number; height: number }) => ({ width: width - 2 * RECAP_BORDER, height: height - 2 * RECAP_BORDER });
