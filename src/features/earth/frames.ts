import type { GeoPoint, MapRegion } from '@/domain/itinerary';
import type { EarthCamera, EarthFrame } from '@/earth/protocol';

/** En dessous de cette hauteur (degrés de latitude), on voit une ville : la carte se penche et montre les immeubles. */
const CITY_DEGREES = 0.12;
const CITY_PITCH = 45;
/** Une « zone » de carte (`regionForPoints`) garde déjà un bord autour des points ; la Terre a le sien. */
const REGION_MARGIN = 1.4;

/** Sans aucun point connu : l'Europe. */
export const EUROPE: EarthCamera = { lon: 8, lat: 47, zoom: 3.4 };

/** Toute la France, d'un coup d'œil. */
export const FRANCE: EarthFrame = { points: [[-4.8, 42.4], [8.2, 51.1]] };

export const lonLat = (point: GeoPoint): readonly [number, number] => [point.longitude, point.latitude];

/** Cadrer des points ; de près, la ville est vue de biais (`flat` : toujours vue du dessus). */
export function frameOfPoints(points: readonly GeoPoint[], { maxZoom = 16, flat = false } = {}): EarthFrame | undefined {
  if (points.length === 0) return undefined;
  const lats = points.map((point) => point.latitude);
  const city = Math.max(...lats) - Math.min(...lats) < CITY_DEGREES;
  return { points: points.map(lonLat), maxZoom, pitch: city && !flat ? CITY_PITCH : 0 };
}

/** La même chose depuis une « zone » de carte. */
export function frameOfRegion(region: MapRegion | null, options?: { maxZoom?: number; flat?: boolean }): EarthFrame | undefined {
  if (!region) return undefined;
  const { latitude, longitude } = region;
  const high = region.latitudeDelta / REGION_MARGIN / 2;
  const wide = region.longitudeDelta / REGION_MARGIN / 2;
  return frameOfPoints(
    [
      { latitude: latitude - high, longitude: longitude - wide },
      { latitude: latitude + high, longitude: longitude + wide },
    ],
    options,
  );
}

/** Le cadrage montré par une carte, et le dernier que son écran a demandé. */
export interface HeldFrame {
  frame: EarthFrame | undefined;
  asked: EarthFrame | undefined;
  about: string | undefined;
}

/**
 * Un nouveau cadrage recadre la carte. Sauf si la liste s'est seulement complétée (`about` : ce que la carte montre, pareil
 * qu'avant) alors que la personne avait déjà mené la carte ailleurs (`moved`) : on la lui laisse.
 */
export function holdFrame(held: HeldFrame, asked: EarthFrame | undefined, about: string | undefined, moved: boolean): HeldFrame {
  // Le même cadrage : la carte ne bouge pas, même si elle montre maintenant autre chose.
  if (held.asked === asked) return held.about === about ? held : { ...held, about };
  return { frame: moved && about !== undefined && about === held.about ? held.frame : asked, asked, about };
}

/** Vrai si une épingle tombe dans le coin en haut à droite d'une petite carte ainsi cadrée (largeur d'un téléphone). */
export function cornerTaken(frame: EarthFrame, pins: readonly { lon: number; lat: number }[], height: number): boolean {
  const lons = frame.points.map(([lon]) => lon);
  const lats = frame.points.map(([, lat]) => lat);
  const [west, east, south, north] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const wide = Math.max(1e-6, (east - west) * squeeze);
  const tall = Math.max(1e-6, north - south);
  const scale = Math.min(270 / wide, (height * 0.7) / tall);
  return pins.some(({ lon, lat }) => {
    const right = (lon - (west + east) / 2) * squeeze * scale;
    const up = (lat - (south + north) / 2) * scale;
    // Plus loin que le bord, l'épingle n'est de toute façon pas à l'écran.
    return right > 100 && right < 175 && up > height / 2 - 95 && up < height / 2;
  });
}
