/**
 * Par où passe un bateau, une voiture, un car ou un train quand on ne connaît pas sa vraie route : un bateau reste en mer, les
 * autres restent à terre. C'est un tracé DESSINÉ, l'écran le dit ; il évite de voir un ferry traverser une montagne.
 *
 * On découpe la carte en carreaux (côtes de Natural Earth, `src/data/globe/world.ts`), puis on cherche le chemin le moins
 * coûteux. Le mauvais côté de la côte reste possible (sortir d'un port, prendre un pont ou un tunnel), mais il coûte cher.
 *
 * Fichier PUR (aucun import React ni Expo).
 */
import { decodeArcs, type GlobeLayerData } from './globe';
import type { PathPoint } from './journeyPath';

export type Surface = 'sea' | 'land';

const RAD = Math.PI / 180;
/** Carreaux du plus long côté : assez pour contourner une île, assez peu pour un téléphone. */
const CELLS = 150;
const FINEST = 0.05;
/** Marge autour des deux villes : de quoi faire le tour d'un cap. */
const LEAST_MARGIN = 1.2;
/** Ce que coûte un carreau du mauvais côté de la côte ; en mer, un carreau collé à la côte coûte un peu plus. */
const WRONG: Record<Surface, number> = { sea: 16, land: 9 };
const COAST = 1.6;

interface Grid {
  west: number;
  south: number;
  step: number;
  columns: number;
  rows: number;
  /** 1 = terre. */
  land: Uint8Array;
}

/** Les côtes d'une couche du fond de carte, sans les frontières : longitude, latitude, longitude, latitude… */
export function coastsOf(data: GlobeLayerData): readonly number[][] {
  return decodeArcs(data.arcs, data.step).filter((_, index) => data.kinds[index] !== '1');
}

function gridAround(coasts: readonly number[][], points: readonly PathPoint[]): Grid {
  const [lons, lats] = [points.map(([lon]) => lon), points.map(([, lat]) => lat)];
  const span = Math.max(Math.max(...lons) - Math.min(...lons), Math.max(...lats) - Math.min(...lats));
  const margin = Math.max(LEAST_MARGIN, span * 0.35);
  const [west, east] = [Math.min(...lons) - margin, Math.max(...lons) + margin];
  const [south, north] = [Math.max(-84, Math.min(...lats) - margin), Math.min(84, Math.max(...lats) + margin)];
  const step = Math.max(FINEST, Math.max(east - west, north - south) / CELLS);
  const [columns, rows] = [Math.ceil((east - west) / step), Math.ceil((north - south) / step)];
  const land = new Uint8Array(columns * rows);
  // Ligne par ligne : on note où une côte la coupe ; entre deux côtes, une fois sur deux, c'est la terre.
  const cuts: number[][] = Array.from({ length: rows }, () => []);
  for (const coast of coasts) {
    for (let i = 2; i < coast.length; i += 2) {
      const [x1, y1, x2, y2] = [coast[i - 2], coast[i - 1], coast[i], coast[i + 1]];
      const [low, high] = y1 < y2 ? [y1, y2] : [y2, y1];
      const first = Math.max(0, Math.ceil((low - south) / step - 0.5));
      const last = Math.min(rows - 1, Math.ceil((high - south) / step - 0.5) - 1);
      for (let row = first; row <= last; row++) {
        const y = south + (row + 0.5) * step;
        cuts[row].push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
  }
  cuts.forEach((list, row) => {
    list.sort((a, b) => a - b);
    for (let i = 0; i + 1 < list.length; i += 2) {
      const from = Math.max(0, Math.ceil((list[i] - west) / step - 0.5));
      const to = Math.min(columns - 1, Math.ceil((list[i + 1] - west) / step - 0.5) - 1);
      for (let column = from; column <= to; column++) land[row * columns + column] = 1;
    }
  });
  return { west, south, step, columns, rows, land };
}

const cellOf = ({ west, south, step, columns, rows }: Grid, [lon, lat]: PathPoint): number => {
  const column = Math.max(0, Math.min(columns - 1, Math.floor((lon - west) / step)));
  return Math.max(0, Math.min(rows - 1, Math.floor((lat - south) / step))) * columns + column;
};

/** Ce que coûte chaque carreau, selon qu'on cherche la mer ou la terre. */
function costsOf({ columns, rows, land }: Grid, surface: Surface): Float32Array {
  const right = surface === 'land' ? 1 : 0;
  const costs = new Float32Array(columns * rows);
  for (let cell = 0; cell < costs.length; cell++) {
    if (land[cell] !== right) {
      costs[cell] = WRONG[surface];
      continue;
    }
    const column = cell % columns;
    const row = (cell - column) / columns;
    const beside = (x: number, y: number) => x >= 0 && y >= 0 && x < columns && y < rows && land[y * columns + x] !== right;
    const near = beside(column - 1, row) || beside(column + 1, row) || beside(column, row - 1) || beside(column, row + 1);
    costs[cell] = surface === 'sea' && near ? COAST : 1;
  }
  return costs;
}

const wideness = (lat: number) => Math.max(0.1, Math.cos(lat * RAD));

/** Les huit voisins : décalage en colonnes, en lignes. */
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Le chemin de carreaux le moins coûteux, du départ à l'arrivée, avec ce qu'il a coûté jusque-là. */
function cheapest(grid: Grid, costs: Float32Array, start: number, goal: number): { cells: number[]; spent: Float64Array } {
  const { columns, rows } = grid;
  const spent = new Float64Array(costs.length).fill(Infinity);
  const came = new Int32Array(costs.length).fill(-1);
  // Plus on monte vers le pôle, plus un degré de longitude est court.
  const wide = Array.from({ length: rows }, (_, row) => wideness(grid.south + (row + 0.5) * grid.step));
  // File rangée par coût entier : rien à trier, et assez fin pour un dessin.
  const waves: number[][] = [];
  const add = (cell: number, cost: number) => (waves[Math.floor(cost * 4)] ??= []).push(cell);
  spent[start] = 0;
  add(start, 0);
  for (let wave = 0; wave < waves.length; wave++) {
    for (const cell of waves[wave] ?? []) {
      if (Math.floor(spent[cell] * 4) !== wave) continue;
      if (cell === goal) wave = waves.length;
      const column = cell % columns;
      const row = (cell - column) / columns;
      for (const [dx, dy] of SIDES) {
        const [x, y] = [column + dx, row + dy];
        if (x < 0 || y < 0 || x >= columns || y >= rows) continue;
        const next = y * columns + x;
        const total = spent[cell] + (Math.hypot(dx * wide[row], dy) * (costs[cell] + costs[next])) / 2;
        if (total < spent[next] - 1e-9) {
          spent[next] = total;
          came[next] = cell;
          add(next, total);
        }
      }
    }
  }
  const path = [goal];
  while (path[path.length - 1] !== start && came[path[path.length - 1]] >= 0) path.push(came[path[path.length - 1]]);
  return { cells: path.reverse(), spent };
}

/** Ce que coûterait la ligne droite d'un point à un autre. */
function straight(grid: Grid, costs: Float32Array, a: PathPoint, b: PathPoint): number {
  const [dx, dy] = [(b[0] - a[0]) / grid.step, (b[1] - a[1]) / grid.step];
  const length = Math.hypot(dx * wideness((a[1] + b[1]) / 2), dy);
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 3));
  let sum = 0;
  for (let i = 0; i < steps; i++) sum += costs[cellOf(grid, [a[0] + ((b[0] - a[0]) * (i + 0.5)) / steps, a[1] + ((b[1] - a[1]) * (i + 0.5)) / steps])];
  return (sum / steps) * length;
}

/** Des virages ronds plutôt que des angles ; les deux bouts ne bougent pas. */
function rounded(points: readonly PathPoint[], times: number): PathPoint[] {
  let line = [...points];
  for (let turn = 0; turn < times && line.length > 2; turn++) {
    const next: PathPoint[] = [line[0]];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]];
      if (i > 0) next.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      if (i + 2 < line.length) next.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    next.push(line[line.length - 1]);
    line = next;
  }
  return line;
}

/**
 * Le chemin du départ à l'arrivée. `null` : la courbe simple (`curve`) reste déjà du bon côté de la côte, elle suffit ; ou
 * le trajet passe de l'autre côté du monde (180°), que ces carreaux ne savent pas suivre.
 */
export function groundPath(coasts: readonly number[][], curve: readonly PathPoint[], surface: Surface): PathPoint[] | null {
  const [from, to] = [curve[0], curve[curve.length - 1]];
  if (curve.length < 2 || Math.abs(from[0] - to[0]) > 180) return null;
  const grid = gridAround(coasts, [from, to]);
  const costs = costsOf(grid, surface);
  const wrong = curve.filter((point) => costs[cellOf(grid, point)] >= WRONG[surface]).length;
  // Un port est à terre, une ville côtière touche la mer : les deux bouts débordent toujours un peu.
  if (wrong <= curve.length * 0.04) return null;
  const { cells, spent } = cheapest(grid, costs, cellOf(grid, from), cellOf(grid, to));
  const { west, south, step, columns } = grid;
  const line = cells.map((cell, i): PathPoint => (i === 0 ? from : i === cells.length - 1 ? to : [west + ((cell % columns) + 0.5) * step, south + (Math.floor(cell / columns) + 0.5) * step]));
  // Tendre le fil : on va tout droit vers le point le plus loin, tant que cela ne coûte pas plus cher que de le suivre.
  const kept: PathPoint[] = [line[0]];
  for (let i = 0; i < line.length - 1; ) {
    let next = i + 1;
    for (let j = i + 2; j < line.length; j++) if (straight(grid, costs, line[i], line[j]) <= spent[cells[j]] - spent[cells[i]] + 0.5) next = j;
    kept.push(line[next]);
    i = next;
  }
  return kept.length > 2 ? rounded(kept, 3) : null;
}
