/**
 * Un immeuble : ses murs, puis son toit. Tout est en mètres autour de son pied.
 */
import earcut from 'earcut';

import { SURFACE, type MeshWriter, type Surface } from './mesh';
import { slot } from './palette';
import type { RegionStyle } from './region';
import { area2, contains, inset, perimeter, tangled, tidy, type Ring } from './shapes';

export type BuildingKind = 'home' | 'church' | 'factory' | 'public' | 'sport';

export interface BuildingStyle {
  walls: Surface;
  wallColor: number;
  roof: 'pitched' | 'flat';
  roofColor: number;
  /** Hauteur du toit par mètre de demi-largeur. */
  slope: number;
  /** Toit à quatre pans plutôt qu'à deux. */
  hip: boolean;
  /** Nuance propre à l'immeuble, de 0 à 1. */
  shade: number;
}

/** Hasard stable : le même immeuble garde toujours la même allure. */
export function chance(seed: number, turn: number): number {
  let h = Math.imul(seed ^ (turn * 0x9e3779b1), 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function chooseStyle(kind: BuildingKind, height: number, area: number, seed: number, region: RegionStyle): BuildingStyle {
  const shade = chance(seed, 1);
  const color = chance(seed, 2);
  const slate = chance(seed, 3) < region.slate;
  const pitchedColor = slate ? slot('slate', chance(seed, 4)) : slot('tiles', chance(seed, 4));
  const flatColor = slot('flat', chance(seed, 4));
  if (kind === 'church') return { walls: SURFACE.plain, wallColor: slot('stone', 0), roof: 'pitched', roofColor: pitchedColor, slope: 1.15, hip: false, shade };
  // Un grand magasin en pleine ville a des étages et des fenêtres, pas des tôles.
  if ((kind === 'factory' && height < 12) || kind === 'sport') return { walls: SURFACE.shed, wallColor: slot('factory', 0), roof: 'flat', roofColor: flatColor, slope: 0, hip: false, shade };
  if (kind === 'public' && height > 9) {
    return { walls: SURFACE.wall, wallColor: slot('stone', 0), roof: area > 1500 ? 'flat' : 'pitched', roofColor: area > 1500 ? flatColor : pitchedColor, slope: region.slope, hip: true, shade };
  }
  if (height > 27) {
    // Une tour peut être en verre ; un très grand bâtiment (palais, halles) est en pierre.
    const glass = area < 3500 && chance(seed, 5) < 0.45;
    return { walls: glass ? SURFACE.glass : SURFACE.wall, wallColor: slot('modern', color), roof: 'flat', roofColor: flatColor, slope: 0, hip: false, shade };
  }
  const small = area < 32 && height < 4.5;
  const flat = area > 1500 || (chance(seed, 6) < region.flat && !(kind === 'home' && small)) || (kind === 'home' && height > 19 && area > 500 && chance(seed, 7) < 0.6);
  return {
    walls: small ? SURFACE.plain : SURFACE.wall,
    wallColor: flat && chance(seed, 8) < 0.45 ? slot('modern', color) : slot('walls', color),
    roof: flat ? 'flat' : 'pitched',
    roofColor: flat ? flatColor : pitchedColor,
    slope: region.slope * (0.85 + 0.3 * chance(seed, 9)),
    hip: chance(seed, 10) < region.hip,
    shade,
  };
}

/** Une face plate quelconque (3 ou 4 points `[x, y, z, u]`), avec sa vraie direction. */
function face(w: MeshWriter, points: readonly (readonly [number, number, number, number])[], surface: Surface, color: number, shade: number, up: boolean, length: number, eave: number) {
  const [a, b, c] = points;
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const size = Math.hypot(nx, ny, nz) || 1;
  const sign = up && nz < 0 ? -1 : 1;
  nx = (nx / size) * sign;
  ny = (ny / size) * sign;
  nz = (nz / size) * sign;
  const ids = points.map((p) => w.vertex(p[0], p[1], p[2], p[3], nx, ny, nz, surface, color, shade, length, eave));
  if (ids.length === 4) w.quad(ids[0], ids[1], ids[2], ids[3]);
  else w.triangle(ids[0], ids[1], ids[2]);
}

/** Boîte posée sur un toit (cheminée, local d'ascenseur). `cos`, `sin` : son orientation. */
function box(w: MeshWriter, x: number, y: number, halfX: number, halfY: number, cos: number, sin: number, bottom: number, top: number, color: number, shade: number) {
  const corner = (sx: number, sy: number): [number, number] => [x + sx * halfX * cos - sy * halfY * sin, y + sx * halfX * sin + sy * halfY * cos];
  const c = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  for (let i = 0; i < 4; i++) {
    const p = c[i];
    const q = c[(i + 1) % 4];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const l = Math.hypot(dx, dy) || 1;
    const ids = [
      w.vertex(p[0], p[1], bottom, 0, dy / l, -dx / l, 0, SURFACE.plain, color, shade, 0, 0),
      w.vertex(q[0], q[1], bottom, l, dy / l, -dx / l, 0, SURFACE.plain, color, shade, 0, 0),
      w.vertex(q[0], q[1], top, l, dy / l, -dx / l, 0, SURFACE.plain, color, shade, 0, 0),
      w.vertex(p[0], p[1], top, 0, dy / l, -dx / l, 0, SURFACE.plain, color, shade, 0, 0),
    ];
    w.quad(ids[0], ids[1], ids[2], ids[3]);
  }
  face(w, c.map((p) => [p[0], p[1], top, 0] as const), SURFACE.flat, color, shade, true, 0, 0);
}

/** Remplit un contour (et ses cours) à une hauteur donnée. */
function cap(w: MeshWriter, rings: readonly Ring[], z: number, surface: Surface, color: number, shade: number) {
  const points: number[] = [];
  const holes: number[] = [];
  rings.forEach((ring, i) => {
    if (i) holes.push(points.length / 2);
    for (const value of ring) points.push(value);
  });
  const first = w.count;
  for (let i = 0; i < points.length; i += 2) w.vertex(points[i], points[i + 1], z, 0, 0, 0, 1, surface, color, shade, 0, 0);
  const triangles = earcut(points, holes);
  for (let i = 0; i < triangles.length; i += 3) w.triangle(first + triangles[i], first + triangles[i + 1], first + triangles[i + 2]);
}

/** Toit à deux ou quatre pans sur un plan à quatre coins. Renvoie la hauteur ajoutée. */
function ridgeRoof(w: MeshWriter, corners: Ring, top: number, style: BuildingStyle, rich: boolean): number {
  const side = (i: number) => Math.hypot(corners[(i * 2 + 2) % 8] - corners[i * 2], corners[(i * 2 + 3) % 8] - corners[i * 2 + 1]);
  const s = side(0) + side(2) >= side(1) + side(3) ? 0 : 1;
  const long = (side(s) + side((s + 2) % 4)) / 2;
  const short = (side((s + 1) % 4) + side((s + 3) % 4)) / 2;
  const rise = Math.min(6.5, (short / 2) * style.slope);
  // Le toit déborde un peu des murs.
  const over = rich ? inset(corners, -0.35) : null;
  const edge = over ?? corners;
  const low = over ? top - 0.35 * style.slope : top;
  const p = (k: number): [number, number] => [edge[((s + k) % 4) * 2], edge[((s + k) % 4) * 2 + 1]];
  const [p0, p1, p2, p3] = [p(0), p(1), p(2), p(3)];
  const end1: [number, number] = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  const end0: [number, number] = [(p3[0] + p0[0]) / 2, (p3[1] + p0[1]) / 2];
  const axis = Math.hypot(end1[0] - end0[0], end1[1] - end0[1]) || 1;
  const ux = (end1[0] - end0[0]) / axis;
  const uy = (end1[1] - end0[1]) / axis;
  const pull = style.hip ? Math.min(short * 0.5, long * 0.36) : 0;
  const r0: [number, number] = [end0[0] + ux * pull, end0[1] + uy * pull];
  const r1: [number, number] = [end1[0] - ux * pull, end1[1] - uy * pull];
  const z = top + rise;
  const { roofColor, wallColor, shade } = style;
  face(w, [[p0[0], p0[1], low, 0], [p1[0], p1[1], low, long], [r1[0], r1[1], z, long - pull], [r0[0], r0[1], z, pull]], SURFACE.slope, roofColor, shade, true, 0, 0);
  face(w, [[p2[0], p2[1], low, 0], [p3[0], p3[1], low, long], [r0[0], r0[1], z, long - pull], [r1[0], r1[1], z, pull]], SURFACE.slope, roofColor, shade, true, 0, 0);
  if (style.hip) {
    face(w, [[p1[0], p1[1], low, 0], [p2[0], p2[1], low, short], [r1[0], r1[1], z, short / 2]], SURFACE.slope, roofColor, shade, true, 0, 0);
    face(w, [[p3[0], p3[1], low, 0], [p0[0], p0[1], low, short], [r0[0], r0[1], z, short / 2]], SURFACE.slope, roofColor, shade, true, 0, 0);
  } else {
    // Pignons : la pointe du mur, juste sous le toit.
    const c = (k: number): [number, number] => [corners[((s + k) % 4) * 2], corners[((s + k) % 4) * 2 + 1]];
    const [c0, c1, c2, c3] = [c(0), c(1), c(2), c(3)];
    face(w, [[c1[0], c1[1], top, 0], [c2[0], c2[1], top, short], [(c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2, z, short / 2]], SURFACE.plain, wallColor, shade, false, 0, 0);
    face(w, [[c3[0], c3[1], top, 0], [c0[0], c0[1], top, short], [(c3[0] + c0[0]) / 2, (c3[1] + c0[1]) / 2, z, short / 2]], SURFACE.plain, wallColor, shade, false, 0, 0);
  }
  if (rich && style.walls === SURFACE.wall && long > 6 && chance(w.brush.seed, 21) < 0.6) {
    const along = (chance(w.brush.seed, 22) - 0.5) * 0.7 * (long - 2 * pull);
    const cx = (r0[0] + r1[0]) / 2 + ux * along - uy * short * 0.12;
    const cy = (r0[1] + r1[1]) / 2 + uy * along + ux * short * 0.12;
    box(w, cx, cy, 0.75, 0.4, ux, uy, z - rise * 0.5, z + 1, wallColor, 0.35);
  }
  return rise;
}

/** Toit en pente sur un plan quelconque : les bords montent, le milieu est plat. Faux si impossible. */
function slopedRoof(w: MeshWriter, rings: readonly Ring[], area: number, top: number, style: BuildingStyle, rich: boolean): boolean {
  let around = 0;
  for (const ring of rings) around += perimeter(ring);
  let depth = Math.min(6, (0.85 * area) / around);
  for (let attempt = 0; attempt < 3; attempt++, depth *= 0.55) {
    if (depth < 0.6) return false;
    const inner: Ring[] = [];
    for (const ring of rings) {
      const next = inset(ring, depth);
      if (!next) break;
      inner.push(next);
    }
    if (inner.length < rings.length) continue;
    if (inner.some((ring, i) => (i === 0 ? area2(ring) <= 0 : area2(ring) >= 0)) || tangled(inner)) continue;
    const rise = depth * Math.min(1.1, style.slope);
    rings.forEach((ring, r) => {
      const n = ring.length;
      const to = inner[r];
      for (let i = 0; i < n; i += 2) {
        const k = (i + 2) % n;
        const length = Math.hypot(ring[k] - ring[i], ring[k + 1] - ring[i + 1]);
        face(w, [[ring[i], ring[i + 1], top, 0], [ring[k], ring[k + 1], top, length], [to[k], to[k + 1], top + rise, length], [to[i], to[i + 1], top + rise, 0]], SURFACE.slope, style.roofColor, style.shade, true, 0, 0);
      }
    });
    cap(w, inner, top + rise, SURFACE.slope, style.roofColor, style.shade);
    if (rich && style.walls === SURFACE.wall && area > 90 && chance(w.brush.seed, 23) < 0.7) {
      const at = Math.floor(chance(w.brush.seed, 24) * (inner[0].length / 2)) * 2;
      const next = (at + 2) % inner[0].length;
      const dx = inner[0][next] - inner[0][at];
      const dy = inner[0][next + 1] - inner[0][at + 1];
      const l = Math.hypot(dx, dy);
      if (l > 2) box(w, inner[0][at] + dx * 0.5, inner[0][at + 1] + dy * 0.5, 0.85, 0.4, dx / l, dy / l, top + rise * 0.4, top + rise + 1.3, style.wallColor, 0.35);
    }
    return true;
  }
  return false;
}

/**
 * Immeuble vu de loin : un simple bloc. Les sommets sont partagés entre murs et toit (la direction
 * des faces est calculée par la carte graphique), donc trois fois plus léger.
 */
export function addBlock(w: MeshWriter, rings: readonly Ring[], bottom: number, top: number, style: BuildingStyle) {
  const points: number[] = [];
  const holes: number[] = [];
  const first = w.count;
  w.brush.roof = style.roofColor;
  rings.forEach((ring, r) => {
    if (r) holes.push(points.length / 2);
    for (const value of ring) points.push(value);
  });
  const n = points.length / 2;
  for (const z of [bottom, top]) for (let i = 0; i < n; i++) w.vertex(points[i * 2], points[i * 2 + 1], z, 0, 0, 0, 1, SURFACE.block, style.wallColor, style.shade, 0, top);
  let from = 0;
  for (const ring of rings) {
    const size = ring.length / 2;
    for (let i = 0; i < size; i++) {
      const a = first + from + i;
      const b = first + from + ((i + 1) % size);
      w.quad(a, b, b + n, a + n);
    }
    from += size;
  }
  const triangles = earcut(points, holes);
  for (let i = 0; i < triangles.length; i += 3) w.triangle(first + n + triangles[i], first + n + triangles[i + 1], first + n + triangles[i + 2]);
  w.brush.roof = 0;
}

export interface BuildingShape {
  /** Contour extérieur puis cours, déjà nettoyés et bien orientés. */
  rings: Ring[];
  /** Vrai pour chaque côté qui est une coupe de tuile (pas de mur à dessiner). */
  isCut?: (x0: number, y0: number, x1: number, y1: number) => boolean;
  /** Hauteur des murs et du bas, en mètres. */
  top: number;
  bottom: number;
  style: BuildingStyle;
  /** Détails (cheminées, débords, locaux de toit) : seulement de près. */
  rich: boolean;
}

export function addBuilding(w: MeshWriter, shape: BuildingShape) {
  const { rings, top, bottom, style, rich } = shape;
  let area = 0;
  for (const ring of rings) area += area2(ring) / 2;
  const parapet = rich && style.roof === 'flat' && area > 60 ? 0.55 : 0;
  for (const ring of rings) {
    const n = ring.length;
    for (let i = 0; i < n; i += 2) {
      const k = (i + 2) % n;
      const dx = ring[k] - ring[i];
      const dy = ring[k + 1] - ring[i + 1];
      const l = Math.hypot(dx, dy);
      if (l < 0.05 || shape.isCut?.(ring[i], ring[i + 1], ring[k], ring[k + 1])) continue;
      const nx = dy / l;
      const ny = -dx / l;
      const vertex = (x: number, y: number, z: number, u: number) => w.vertex(x, y, z, u, nx, ny, 0, style.walls, style.wallColor, style.shade, l, top);
      w.quad(vertex(ring[i], ring[i + 1], bottom, 0), vertex(ring[k], ring[k + 1], bottom, l), vertex(ring[k], ring[k + 1], top + parapet, l), vertex(ring[i], ring[i + 1], top + parapet, 0));
    }
  }
  if (style.roof === 'pitched') {
    if (rings.length === 1 && rings[0].length === 8 && inset(rings[0], 0.1)) {
      ridgeRoof(w, rings[0], top, style, rich);
      return;
    }
    if (rings[0].length <= 80 && slopedRoof(w, rings, area, top, style, rich)) return;
    // Contour très découpé (cathédrale) : le toit suit une forme plus simple.
    const plain = [tidy(rings[0], 2.4), ...rings.slice(1)];
    if (plain[0].length >= 6 && plain[0].length <= 120 && slopedRoof(w, plain, area, top, style, rich)) {
      cap(w, rings, top - 0.2, SURFACE.flat, style.roofColor, style.shade);
      return;
    }
  }
  cap(w, rings, top, SURFACE.flat, style.roofColor, style.shade);
  if (rich && style.roof === 'flat' && area > 220 && style.walls !== SURFACE.shed && contains(rings[0], 0, 0)) {
    const size = Math.min(5, Math.sqrt(area) * 0.14);
    const n = rings[0].length;
    const dx = rings[0][2] - rings[0][0];
    const dy = rings[0][3] - rings[0][1];
    const l = Math.hypot(dx, dy) || 1;
    if (n >= 6) box(w, 0, 0, size, size * 0.7, dx / l, dy / l, top, top + 2.8, style.roofColor, 0.3);
  }
}

/** Clocher : une tour carrée et sa flèche, `peak` mètres en tout. */
export function addSteeple(w: MeshWriter, x: number, y: number, peak: number, cos: number, sin: number, color: number) {
  const half = Math.min(7.5, Math.max(2.8, peak * 0.07));
  const height = peak - Math.max(half * 3.2, peak * 0.3);
  const wall = slot('stone', 0);
  box(w, x, y, half, half, cos, sin, 0, height, wall, 0.6);
  const corner = (sx: number, sy: number): [number, number] => [x + (sx * cos - sy * sin) * half * 1.08, y + (sx * sin + sy * cos) * half * 1.08];
  const c = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  for (let i = 0; i < 4; i++) {
    const p = c[i];
    const q = c[(i + 1) % 4];
    face(w, [[p[0], p[1], height, 0], [q[0], q[1], height, half * 2], [x, y, peak, half]], SURFACE.slope, color, 0.4, true, 0, 0);
  }
}
