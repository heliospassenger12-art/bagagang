/** Traits et cercles posés sur la Terre (route d'un road trip, vols, distances), en GeoJSON pour la carte. */
import type { LayerSpecification } from 'maplibre-gl';

import { along, angleBetween } from './flight';
import type { EarthCircle, EarthLine, EarthPin } from './protocol';

export type Feature = { type: 'Feature'; properties: Record<string, unknown>; geometry: { type: 'LineString' | 'Polygon'; coordinates: unknown } };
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

/** Calques à poser juste sous les immeubles. */
export const OVERLAY_LAYERS: LayerSpecification[] = [
  { id: 'over-circle', type: 'fill', source: 'over-circles', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.1 } },
  { id: 'over-circle-edge', type: 'line', source: 'over-circles', paint: { 'line-color': ['get', 'color'], 'line-width': 2, 'line-dasharray': [2, 1.6], 'line-opacity': 0.8 } },
  {
    id: 'over-glow',
    type: 'line',
    source: 'over-lines',
    filter: ['get', 'glow'],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': ['get', 'color'], 'line-width': ['*', ['get', 'width'], 4], 'line-blur': ['*', ['get', 'width'], 3], 'line-opacity': 0.55 },
  },
  {
    id: 'over-casing',
    type: 'line',
    source: 'over-lines',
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
];

/** Images vides à la taille d'une épingle et de son nom : elles réservent la place. */
export const PIN_BLOCKS: readonly (readonly [id: string, width: number, height: number])[] = [
  ['block-far', 64, 58],
  ['block-near', 58, 84],
];

/** Un calque invisible par distance : là où une épingle est affichée, la carte n'écrit pas de nom. */
const block = (id: string, from: number, to: number, hidden: string): LayerSpecification => ({
  id,
  type: 'symbol',
  source: 'over-pins',
  minzoom: from,
  maxzoom: to,
  filter: ['!=', ['get', 'range'], hidden],
  layout: {
    'icon-image': ['step', ['zoom'], 'block-far', 12, 'block-near'],
    'icon-offset': ['step', ['zoom'], ['literal', [0, 11]], 12, ['literal', [0, -36]]],
    'icon-allow-overlap': true,
    'icon-ignore-placement': false,
    'icon-padding': 0,
  },
  paint: { 'icon-opacity': 0 },
});

/** De loin, les épingles des villes ; à partir de `nearZoom`, celles des lieux. */
export const pinBlocks = (nearZoom: number): LayerSpecification[] => [block('over-pins', 0, nearZoom, 'near'), block('over-pins-near', nearZoom, 24, 'far')];

export function pinFeatures(pins: readonly EarthPin[]) {
  return {
    type: 'FeatureCollection',
    features: pins.map((pin) => ({ type: 'Feature', properties: { range: pin.range ?? 'always' }, geometry: { type: 'Point', coordinates: [pin.lon, pin.lat] } })),
  };
}
