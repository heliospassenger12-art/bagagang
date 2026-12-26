/** Cadrer : quelle caméra montre la Terre entière, ou tous ces points, dans la place libre. */
import type { EarthCamera, EarthPadding } from './protocol';
import { angleBetween } from './flight';
import { toMercator } from './projector';

const RAD = Math.PI / 180;
/** Taille du monde à plat au zoom 0, en pixels (celle de MapLibre). */
const WORLD_SIZE = 512;

export interface Frame {
  width: number;
  height: number;
  padding: EarthPadding;
}

const room = ({ width, height, padding }: Frame) => ({
  width: Math.max(60, width - padding.left - padding.right),
  height: Math.max(60, height - padding.top - padding.bottom),
});

/** Zoom où le rayon du globe fait `pixels` à l'écran, quand on regarde la latitude `lat`. */
export function zoomForRadius(pixels: number, lat: number): number {
  return Math.log2((pixels * 2 * Math.PI * Math.cos(lat * RAD)) / WORLD_SIZE);
}

/** La Terre entière, avec un peu d'espace autour. */
export function worldZoom(frame: Frame, lat: number, fill = 0.455): number {
  const { width, height } = room(frame);
  return zoomForRadius(Math.min(width, height) * fill, lat);
}

/** Caméra qui montre tous les points ; `null` s'il n'y en a pas. */
export function frameFor(points: readonly (readonly [number, number])[], frame: Frame, maxZoom = 15.5, pitch = 0): EarthCamera | null {
  const first = points[0];
  if (!first) return null;
  let x = 0;
  let y = 0;
  let z = 0;
  for (const [lon, lat] of points) {
    x += Math.cos(lat * RAD) * Math.cos(lon * RAD);
    y += Math.cos(lat * RAD) * Math.sin(lon * RAD);
    z += Math.sin(lat * RAD);
  }
  const size = Math.hypot(x, y, z);
  const middle = size < 1e-6 ? { lon: first[0], lat: first[1] } : { lon: Math.atan2(y, x) / RAD, lat: Math.asin(z / size) / RAD };
  const { width, height } = room(frame);
  let reach = 0;
  for (const [lon, lat] of points) reach = Math.max(reach, angleBetween(middle, { lon, lat }));
  if (reach > 22) {
    // Vu de l'espace : le point le plus loin doit rester bien visible sur le globe.
    const share = Math.sin(Math.min(80, reach) * RAD);
    const world = worldZoom(frame, middle.lat);
    return { ...middle, zoom: Math.max(world, zoomForRadius((Math.min(width, height) * 0.42) / share, middle.lat)), pitch: 0 };
  }
  // De près : le rectangle qui contient tout, sur la carte à plat.
  let [west, north, east, south] = [9, 9, -9, -9];
  for (const [lon, lat] of points) {
    const near = lon + 360 * Math.round((middle.lon - lon) / 360);
    const [px, py] = toMercator(near, lat);
    west = Math.min(west, px);
    east = Math.max(east, px);
    north = Math.min(north, py);
    south = Math.max(south, py);
  }
  const lean = 1 - 0.45 * Math.sin(pitch * RAD);
  const zoom = Math.min(Math.log2((width * lean) / Math.max(1e-9, (east - west) * WORLD_SIZE)), Math.log2((height * lean) / Math.max(1e-9, (south - north) * WORLD_SIZE * Math.max(0.35, Math.cos(pitch * RAD)))));
  const cy = (north + south) / 2;
  return { lon: ((west + east) / 2) * 360 - 180, lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * cy))) / RAD, zoom: Math.min(maxZoom, zoom), pitch };
}
