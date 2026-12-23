/**
 * Carte du site (navigateur) : calculs PURS pour poser les carreaux d'OpenStreetMap et retrouver le point
 * touché. Projection habituelle des cartes en ligne (« Web Mercator », carreaux de 256 px).
 *
 * Confidentialité : chaque carreau demandé dit au serveur quelle zone on regarde. On ne demande donc jamais
 * un carreau de rue seul : au plus près, ils partent par GROUPES de 2 × 2 (≈ 1 km de côté sous nos
 * latitudes), et de plus près encore on agrandit les mêmes carreaux (`MAX_TILE_ZOOM`). Le serveur connaît le
 * quartier affiché, jamais le point posé ni l'adresse. Tests : mapTiles.test.ts.
 */
import { toGeoPoint, type GeoPoint } from './itinerary';

export const TILE_SIZE = 256;
export const MIN_MAP_ZOOM = 3;
export const MAX_MAP_ZOOM = 18;
/** Au-delà, on agrandit les carreaux déjà là au lieu d'en demander de plus précis. */
export const MAX_TILE_ZOOM = 16;
const MAX_LATITUDE = 85.0511;

/** Position sur la carte du monde, en pixels, au zoom donné. */
export interface WorldPoint {
  x: number;
  y: number;
}

export function clampZoom(zoom: number): number {
  return Math.min(MAX_MAP_ZOOM, Math.max(MIN_MAP_ZOOM, zoom));
}

export function toWorld(point: GeoPoint, zoom: number): WorldPoint {
  const size = TILE_SIZE * 2 ** zoom;
  const latitude = Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, point.latitude));
  const sin = Math.sin((latitude * Math.PI) / 180);
  return {
    x: ((point.longitude + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

export function fromWorld(world: WorldPoint, zoom: number): GeoPoint | null {
  const size = TILE_SIZE * 2 ** zoom;
  const x = ((world.x % size) + size) % size;
  const y = Math.max(0, Math.min(size, world.y));
  const latitude = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI;
  return toGeoPoint(latitude, (x / size) * 360 - 180);
}

/** Zoom qui montre à peu près `longitudeDelta` degrés dans `width` pixels. */
export function zoomForDelta(longitudeDelta: number, width: number): number {
  if (!(longitudeDelta > 0) || !(width > 0)) return MIN_MAP_ZOOM;
  return clampZoom(Math.log2((width * 360) / (TILE_SIZE * longitudeDelta)));
}

export interface MapView {
  center: GeoPoint;
  zoom: number;
}

export interface MapTile {
  key: string;
  z: number;
  /** Colonne ramenée dans le monde (0 … 2^z − 1). */
  x: number;
  y: number;
  /** Position et taille à l'écran, en pixels. */
  left: number;
  top: number;
  size: number;
}

/** Carreaux à afficher pour cette vue, déjà placés à l'écran. */
export function visibleTiles(view: MapView, width: number, height: number): MapTile[] {
  if (!(width > 0) || !(height > 0)) return [];
  const z = Math.min(MAX_TILE_ZOOM, Math.max(0, Math.round(view.zoom)));
  const size = TILE_SIZE * 2 ** (view.zoom - z);
  const center = toWorld(view.center, view.zoom);
  const originX = center.x - width / 2;
  const originY = center.y - height / 2;
  const count = 2 ** z;
  // Au plus près : bords alignés sur des groupes de 2 × 2 (voir l'en-tête).
  const step = z === MAX_TILE_ZOOM ? 2 : 1;
  const down = (value: number) => Math.floor(value / step) * step;
  const up = (value: number) => down(value) + step - 1;
  const tiles: MapTile[] = [];
  for (let y = Math.max(0, down(Math.floor(originY / size))); y <= Math.min(count - 1, up(Math.floor((originY + height) / size))); y += 1) {
    for (let x = down(Math.floor(originX / size)); x <= up(Math.floor((originX + width) / size)); x += 1) {
      const column = ((x % count) + count) % count;
      tiles.push({ key: `${z}/${x}/${y}`, z, x: column, y, left: x * size - originX, top: y * size - originY, size });
    }
  }
  return tiles;
}

/** Point du monde sous un endroit touché (pixels depuis le coin haut gauche de la carte). */
export function pointAt(view: MapView, width: number, height: number, left: number, top: number): GeoPoint | null {
  const center = toWorld(view.center, view.zoom);
  return fromWorld({ x: center.x + left - width / 2, y: center.y + top - height / 2 }, view.zoom);
}

/** Où dessiner un point à l'écran. */
export function screenOf(view: MapView, width: number, height: number, point: GeoPoint): { left: number; top: number } {
  const center = toWorld(view.center, view.zoom);
  const world = toWorld(point, view.zoom);
  return { left: world.x - center.x + width / 2, top: world.y - center.y + height / 2 };
}

/** Vue après un glissement de `dx`, `dy` pixels. */
export function panned(view: MapView, dx: number, dy: number): MapView {
  const center = toWorld(view.center, view.zoom);
  const next = fromWorld({ x: center.x - dx, y: center.y - dy }, view.zoom);
  return next ? { ...view, center: next } : view;
}

/** Vue après un changement de zoom, l'endroit (`left`, `top`) restant sous le doigt. */
export function zoomedAt(view: MapView, width: number, height: number, zoom: number, left = width / 2, top = height / 2): MapView {
  const next = clampZoom(zoom);
  const anchor = pointAt(view, width, height, left, top);
  if (!anchor || next === view.zoom) return { ...view, zoom: next };
  const world = toWorld(anchor, next);
  const center = fromWorld({ x: world.x - left + width / 2, y: world.y - top + height / 2 }, next);
  return center ? { center, zoom: next } : { ...view, zoom: next };
}
