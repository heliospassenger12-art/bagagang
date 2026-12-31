/**
 * Transforme les tuiles de carte (immeubles, bois, rues) en morceaux de ville prêts à dessiner.
 *
 * Deux niveaux :
 * - `near` (tuile z15, environ 800 m de côté) : chaque immeuble, avec cheminées et arbres ;
 * - `far` (z14) : les mêmes en simples blocs, pour l'horizon.
 *
 * Hauteurs : de près et en France, mesurées par l'IGN ; sinon celles d'OpenStreetMap quand elles
 * existent, ou estimées d'après les voisins et la densité du quartier.
 */
import { classifyRings, type VectorTile, type VectorTileFeature, type VectorTileLayer } from '@mapbox/vector-tile';

import { addBlock, addBuilding, addSteeple, chance, chooseStyle, type BuildingKind } from './buildings';
import { MeshWriter, SIDES, UNITS, type MeshData } from './mesh';
import { slot } from './palette';
import { regionStyle } from './region';
import { area2, clip, contains, ownership, reversed, tidy, type Ring } from './shapes';
import { GREEN, Mask, plantTrees } from './trees';

const EARTH = 40075016.686;

export interface TileRef {
  z: number;
  x: number;
  y: number;
}

/** Centre d'une tuile, en longitude et latitude. */
export function tileCenter({ z, x, y }: TileRef): [number, number] {
  const n = 2 ** z;
  return [((x + 0.5) / n) * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n))) * 180) / Math.PI];
}

/** Unités de tuile (8192 par tuile) pour un mètre au sol. */
export function unitsPerMetre(tile: TileRef): number {
  const [, lat] = tileCenter(tile);
  return (UNITS * 2 ** tile.z) / (EARTH * Math.cos((lat * Math.PI) / 180));
}

export interface Footprint {
  /** Extérieur puis cours, en unités de tuile. */
  rings: Ring[];
  /** `null` : inconnue, à estimer. */
  height: number | null;
  bottom: number;
  kind: BuildingKind;
  /** La hauteur comprend le toit (OpenStreetMap) ; sinon elle s'arrête à la gouttière (IGN). */
  withRoof: boolean;
}

/** Où se trouve notre tuile dans celle qu'on a reçue, et le débord fourni de chaque côté. */
export interface Window {
  /** Unités de notre tuile par unité de la tuile reçue. */
  scale: number;
  dx: number;
  dy: number;
  /** Débord à gauche, en haut, à droite, en bas ; `Infinity` : rien n'est coupé de ce côté. */
  margins: readonly [number, number, number, number];
}

export function windowFor(source: TileRef, target: TileRef, extent: number, buffer: number): Window {
  const parts = 2 ** (target.z - source.z);
  const cx = target.x - source.x * parts;
  const cy = target.y - source.y * parts;
  const scale = (UNITS / extent) * parts;
  const margin = buffer * scale;
  return {
    scale,
    dx: -cx * UNITS,
    dy: -cy * UNITS,
    margins: [cx === 0 ? margin : Infinity, cy === 0 ? margin : Infinity, cx === parts - 1 ? margin : Infinity, cy === parts - 1 ? margin : Infinity],
  };
}

type Rings = ReturnType<VectorTileFeature['loadGeometry']>;

function flat(points: Rings[number], w: Window, closed: boolean): Ring {
  const out: Ring = [];
  const n = closed && points.length > 1 && points[0].x === points[points.length - 1].x && points[0].y === points[points.length - 1].y ? points.length - 1 : points.length;
  for (let i = 0; i < n; i++) out.push(points[i].x * w.scale + w.dx, points[i].y * w.scale + w.dy);
  return out;
}

function polygons(feature: VectorTileFeature, w: Window): Ring[][] {
  return classifyRings(feature.loadGeometry()).map((polygon) => polygon.map((ring) => flat(ring, w, true)).filter((ring) => ring.length >= 6));
}

function each(layer: VectorTileLayer | undefined, visit: (feature: VectorTileFeature) => void) {
  if (layer) for (let i = 0; i < layer.length; i++) visit(layer.feature(i));
}

const number = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null);

function kindOf(symbol: string): BuildingKind {
  if (/EGLISE|CHRETIEN|CHAPELLE|CULTE|CATHEDRALE/.test(symbol)) return 'church';
  if (/INDUSTR|HANGAR|SERRE|AGRICOLE|SILO|COMMERC/.test(symbol)) return 'factory';
  if (/SPORT|TRIBUNE|STADE/.test(symbol)) return 'sport';
  if (/PUBLIC|MAIRIE|MONUMENT|CHATEAU|PREFECTURE|GARE|MUSEE|PALAIS/.test(symbol)) return 'public';
  return 'home';
}

export function readIgn(tile: VectorTile, w: Window): { footprints: Footprint[]; steeples: [number, number][] } {
  const footprints: Footprint[] = [];
  each(tile.layers.bati_surf, (feature) => {
    if (feature.type !== 3) return;
    const kind = kindOf(String(feature.properties.symbo ?? ''));
    const height = number(feature.properties.hauteur);
    for (const rings of polygons(feature, w)) if (rings.length) footprints.push({ rings, height: height && height > 1 ? height : null, bottom: 0, kind, withRoof: false });
  });
  const steeples: [number, number][] = [];
  each(tile.layers.bati_ponc, (feature) => {
    if (feature.properties.symbo !== 'CLOCHER') return;
    for (const [point] of feature.loadGeometry()) if (point) steeples.push([point.x * w.scale + w.dx, point.y * w.scale + w.dy]);
  });
  return { footprints, steeples };
}

export function readOsm(tile: VectorTile, w: Window): Footprint[] {
  const footprints: Footprint[] = [];
  each(tile.layers.building, (feature) => {
    if (feature.type !== 3 || feature.properties.hide_3d) return;
    const height = number(feature.properties.render_height);
    // 5 m est la valeur mise d'office quand la hauteur est inconnue.
    const known = height !== null && height !== 5 && height > 1 ? height : null;
    const bottom = number(feature.properties.render_min_height) ?? 0;
    for (const rings of polygons(feature, w)) if (rings.length) footprints.push({ rings, height: known, bottom: known !== null && bottom < known ? bottom : 0, kind: 'home', withRoof: true });
  });
  return footprints;
}

/** Aire bâtie (m²) à l'intérieur de la tuile : sert à choisir la source la plus complète. */
export function builtArea(footprints: readonly Footprint[], scale: number): number {
  let sum = 0;
  for (const { rings } of footprints) {
    const x = rings[0][0];
    const y = rings[0][1];
    if (x < 0 || y < 0 || x >= UNITS || y >= UNITS) continue;
    sum += Math.abs(area2(rings[0])) / 2 / (scale * scale);
  }
  return sum;
}

/** Hauteurs manquantes : la moyenne des voisins connus, sinon la densité du quartier. */
export function heightGuesser(footprints: readonly Footprint[], scale: number): (footprint: Footprint, area: number, seed: number) => number {
  const cells = 24;
  const size = UNITS / cells;
  const built = new Float32Array(cells * cells);
  const total = new Float32Array(cells * cells);
  const known = new Float32Array(cells * cells);
  const cellOf = (ring: Ring) => {
    const cx = Math.min(cells - 1, Math.max(0, Math.floor(ring[0] / size)));
    const cy = Math.min(cells - 1, Math.max(0, Math.floor(ring[1] / size)));
    return cy * cells + cx;
  };
  for (const { rings, height } of footprints) {
    const at = cellOf(rings[0]);
    built[at] += Math.abs(area2(rings[0])) / 2;
    if (height !== null && height < 40) {
      total[at] += height;
      known[at] += 1;
    }
  }
  const around = (at: number, values: Float32Array) => {
    let sum = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = (at % cells) + dx;
        const cy = Math.floor(at / cells) + dy;
        if (cx >= 0 && cy >= 0 && cx < cells && cy < cells) sum += values[cy * cells + cx];
      }
    }
    return sum;
  };
  return ({ rings }, area, seed) => {
    const wobble = 0.86 + 0.3 * chance(seed, 31);
    if (area < 45) return 2.8 + 0.9 * chance(seed, 32);
    const at = cellOf(rings[0]);
    const count = around(at, known);
    if (count >= 4) return Math.max(3, (around(at, total) / count) * wobble);
    const cover = around(at, built) / (9 * size * size);
    const base = cover > 0.42 ? 14.5 : cover > 0.32 ? 11.5 : cover > 0.22 ? 8.5 : cover > 0.12 ? 6.6 : 5.4;
    return (area > 1800 ? Math.min(base, 9) : base) * wobble;
  };
}

export interface CityPiece extends MeshData {
  trees: Uint8Array<ArrayBuffer>;
  buildings: number;
}

export interface CityInput {
  tile: TileRef;
  level: 'near' | 'far';
  footprints: Footprint[];
  steeples: readonly [number, number][];
  margins: Window['margins'];
  mask: Mask | null;
}

export function buildCity({ tile, level, footprints, steeples, margins, mask }: CityInput): CityPiece {
  const near = level === 'near';
  const scale = unitsPerMetre(tile);
  const [lon, lat] = tileCenter(tile);
  const region = regionStyle(lon, lat);
  const guess = heightGuesser(footprints, scale);
  const writer = new MeshWriter();
  // Rangés par case : on ne dessine que celles que l'on voit, et de loin, pas celles déjà dessinées en détail.
  const side = SIDES[level];
  const groups: { rings: Ring[]; ax: number; ay: number; cut: boolean; footprint: Footprint }[][] = Array.from({ length: side * side }, () => []);
  for (const footprint of footprints) {
    let rings = footprint.rings;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < rings[0].length; i += 2) {
      minX = Math.min(minX, rings[0][i]);
      maxX = Math.max(maxX, rings[0][i]);
      minY = Math.min(minY, rings[0][i + 1]);
      maxY = Math.max(maxY, rings[0][i + 1]);
    }
    const ownX = ownership(minX, maxX, UNITS, margins[0], margins[2]);
    const ownY = ownership(minY, maxY, UNITS, margins[1], margins[3]);
    if (ownX === 'other' || ownY === 'other') continue;
    const cut = ownX === 'cut' || ownY === 'cut';
    if (cut) {
      rings = rings.map((ring) => clip(ring, 0, 0, UNITS, UNITS)).filter((ring, i) => ring.length >= 6 || i === 0);
      if (rings[0].length < 6) continue;
      minX = Math.max(0, minX);
      minY = Math.max(0, minY);
      maxX = Math.min(UNITS, maxX);
      maxY = Math.min(UNITS, maxY);
    }
    const ax = (minX + maxX) / 2;
    const ay = (minY + maxY) / 2;
    const cx = Math.min(side - 1, Math.max(0, Math.floor((ax / UNITS) * side)));
    const cy = Math.min(side - 1, Math.max(0, Math.floor((ay / UNITS) * side)));
    groups[cy * side + cx].push({ rings, ax, ay, cut, footprint });
  }
  const churches: { rings: Ring[]; ax: number; ay: number; top: number; peak: number }[] = [];
  const cells: number[] = [];
  let buildings = 0;
  for (const group of groups) {
    cells.push(writer.indexCount);
    for (const { rings, ax, ay, cut, footprint } of group) {
      const local: Ring[] = [];
      let area = 0;
      for (let r = 0; r < rings.length; r++) {
        let ring = rings[r].map((value, i) => (value - (i % 2 ? ay : ax)) / scale);
        ring = tidy(ring, near ? 0.12 : 1.2);
        if (ring.length < 6) {
          if (r === 0) break;
          continue;
        }
        const signed = area2(ring) / 2;
        if (r > 0 && Math.abs(signed) < (near ? 6 : 60)) continue;
        if (r === 0 ? signed < 0 : signed > 0) ring = reversed(ring);
        local.push(ring);
        area += r === 0 ? Math.abs(signed) : -Math.abs(signed);
      }
      if (!local.length || area < (near ? 7 : 42)) continue;
      const seedNumber = (Math.imul(Math.round(ax / 6) + tile.x * 1361, 73856093) ^ Math.imul(Math.round(ay / 6) + tile.y * 1361, 19349663)) >>> 0;
      writer.brush = { ax, ay, scale, seed: seedNumber & 255, roof: 0 };
      const measured = footprint.height ?? guess(footprint, area, seedNumber);
      // Une église est mesurée jusqu'à la pointe de son clocher : la nef, elle, dépend de sa taille.
      const height = footprint.kind === 'church' ? Math.min(measured, 9 + 0.25 * Math.sqrt(area)) : measured;
      const style = chooseStyle(footprint.kind, height, area, seedNumber, region);
      buildings++;
      if (!near) {
        addBlock(writer, local, footprint.bottom, Math.max(footprint.bottom + 2.2, height), style);
        continue;
      }
      // OpenStreetMap donne la hauteur totale : on garde de la place pour le toit.
      const roof = footprint.withRoof && style.roof === 'pitched' ? Math.min(height * 0.32, Math.sqrt(area) * 0.25 * style.slope) : 0;
      const left = -ax / scale;
      const top = -ay / scale;
      const right = (UNITS - ax) / scale;
      const low = (UNITS - ay) / scale;
      const on = (a: number, b: number, limit: number) => Math.abs(a - limit) < 0.05 && Math.abs(b - limit) < 0.05;
      addBuilding(writer, {
        rings: local,
        top: Math.max(footprint.bottom + 2.2, height - roof),
        bottom: footprint.bottom,
        style,
        rich: true,
        isCut: cut ? (x0, y0, x1, y1) => on(x0, x1, left) || on(x0, x1, right) || on(y0, y1, top) || on(y0, y1, low) : undefined,
      });
      if (footprint.kind === 'church') churches.push({ rings: local, ax, ay, top: height, peak: measured });
    }
  }
  if (near) {
    cells.push(writer.indexCount);
    for (const [x, y] of steeples) {
      if (x < 0 || y < 0 || x >= UNITS || y >= UNITS) continue;
      const church = churches.find((c) => contains(c.rings[0], (x - c.ax) / scale, (y - c.ay) / scale)) ?? churches.find((c) => Math.hypot(x - c.ax, y - c.ay) / scale < 45);
      if (!church) continue;
      const ring = church.rings[0];
      let best = 0;
      let cos = 1;
      let sin = 0;
      for (let i = 0; i < ring.length; i += 2) {
        const dx = ring[(i + 2) % ring.length] - ring[i];
        const dy = ring[(i + 3) % ring.length] - ring[i + 1];
        const length = Math.hypot(dx, dy);
        if (length > best) {
          best = length;
          cos = dx / length;
          sin = dy / length;
        }
      }
      writer.brush = { ax: church.ax, ay: church.ay, scale, seed: 128, roof: 0 };
      addSteeple(writer, (x - church.ax) / scale, (y - church.ay) / scale, church.peak > church.top * 1.2 ? church.peak : Math.min(52, Math.max(22, church.top * 2.1)), cos, sin, region.slate > 0.3 ? slot('slate', 0.3) : slot('tiles', 0.3));
    }
  }
  const seed = Math.imul(tile.x, 92821) ^ Math.imul(tile.y, 68917);
  return { ...writer.finish(cells), trees: near && mask ? plantTrees(mask, scale, seed, region) : new Uint8Array(0), buildings };
}

const PARKS = new Set(['park', 'garden', 'grass', 'village_green', 'golf_course', 'recreation_ground', 'cemetery', 'orchard']);
const ROAD_HALF: Record<string, number> = { motorway: 11, trunk: 9, primary: 8, secondary: 7, tertiary: 6, minor: 5, service: 3, pedestrian: 4, busway: 5, rail: 5, transit: 4, path: 1, track: 2 };

/** Où planter des arbres : la vraie végétation, moins les rues, l'eau et les immeubles. */
export function greenMask(osm: VectorTile, w: Window, ign: { tile: VectorTile; window: Window } | null, footprints: readonly Footprint[], scale: number): Mask {
  const mask = new Mask();
  const paint = (layer: VectorTileLayer | undefined, window: Window, value: (feature: VectorTileFeature) => number | null, grow = 0) =>
    each(layer, (feature) => {
      if (feature.type !== 3) return;
      const kind = value(feature);
      if (kind !== null) for (const rings of polygons(feature, window)) if (rings.length) mask.fill(rings, kind, grow);
    });
  paint(osm.layers.landcover, w, ({ properties: p }) => (p.class === 'wood' ? GREEN.wood : p.class === 'grass' && PARKS.has(String(p.subclass)) ? GREEN.park : null));
  paint(osm.layers.landuse, w, ({ properties: p }) => (p.class === 'cemetery' ? GREEN.park : null));
  if (ign) paint(ign.tile.layers.ocs_vegetation_surf, ign.window, ({ properties: p }) => (/BOISEE|FORET/.test(String(p.symbo)) ? GREEN.wood : null));
  paint(osm.layers.landuse, w, ({ properties: p }) => (p.class === 'pitch' || p.class === 'playground' || p.class === 'track' ? GREEN.none : null));
  paint(osm.layers.water, w, () => GREEN.none, 3 * scale);
  each(osm.layers.transportation, (feature) => {
    if (feature.type !== 2 || feature.properties.brunnel === 'tunnel') return;
    const half = ROAD_HALF[String(feature.properties.class)];
    if (half === undefined) return;
    for (const line of feature.loadGeometry()) mask.stroke(flat(line, w, false), half * scale, GREEN.none);
  });
  for (const { rings } of footprints) mask.fill(rings, GREEN.none, 2.5 * scale);
  return mask;
}
