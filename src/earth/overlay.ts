/** Traits et cercles posés sur la Terre (route d'un road trip, vols, distances), en GeoJSON pour la carte. */
import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl';

import { along, angleBetween } from './flight';
import type { EarthCircle, EarthLine, EarthPin, EarthStop, EarthTheme } from './protocol';

export type Feature = { type: 'Feature'; properties: Record<string, unknown>; geometry: { type: 'LineString' | 'Polygon' | 'Point'; coordinates: unknown } };
export const collection = (features: Feature[]) => ({ type: 'FeatureCollection' as const, features });

/** Longitudes sans saut de 360° : un trait qui passe la ligne de changement de date reste entier. */
function unwrapped(points: readonly (readonly [number, number])[]): [number, number][] {
  const out: [number, number][] = [];
  for (const [lon, lat] of points) {
    const last = out[out.length - 1];
    out.push([last ? lon + 360 * Math.round((last[0] - lon) / 360) : lon, lat]);
  }
  return out;
}

/** Points d'un trait ; un long trajet suit la courbe de la Terre (le plus court chemin). */
export function linePoints({ points, arc }: EarthLine): [number, number][] {
  if (!arc) return unwrapped(points);
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const a = { lon: points[i][0], lat: points[i][1] };
    const b = { lon: points[i + 1][0], lat: points[i + 1][1] };
    const steps = Math.max(1, Math.ceil(angleBetween(a, b) / 1.2));
    for (let k = i ? 1 : 0; k <= steps; k++) out.push(along(a, b, k / steps));
  }
  return unwrapped(out);
}

export const lineFeatures = (lines: readonly EarthLine[]) =>
  collection(
    lines
      .filter((line) => line.points.length > 1)
      .map((line) => ({
        type: 'Feature',
        properties: { color: line.color, width: line.width ?? 4, dashed: !!line.dashed, glow: !!line.glow },
        geometry: { type: 'LineString', coordinates: linePoints(line) },
      })),
  );

/** Un vrai cercle sur le terrain : même distance partout, quelle que soit la latitude. */
export function circleRing({ lon, lat, radiusKm }: EarthCircle, sides = 72): [number, number][] {
  const d = radiusKm / 6371.0088;
  const r = Math.PI / 180;
  return Array.from({ length: sides + 1 }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    const y = Math.asin(Math.sin(lat * r) * Math.cos(d) + Math.cos(lat * r) * Math.sin(d) * Math.cos(a));
    const x = lon * r + Math.atan2(Math.sin(a) * Math.sin(d) * Math.cos(lat * r), Math.cos(d) - Math.sin(lat * r) * Math.sin(y));
    return [x / r, y / r];
  });
}

export const circleFeatures = (circles: readonly EarthCircle[]) =>
  collection(circles.map((circle) => ({ type: 'Feature', properties: { color: circle.color }, geometry: { type: 'Polygon', coordinates: [circleRing(circle)] } })));

export const stopFeatures = (stops: readonly EarthStop[]) =>
  collection(
    stops.map(({ id, lon, lat, name, color, rank = 0 }) => ({
      type: 'Feature',
      properties: { id, name, rank, color: color ?? '#5B7480' },
      geometry: { type: 'Point', coordinates: [lon, lat] },
    })),
  );

/** Zoom où apparaissent les arrêts de la ligne montrée, puis tous les autres. */
export const STOP_ZOOM = [12.6, 15] as const;
const shownStop: ExpressionSpecification = ['>=', ['zoom'], ['match', ['get', 'rank'], 0, STOP_ZOOM[1], STOP_ZOOM[0]]];
const byRank = (terminus: number, line: number, other: number): ExpressionSpecification => ['match', ['get', 'rank'], 2, terminus, 1, line, other];

/** Les arrêts, à plat sur la rue. */
const stopDots = (theme: EarthTheme): LayerSpecification => ({
  id: 'over-stop',
  type: 'circle',
  source: 'over-stops',
  minzoom: STOP_ZOOM[0],
  filter: shownStop,
  paint: {
    'circle-pitch-alignment': 'map',
    'circle-pitch-scale': 'viewport',
    'circle-color': '#FFFFFF',
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 12.6, byRank(3.6, 2.2, 1.5), 15, byRank(6, 4.2, 3), 17, byRank(9, 7, 5)],
    'circle-stroke-color': ['get', 'color'],
    'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 12.6, byRank(2, 1.4, 1), 17, byRank(4, 3, 2)],
    'circle-stroke-opacity': theme === 'night' ? 0.95 : 0.9,
  },
});

/** Petite étiquette derrière le nom d'un arrêt ; elle s'étire à la longueur du texte. */
export const STOP_PILL = 'stop-pill';
export function stopPill(theme: EarthTheme): { data: ImageData; options: { stretchX: [number, number][]; stretchY: [number, number][]; content: [number, number, number, number]; pixelRatio: number } } {
  const size = 48;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const pen = canvas.getContext('2d')!;
  pen.shadowColor = 'rgba(8,24,40,0.35)';
  pen.shadowBlur = 5;
  pen.shadowOffsetY = 1.5;
  pen.fillStyle = theme === 'night' ? '#17213F' : '#FFFFFF';
  pen.beginPath();
  pen.roundRect(6, 6, size - 12, size - 12, 11);
  pen.fill();
  return { data: pen.getImageData(0, 0, size, size), options: { stretchX: [[20, 28]], stretchY: [[20, 28]], content: [14, 10, 34, 38], pixelRatio: 2 } };
}

/** Le nom des arrêts : ceux de la ligne d'abord, les autres seulement de tout près. */
export const stopNames = (theme: EarthTheme, font: string): LayerSpecification => ({
  id: 'stop-name',
  type: 'symbol',
  source: 'over-stops',
  minzoom: 13.4,
  // Sans nom, rien : l'étiquette vide ferait un petit carré.
  filter: ['all', ['!=', ['get', 'name'], ''], ['>=', ['zoom'], ['match', ['get', 'rank'], 2, 13.4, 1, 14.4, 16.1]]],
  layout: {
    'text-field': ['get', 'name'],
    'text-font': [font],
    'text-size': ['interpolate', ['linear'], ['zoom'], 13.4, 11, 17, 13],
    'text-max-width': 11,
    'text-anchor': 'top',
    'text-offset': [0, 0.95],
    'text-padding': 5,
    'icon-image': STOP_PILL,
    'icon-text-fit': 'both',
    'icon-text-fit-padding': [1, 2, 1, 2],
    'symbol-sort-key': ['-', 0, ['get', 'rank']],
  },
  paint: { 'text-color': theme === 'night' ? '#F4F8FA' : '#17343D' },
});

/** Calques à poser juste sous les immeubles. La nuit, un trait lumineux n'a pas de bord blanc : il brille. */
export const overlayLayers = (theme: EarthTheme): LayerSpecification[] => [
  { id: 'over-circle', type: 'fill', source: 'over-circles', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.1 } },
  { id: 'over-circle-edge', type: 'line', source: 'over-circles', paint: { 'line-color': ['get', 'color'], 'line-width': 2, 'line-dasharray': [2, 1.6], 'line-opacity': 0.8 } },
  {
    id: 'over-glow',
    type: 'line',
    source: 'over-lines',
    filter: ['get', 'glow'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': ['*', ['get', 'width'], theme === 'night' ? 6 : 4], 'line-blur': ['*', ['get', 'width'], theme === 'night' ? 4.4 : 3], 'line-opacity': theme === 'night' ? 0.8 : 0.5 },
  },
  {
    id: 'over-casing',
    type: 'line',
    source: 'over-lines',
    ...(theme === 'night' ? { filter: ['!', ['get', 'glow']] as ExpressionSpecification } : {}),
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#FFFFFF', 'line-width': ['+', ['get', 'width'], 3.5], 'line-opacity': 0.92 },
  },
  {
    id: 'over-line',
    type: 'line',
    source: 'over-lines',
    filter: ['!', ['get', 'dashed']],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': ['get', 'width'] },
  },
  {
    id: 'over-dash',
    type: 'line',
    source: 'over-lines',
    filter: ['get', 'dashed'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': ['get', 'width'], 'line-dasharray': [0.1, 2] },
  },
  {
    // Le cœur du néon, presque blanc.
    id: 'over-core',
    type: 'line',
    source: 'over-lines',
    filter: ['get', 'glow'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#FFFFFF', 'line-width': ['*', ['get', 'width'], 0.34], 'line-opacity': theme === 'night' ? 0.72 : 0 },
  },
  stopDots(theme),
];

/** Images vides à la taille d'une épingle et de son nom : elles réservent la place. */
export const PIN_BLOCKS: readonly (readonly [id: string, width: number, height: number])[] = [
  ['block-far', 64, 58],
  ['block-near', 58, 84],
];

/** Un calque invisible par distance : là où une épingle est affichée, la carte n'écrit pas de nom. */
const block = (id: string, from: number, to: number, hidden: string, soft: boolean): LayerSpecification => ({
  id,
  type: 'symbol',
  source: 'over-pins',
  minzoom: from,
  maxzoom: to,
  filter: ['all', ['!=', ['get', 'range'], hidden], ['==', ['get', 'soft'], soft]],
  layout: {
    'icon-image': ['step', ['zoom'], 'block-far', 12, 'block-near'],
    'icon-offset': ['step', ['zoom'], ['literal', [0, 11]], 12, ['literal', [0, -36]]],
    // Une épingle `soft` sans place n'est pas dessinée : elle ne doit pas non plus effacer un nom de ville.
    'icon-allow-overlap': !soft,
    'icon-ignore-placement': false,
    'icon-padding': 0,
    'symbol-sort-key': ['-', 0, ['get', 'weight']],
  },
  paint: { 'icon-opacity': 0 },
});

/** Les points : chaque épingle `soft`, en tout petit ; celles qui ont la place d'être de vraies épingles les recouvrent. */
const dots = (id: string, from: number, to: number, hidden: string): LayerSpecification => ({
  id,
  type: 'circle',
  source: 'over-pins',
  minzoom: from,
  maxzoom: to,
  filter: ['all', ['!=', ['get', 'range'], hidden], ['==', ['get', 'soft'], true]],
  layout: { 'circle-sort-key': ['get', 'weight'] },
  paint: {
    'circle-color': ['get', 'color'],
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 1, 1.8, 4, 3, 10, 4, 16, 5],
    'circle-stroke-color': '#ffffff',
    'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 1, 0.5, 4, 1, 10, 1.4],
  },
});
export const pinDots = (nearZoom: number): LayerSpecification[] => [dots('pin-dots', 0, nearZoom, 'near'), dots('pin-dots-near', nearZoom, 24, 'far')];

/** De loin, les épingles des villes ; à partir de `nearZoom`, celles des lieux. */
export const pinBlocks = (nearZoom: number): LayerSpecification[] => [
  block('over-pins-soft', 0, nearZoom, 'near', true),
  block('over-pins-soft-near', nearZoom, 24, 'far', true),
  block('over-pins', 0, nearZoom, 'near', false),
  block('over-pins-near', nearZoom, 24, 'far', false),
];

export function pinFeatures(pins: readonly EarthPin[]) {
  return {
    type: 'FeatureCollection',
    features: pins.map((pin) => ({
      type: 'Feature',
      properties: { id: pin.id, range: pin.range ?? 'always', soft: !!pin.soft, weight: pin.weight ?? 0, color: pin.color },
      geometry: { type: 'Point', coordinates: [pin.lon, pin.lat] },
    })),
  };
}
