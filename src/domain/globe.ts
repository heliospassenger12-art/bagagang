/**
 * Le globe (« mini Google Earth » dessiné) : toute la géométrie, sans React ni Expo.
 *
 * - Le fond de carte arrive encodé (`src/data/globe/world.ts`, GÉNÉRÉ par `docs/globe/gen.py`).
 * - La « caméra » regarde un point de la Terre (`lon`, `lat`) avec un `zoom` (1 = le globe entier).
 * - Projection orthographique : on voit la moitié de la sphère, comme un vrai globe posé devant soi.
 *
 * Rien n'est inventé ici : les contours viennent de Natural Earth, les épingles des données de l'app.
 */
import type { PlaceKind } from './places';

// ---------------------------------------------------------------------------
// Données du fond de carte
// ---------------------------------------------------------------------------

/** Un pays : sa couleur (0 à 4, 5 = glace) et ses polygones (anneaux = listes d'arcs, `~i` = arc à l'envers). */
export interface GlobeShapeData {
  c: number;
  polygons: readonly (readonly (readonly number[])[])[];
}

export interface GlobeLayerData {
  /** Pas de la grille des arcs, en degrés. */
  step: number;
  /** Arcs encodés, séparés par « ; » (voir `decodeArcs`). */
  arcs: string;
  /** Un chiffre par arc : 0 = côte, 1 = frontière entre deux pays. */
  kinds: string;
  shapes: readonly GlobeShapeData[];
}

/** Un rectangle de la Terre : ouest, sud, est, nord (en degrés). */
export type GlobeZone = readonly [west: number, south: number, east: number, north: number];

export interface GlobeWorldData {
  /** Le monde vu de loin. */
  low: GlobeLayerData;
  /** Le monde vu de près. */
  high: GlobeLayerData;
  /** Les seules zones où l'app a des destinations, bien plus finement (petites îles, côtes justes). */
  fine: GlobeLayerData;
  fineZones: readonly GlobeZone[];
}

/** Le point est-il dans une des zones ? */
export function inGlobeZones(zones: readonly GlobeZone[], lon: number, lat: number): boolean {
  return zones.some(([west, south, east, north]) => lon >= west && lon <= east && lat >= south && lat <= north);
}

/** Nombre de couleurs de terre (la 6e, d'indice 5, est la glace). */
export const GLOBE_LAND_CLASSES = 6;

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const DIGIT_OF: Record<string, number> = Object.fromEntries([...ALPHABET].map((char, index) => [char, index]));

/** Encode un entier comme le fait `docs/globe/gen.py` (sert aux tests). */
export function encodeGlobeNumber(value: number): string {
  let rest = value < 0 ? -value * 2 - 1 : value * 2;
  let out = '';
  for (;;) {
    const digit = rest % 32;
    rest = Math.floor(rest / 32);
    out += ALPHABET[digit + (rest > 0 ? 32 : 0)];
    if (rest === 0) return out;
  }
}

/**
 * Décode les arcs : pour chacun, une liste `[lon, lat, lon, lat…]` en degrés.
 * Le premier point est écrit en entier, les suivants par différence avec le précédent.
 */
export function decodeArcs(text: string, step: number): number[][] {
  if (text === '') return [];
  return text.split(';').map((arc) => {
    const out: number[] = [];
    let x = 0;
    let y = 0;
    let value = 0;
    let scale = 1;
    let isLon = true;
    for (let i = 0; i < arc.length; i += 1) {
      const digit = DIGIT_OF[arc[i] as string] ?? 0;
      value += (digit % 32) * scale;
      scale *= 32;
      if (digit < 32) {
        const delta = value % 2 === 1 ? -(value + 1) / 2 : value / 2;
        value = 0;
        scale = 1;
        if (isLon) x += delta;
        else {
          y += delta;
          out.push(x * step, y * step);
        }
        isLon = !isLon;
      }
    }
    return out;
  });
}

// ---------------------------------------------------------------------------
// Sphère
// ---------------------------------------------------------------------------

const RAD = Math.PI / 180;
/** Entre deux points d'un contour, jamais plus de 3° : le bord du globe reste rond. */
const MAX_EDGE_DEG = 3;

export type Vec3 = [number, number, number];

/** Point de la sphère (rayon 1) : x vers l'est, y vers le nord, z vers le méridien de Greenwich. */
export function unitVector(lon: number, lat: number): Vec3 {
  const cosLat = Math.cos(lat * RAD);
  return [cosLat * Math.sin(lon * RAD), Math.sin(lat * RAD), cosLat * Math.cos(lon * RAD)];
}

/** Distance entre deux points de la Terre, en degrés d'arc (0 à 180). */
export function angularDistance(aLon: number, aLat: number, bLon: number, bLat: number): number {
  const a = unitVector(aLon, aLat);
  const b = unitVector(bLon, bLat);
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  return Math.acos(dot) / RAD;
}

/** Longitude ramenée entre -180 et 180. */
export function normalizeLon(lon: number): number {
  // Déjà dans les bornes : on ne touche à rien (pas d'erreur d'arrondi).
  if (lon > -180 && lon <= 180) return lon;
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 ? 180 : wrapped;
}

/** Une suite de points de la sphère (x, y, z à la file) avec le « chapeau » qui la contient. */
export interface GlobeLine {
  xyz: Float32Array;
  /** Centre du chapeau. */
  center: Vec3;
  /** Rayon du chapeau, en radians. */
  radius: number;
}

export interface GlobeArc extends GlobeLine {
  /** `true` : frontière entre deux pays ; `false` : côte. */
  border: boolean;
}

export interface GlobeLayer {
  /** Anneaux fermés (sans répéter le premier point), rangés par couleur de pays. */
  rings: GlobeLine[][];
  arcs: GlobeArc[];
}

function lineOf(points: number[]): GlobeLine {
  const xyz = new Float32Array(points);
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (let i = 0; i < xyz.length; i += 3) {
    cx += xyz[i] as number;
    cy += xyz[i + 1] as number;
    cz += xyz[i + 2] as number;
  }
  const norm = Math.hypot(cx, cy, cz);
  // Contour qui fait le tour de la Terre (centre introuvable) : toujours dessiné.
  if (norm < 1e-6) return { xyz, center: [0, 0, 1], radius: Math.PI };
  const center: Vec3 = [cx / norm, cy / norm, cz / norm];
  let minDot = 1;
  for (let i = 0; i < xyz.length; i += 3) {
    const dot = (xyz[i] as number) * center[0] + (xyz[i + 1] as number) * center[1] + (xyz[i + 2] as number) * center[2];
    if (dot < minDot) minDot = dot;
  }
  return { xyz, center, radius: Math.acos(Math.max(-1, Math.min(1, minDot))) };
}

/** Points d'un arc (degrés) → points de la sphère, en ajoutant des points sur les longs segments. */
function arcVectors(lonLat: number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < lonLat.length; i += 2) {
    const lon = lonLat[i] as number;
    const lat = lonLat[i + 1] as number;
    if (i > 0) {
      const prevLon = lonLat[i - 2] as number;
      const prevLat = lonLat[i - 1] as number;
      const dLon = lon - prevLon;
      const dLat = lat - prevLat;
      const steps = Math.ceil(Math.max(Math.abs(dLon), Math.abs(dLat)) / MAX_EDGE_DEG);
      for (let k = 1; k < steps; k += 1) {
        out.push(...unitVector(prevLon + (dLon * k) / steps, prevLat + (dLat * k) / steps));
      }
    }
    out.push(...unitVector(lon, lat));
  }
  return out;
}

/** Prépare une couche du fond de carte pour le dessin (à faire une seule fois). */
export function buildGlobeLayer(data: GlobeLayerData): GlobeLayer {
  const vectors = decodeArcs(data.arcs, data.step).map(arcVectors);
  const arcs: GlobeArc[] = vectors.map((points, index) => ({ ...lineOf(points), border: data.kinds[index] === '1' }));
  const rings: GlobeLine[][] = Array.from({ length: GLOBE_LAND_CLASSES }, () => []);
  for (const shape of data.shapes) {
    const bucket = rings[Math.max(0, Math.min(GLOBE_LAND_CLASSES - 1, shape.c))] as GlobeLine[];
    for (const polygon of shape.polygons) {
      for (const ring of polygon) {
        const points: number[] = [];
        for (const ref of ring) {
          const source = vectors[ref >= 0 ? ref : ~ref];
          if (!source) continue;
          // Chaque arc commence là où le précédent finit : son premier point n'est pas répété.
          const first = points.length === 0 ? 0 : 3;
          if (ref >= 0) {
            for (let i = first; i < source.length; i += 1) points.push(source[i] as number);
          } else {
            for (let i = source.length - 3 - first; i >= 0; i -= 3) {
              points.push(source[i] as number, source[i + 1] as number, source[i + 2] as number);
            }
          }
        }
        // L'anneau est fermé : le dernier point (égal au premier) est retiré.
        if (points.length >= 12) bucket.push(lineOf(points.slice(0, points.length - 3)));
      }
    }
  }
  return { rings, arcs };
}

// ---------------------------------------------------------------------------
// Caméra
// ---------------------------------------------------------------------------

export interface GlobeCamera {
  /** Point regardé, en degrés. */
  lon: number;
  lat: number;
  /** 1 = le globe entier tient dans l'écran. */
  zoom: number;
}

export interface GlobeViewport {
  width: number;
  height: number;
  /** Centre du globe à l'écran. */
  cx: number;
  cy: number;
  /** Rayon du globe à l'écran quand le zoom vaut 1. */
  radius: number;
}

export const GLOBE_MIN_ZOOM = 0.85;
export const GLOBE_MAX_ZOOM = 6000;
const MAX_LAT = 85;

export function clampCamera(camera: GlobeCamera): GlobeCamera {
  return {
    lon: normalizeLon(camera.lon),
    lat: Math.max(-MAX_LAT, Math.min(MAX_LAT, camera.lat)),
    zoom: Math.max(GLOBE_MIN_ZOOM, Math.min(GLOBE_MAX_ZOOM, camera.zoom)),
  };
}

/** Matrice (3 × 3, ligne par ligne) qui amène le point regardé face à nous, le nord en haut. */
export function cameraMatrix(camera: GlobeCamera): number[] {
  const sinLon = Math.sin(camera.lon * RAD);
  const cosLon = Math.cos(camera.lon * RAD);
  const sinLat = Math.sin(camera.lat * RAD);
  const cosLat = Math.cos(camera.lat * RAD);
  return [cosLon, 0, -sinLon, -sinLat * sinLon, cosLat, -sinLat * cosLon, cosLat * sinLon, sinLat, cosLat * cosLon];
}

export interface ScreenPoint {
  x: number;
  y: number;
  /** Profondeur : positif = face à nous, négatif = derrière le globe. */
  depth: number;
}

/** Où tombe un point de la Terre à l'écran. */
export function projectPoint(camera: GlobeCamera, viewport: GlobeViewport, lon: number, lat: number): ScreenPoint {
  const m = cameraMatrix(camera);
  const v = unitVector(lon, lat);
  const scale = viewport.radius * camera.zoom;
  return {
    x: viewport.cx + scale * ((m[0] as number) * v[0] + (m[1] as number) * v[1] + (m[2] as number) * v[2]),
    y: viewport.cy - scale * ((m[3] as number) * v[0] + (m[4] as number) * v[1] + (m[5] as number) * v[2]),
    depth: (m[6] as number) * v[0] + (m[7] as number) * v[1] + (m[8] as number) * v[2],
  };
}

/** Point de la Terre sous un point de l'écran (`null` : à côté du globe). */
export function unprojectPoint(camera: GlobeCamera, viewport: GlobeViewport, x: number, y: number): { lon: number; lat: number } | null {
  const scale = viewport.radius * camera.zoom;
  const px = (x - viewport.cx) / scale;
  const py = -(y - viewport.cy) / scale;
  const rest = 1 - px * px - py * py;
  if (rest < 0) return null;
  const pz = Math.sqrt(rest);
  const m = cameraMatrix(camera);
  // Rotation inverse = matrice transposée.
  const vx = (m[0] as number) * px + (m[3] as number) * py + (m[6] as number) * pz;
  const vy = (m[1] as number) * px + (m[4] as number) * py + (m[7] as number) * pz;
  const vz = (m[2] as number) * px + (m[5] as number) * py + (m[8] as number) * pz;
  return { lon: Math.atan2(vx, vz) / RAD, lat: Math.asin(Math.max(-1, Math.min(1, vy))) / RAD };
}

/** Faire glisser le globe de `dx`, `dy` pixels : la Terre suit le doigt. */
export function dragCamera(camera: GlobeCamera, viewport: GlobeViewport, dx: number, dy: number): GlobeCamera {
  const degPerPixel = 1 / (RAD * viewport.radius * camera.zoom);
  // Près des pôles, un même geste couvre plus de longitude (les méridiens se resserrent).
  const stretch = Math.max(0.3, Math.cos(camera.lat * RAD));
  return clampCamera({ lon: camera.lon - (dx * degPerPixel) / stretch, lat: camera.lat + dy * degPerPixel, zoom: camera.zoom });
}

export function zoomCamera(camera: GlobeCamera, factor: number): GlobeCamera {
  return clampCamera({ ...camera, zoom: camera.zoom * factor });
}

/** Kilomètres par pixel au centre de l'écran (rayon moyen de la Terre : 6 371 km). */
export function kmPerPixel(camera: GlobeCamera, viewport: GlobeViewport): number {
  return 6371 / (viewport.radius * camera.zoom);
}

/** Plus grande longueur « ronde » (1, 2 ou 5 × une puissance de dix) qui ne dépasse pas la valeur. */
export function roundLength(value: number): number {
  if (!(value > 0) || !Number.isFinite(value)) return 0;
  const power = 10 ** Math.floor(Math.log10(value));
  const lead = value / power;
  // `toPrecision` : 0,2 et non 0,20000000000000004.
  return Number(((lead >= 5 ? 5 : lead >= 2 ? 2 : 1) * power).toPrecision(1));
}

export interface DistanceRings {
  /** Centre des cercles à l'écran. */
  x: number;
  y: number;
  /** Écart entre deux cercles, en kilomètres et en pixels. */
  stepKm: number;
  stepPx: number;
  count: number;
}

/**
 * Cercles de distance autour d'un point (le centre d'une ville), pour la vue de près : un cercle
 * tous les `stepKm`, espacés d'environ `targetPx` pixels, assez nombreux pour couvrir l'écran.
 * `null` si le point est derrière le globe.
 */
export function distanceRings(camera: GlobeCamera, viewport: GlobeViewport, lon: number, lat: number, targetPx = 95): DistanceRings | null {
  const at = projectPoint(camera, viewport, lon, lat);
  if (at.depth <= 0) return null;
  const perPixel = kmPerPixel(camera, viewport);
  const stepKm = roundLength(perPixel * targetPx);
  if (stepKm <= 0) return null;
  const stepPx = stepKm / perPixel;
  // Le coin de l'écran le plus loin du centre des cercles.
  const reach = Math.hypot(Math.max(at.x, viewport.width - at.x), Math.max(at.y, viewport.height - at.y));
  return { x: at.x, y: at.y, stepKm, stepPx, count: Math.min(12, Math.ceil(reach / stepPx)) };
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/**
 * Vol d'une vue à une autre (`t` de 0 à 1) : on recule un peu au milieu quand le trajet est long,
 * pour voir où l'on va, puis on redescend.
 */
export function flyCamera(from: GlobeCamera, to: GlobeCamera, t: number): GlobeCamera {
  if (t <= 0) return clampCamera(from);
  if (t >= 1) return clampCamera(to);
  const k = easeInOut(t);
  const dLon = normalizeLon(to.lon - from.lon);
  const distance = angularDistance(from.lon, from.lat, to.lon, to.lat);
  // Largeur de vue (en degrés) au zoom le plus serré des deux : au-delà, on prend de la hauteur.
  const span = 60 / Math.min(from.zoom, to.zoom);
  const hop = Math.min(1, distance / Math.max(span, 1e-6)) * 0.7;
  const logZoom = Math.log(from.zoom) + (Math.log(to.zoom) - Math.log(from.zoom)) * k;
  const dip = 1 - hop * Math.sin(Math.PI * k);
  return clampCamera({ lon: from.lon + dLon * k, lat: from.lat + (to.lat - from.lat) * k, zoom: Math.exp(logZoom) * dip });
}

/** Zoom qui fait tenir un cercle de `degrees` degrés de rayon dans `pixels` pixels. */
export function zoomToFit(viewport: GlobeViewport, degrees: number, pixels: number): number {
  const reach = Math.sin(Math.min(89, Math.max(0.0005, degrees)) * RAD);
  return Math.max(GLOBE_MIN_ZOOM, Math.min(GLOBE_MAX_ZOOM, pixels / (viewport.radius * reach)));
}

// ---------------------------------------------------------------------------
// Dessin du fond de carte (chemins SVG)
// ---------------------------------------------------------------------------

/** Rayon (radians) de la portion de sphère visible dans l'écran. */
function viewCap(camera: GlobeCamera, viewport: GlobeViewport): number {
  const scale = viewport.radius * camera.zoom;
  const far = Math.max(
    Math.hypot(viewport.cx, viewport.cy),
    Math.hypot(viewport.width - viewport.cx, viewport.cy),
    Math.hypot(viewport.cx, viewport.height - viewport.cy),
    Math.hypot(viewport.width - viewport.cx, viewport.height - viewport.cy),
  );
  return far >= scale ? Math.PI / 2 : Math.asin(far / scale);
}

function inView(line: GlobeLine, m: number[], cap: number): boolean {
  const depth = (m[6] as number) * line.center[0] + (m[7] as number) * line.center[1] + (m[8] as number) * line.center[2];
  return Math.acos(Math.max(-1, Math.min(1, depth))) <= cap + line.radius;
}

function fmt(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/**
 * Terres : un chemin SVG par couleur de pays (règle de remplissage « evenodd », pour les enclaves).
 * Ce qui passe derrière le globe est rabattu sur son bord : le remplissage reste juste.
 */
export function landPaths(layer: GlobeLayer, camera: GlobeCamera, viewport: GlobeViewport): string[] {
  const m = cameraMatrix(camera);
  const scale = viewport.radius * camera.zoom;
  const cap = viewCap(camera, viewport);
  const { cx, cy } = viewport;
  const m0 = m[0] as number, m1 = m[1] as number, m2 = m[2] as number;
  const m3 = m[3] as number, m4 = m[4] as number, m5 = m[5] as number;
  const m6 = m[6] as number, m7 = m[7] as number, m8 = m[8] as number;

  return layer.rings.map((rings) => {
    let d = '';
    for (const ring of rings) {
      if (!inView(ring, m, cap)) continue;
      const xyz = ring.xyz;
      const count = xyz.length / 3;
      let part = '';
      let seen = false;
      let lastX = Infinity;
      let lastY = Infinity;
      const last = (count - 1) * 3;
      let px = m0 * (xyz[last] as number) + m1 * (xyz[last + 1] as number) + m2 * (xyz[last + 2] as number);
      let py = m3 * (xyz[last] as number) + m4 * (xyz[last + 1] as number) + m5 * (xyz[last + 2] as number);
      let pz = m6 * (xyz[last] as number) + m7 * (xyz[last + 1] as number) + m8 * (xyz[last + 2] as number);
      for (let i = 0; i < xyz.length; i += 3) {
        const vx = xyz[i] as number;
        const vy = xyz[i + 1] as number;
        const vz = xyz[i + 2] as number;
        const x = m0 * vx + m1 * vy + m2 * vz;
        const y = m3 * vx + m4 * vy + m5 * vz;
        const z = m6 * vx + m7 * vy + m8 * vz;
        let ex = x;
        let ey = y;
        if ((pz >= 0) !== (z >= 0)) {
          // Le contour passe le bord du globe : point exact de passage, posé sur le bord.
          const t = pz / (pz - z);
          const ix = px + (x - px) * t;
          const iy = py + (y - py) * t;
          const norm = Math.hypot(ix, iy) || 1;
          const sx = cx + (scale * ix) / norm;
          const sy = cy - (scale * iy) / norm;
          part += (part === '' ? 'M' : 'L') + fmt(sx) + ' ' + fmt(sy);
          lastX = sx;
          lastY = sy;
        }
        if (z >= 0) seen = true;
        else {
          const norm = Math.hypot(x, y);
          if (norm < 1e-6) {
            px = x;
            py = y;
            pz = z;
            continue;
          }
          ex = x / norm;
          ey = y / norm;
        }
        const sx = cx + scale * ex;
        const sy = cy - scale * ey;
        if (Math.abs(sx - lastX) + Math.abs(sy - lastY) >= 0.6) {
          part += (part === '' ? 'M' : 'L') + fmt(sx) + ' ' + fmt(sy);
          lastX = sx;
          lastY = sy;
        }
        px = x;
        py = y;
        pz = z;
      }
      if (seen && part !== '') d += part + 'Z';
    }
    return d;
  });
}

/** Côtes et frontières : deux chemins SVG de lignes ouvertes (rien derrière le globe). */
export function linePaths(layer: GlobeLayer, camera: GlobeCamera, viewport: GlobeViewport): { coast: string; border: string } {
  const m = cameraMatrix(camera);
  const scale = viewport.radius * camera.zoom;
  const cap = viewCap(camera, viewport);
  const { cx, cy } = viewport;
  let coast = '';
  let border = '';
  for (const arc of layer.arcs) {
    if (!inView(arc, m, cap)) continue;
    const xyz = arc.xyz;
    let d = '';
    let drawing = false;
    let lastX = Infinity;
    let lastY = Infinity;
    let px = 0;
    let py = 0;
    let pz = -1;
    for (let i = 0; i < xyz.length; i += 3) {
      const vx = xyz[i] as number;
      const vy = xyz[i + 1] as number;
      const vz = xyz[i + 2] as number;
      const x = (m[0] as number) * vx + (m[1] as number) * vy + (m[2] as number) * vz;
      const y = (m[3] as number) * vx + (m[4] as number) * vy + (m[5] as number) * vz;
      const z = (m[6] as number) * vx + (m[7] as number) * vy + (m[8] as number) * vz;
      if (i > 0 && (pz >= 0) !== (z >= 0)) {
        const t = pz / (pz - z);
        const sx = cx + scale * (px + (x - px) * t);
        const sy = cy - scale * (py + (y - py) * t);
        d += (drawing ? 'L' : 'M') + fmt(sx) + ' ' + fmt(sy);
        drawing = z >= 0;
        lastX = sx;
        lastY = sy;
      }
      if (z >= 0) {
        const sx = cx + scale * x;
        const sy = cy - scale * y;
        if (!drawing) {
          d += 'M' + fmt(sx) + ' ' + fmt(sy);
          drawing = true;
          lastX = sx;
          lastY = sy;
        } else if (Math.abs(sx - lastX) + Math.abs(sy - lastY) >= 0.6 || i === xyz.length - 3) {
          d += 'L' + fmt(sx) + ' ' + fmt(sy);
          lastX = sx;
          lastY = sy;
        }
      } else drawing = false;
      px = x;
      py = y;
      pz = z;
    }
    if (arc.border) border += d;
    else coast += d;
  }
  return { coast, border };
}

// ---------------------------------------------------------------------------
// Épingles
// ---------------------------------------------------------------------------

/** Familles de lieux du globe : ce qui se trie d'un geste. */
export type PlaceFamily = 'sights' | 'museums' | 'nature' | 'water' | 'fun' | 'food' | 'out';

export const PLACE_FAMILIES: readonly PlaceFamily[] = ['sights', 'museums', 'nature', 'water', 'fun', 'food', 'out'];

export const FAMILY_OF_KIND: Record<PlaceKind, PlaceFamily> = {
  monument: 'sights',
  church: 'sights',
  neighborhood: 'sights',
  museum: 'museums',
  park: 'nature',
  viewpoint: 'nature',
  beach: 'water',
  waterSport: 'water',
  swimming: 'water',
  lake: 'nature',
  harbor: 'water',
  themePark: 'fun',
  waterPark: 'fun',
  zoo: 'fun',
  aquarium: 'fun',
  experience: 'fun',
  restaurant: 'food',
  pizzeria: 'food',
  streetFood: 'food',
  gelateria: 'food',
  cafe: 'food',
  market: 'food',
  bar: 'out',
  shopping: 'out',
  bowling: 'out',
  miniGolf: 'out',
  escapeGame: 'out',
  arcade: 'out',
  cinema: 'out',
  sleighRide: 'nature',
  nordicSki: 'nature',
  snowshoe: 'nature',
  skiTour: 'nature',
  iceSkating: 'fun',
  snowPark: 'fun',
  zipLine: 'fun',
  paragliding: 'nature',
  skydiving: 'fun',
  bungee: 'fun',
  viaFerrata: 'nature',
  adventurePark: 'fun',
  climbing: 'fun',
  karting: 'fun',
  playground: 'fun',
  indoorPlay: 'fun',
  dogPark: 'nature',
  pool: 'fun',
  library: 'museums',
  artsCentre: 'museums',
  horseRiding: 'nature',
  winery: 'food',
  farmShop: 'food',
  vet: 'out',
  petShop: 'out',
  adaptedToilets: 'out',
  medicalShop: 'out',
  guide: 'out',
  travelAgency: 'out',
  localShop: 'out',
  resortFun: 'fun',
  theatre: 'out',
  opera: 'out',
  golf: 'nature',
  spa: 'out',
  themedShop: 'out',
  gym: 'out',
  iceRink: 'out',
  skiShop: 'out',
  skiSchool: 'out',
  sledRun: 'nature',
  stadium: 'out',
  supermarket: 'out',
  grocery: 'out',
  bakery: 'out',
  pharmacy: 'out',
};

/** Une épingle du globe : une destination, une idée de voyage ou un lieu. */
export interface GlobePin {
  id: string;
  lon: number;
  lat: number;
  /** Les plus lourdes passent devant et donnent leur nom aux groupes. */
  weight: number;
}

export interface PlacedPin<T extends GlobePin = GlobePin> {
  pin: T;
  x: number;
  y: number;
}

/** Épingles visibles (face à nous et dans l'écran, avec une marge), avec leur position. */
export function placePins<T extends GlobePin>(pins: readonly T[], camera: GlobeCamera, viewport: GlobeViewport, margin = 24): PlacedPin<T>[] {
  const m = cameraMatrix(camera);
  const scale = viewport.radius * camera.zoom;
  const out: PlacedPin<T>[] = [];
  for (const pin of pins) {
    const v = unitVector(pin.lon, pin.lat);
    const depth = (m[6] as number) * v[0] + (m[7] as number) * v[1] + (m[8] as number) * v[2];
    // Tout au bord du globe, une épingle serait écrasée : on attend qu'elle tourne vers nous.
    if (depth < 0.12) continue;
    const x = viewport.cx + scale * ((m[0] as number) * v[0] + (m[1] as number) * v[1] + (m[2] as number) * v[2]);
    const y = viewport.cy - scale * ((m[3] as number) * v[0] + (m[4] as number) * v[1] + (m[5] as number) * v[2]);
    if (x < -margin || y < -margin || x > viewport.width + margin || y > viewport.height + margin) continue;
    out.push({ pin, x, y });
  }
  return out;
}

export interface PinCluster<T extends GlobePin = GlobePin> {
  /** L'épingle la plus lourde du groupe : elle donne la position et le nom. */
  lead: T;
  x: number;
  y: number;
  members: T[];
}

/**
 * Regroupe les épingles trop proches à l'écran (moins de `radius` pixels du chef de groupe).
 * Les plus lourdes d'abord : le résultat ne dépend pas de l'ordre d'arrivée.
 */
export function clusterPins<T extends GlobePin>(placed: readonly PlacedPin<T>[], radius: number): PinCluster<T>[] {
  const sorted = [...placed].sort((a, b) => b.pin.weight - a.pin.weight || (a.pin.id < b.pin.id ? -1 : 1));
  const clusters: PinCluster<T>[] = [];
  const limit = radius * radius;
  for (const item of sorted) {
    let home: PinCluster<T> | null = null;
    for (const cluster of clusters) {
      const dx = cluster.x - item.x;
      const dy = cluster.y - item.y;
      if (dx * dx + dy * dy <= limit) {
        home = cluster;
        break;
      }
    }
    if (home) home.members.push(item.pin);
    else clusters.push({ lead: item.pin, x: item.x, y: item.y, members: [item.pin] });
  }
  return clusters;
}

/**
 * Vue qui montre tout un groupe d'épingles : centrée sur son chef, assez large pour les voir toutes
 * (jamais moins que le double du zoom actuel : toucher un groupe rapproche toujours).
 */
export function cameraForPins(pins: readonly GlobePin[], lead: GlobePin, current: GlobeCamera, viewport: GlobeViewport): GlobeCamera {
  let reach = 0;
  for (const pin of pins) reach = Math.max(reach, angularDistance(lead.lon, lead.lat, pin.lon, pin.lat));
  const pixels = Math.min(viewport.width, viewport.height) * 0.32;
  const fit = reach > 0 ? zoomToFit(viewport, reach, pixels) : current.zoom * 3;
  return clampCamera({ lon: lead.lon, lat: lead.lat, zoom: Math.max(current.zoom * 2, fit) });
}

// ---------------------------------------------------------------------------
// Trajet (road trip)
// ---------------------------------------------------------------------------

export interface GlobePoint {
  lon: number;
  lat: number;
}

/**
 * Caméra qui montre tous ces points : centrée sur leur milieu, zoomée pour que le plus éloigné arrive à
 * `fill` (part du rayon du globe ; 0,6 laisse la place des épingles et de leurs noms). `null` sans point.
 */
export function cameraToFit(points: readonly GlobePoint[], fill = 0.6): GlobeCamera | null {
  const first = points[0];
  if (!first) return null;
  let x = 0;
  let y = 0;
  let z = 0;
  for (const point of points) {
    const v = unitVector(point.lon, point.lat);
    x += v[0];
    y += v[1];
    z += v[2];
  }
  const norm = Math.hypot(x, y, z);
  // Des points aux antipodes n'ont pas de milieu : on regarde le premier.
  const lon = norm < 1e-6 ? first.lon : Math.atan2(x, z) / RAD;
  const lat = norm < 1e-6 ? first.lat : Math.asin(Math.max(-1, Math.min(1, y / norm))) / RAD;
  let reach = 0;
  for (const point of points) reach = Math.max(reach, angularDistance(lon, lat, point.lon, point.lat));
  // Un seul lieu (ou des lieux voisins) : on reste assez loin pour voir les côtes.
  const zoom = reach < 0.3 ? 120 : Math.min(120, fill / Math.sin(Math.min(89, reach) * RAD));
  return clampCamera({ lon, lat, zoom });
}

/**
 * Tracé SVG d'un trajet passant par ces points, en arcs de grand cercle (le plus court chemin sur la Terre).
 * Ce qui passe derrière le globe n'est pas tracé.
 */
export function routePath(points: readonly GlobePoint[], camera: GlobeCamera, viewport: GlobeViewport, stepDegrees = 1): string {
  const m = cameraMatrix(camera) as [number, number, number, number, number, number, number, number, number];
  const scale = viewport.radius * camera.zoom;
  let d = '';
  let pen = false;
  const draw = (v: Vec3) => {
    if (m[6] * v[0] + m[7] * v[1] + m[8] * v[2] < 0) {
      pen = false;
      return;
    }
    const x = viewport.cx + scale * (m[0] * v[0] + m[1] * v[1] + m[2] * v[2]);
    const y = viewport.cy - scale * (m[3] * v[0] + m[4] * v[1] + m[5] * v[2]);
    d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    pen = true;
  };
  for (let index = 0; index + 1 < points.length; index += 1) {
    const from = points[index] as GlobePoint;
    const to = points[index + 1] as GlobePoint;
    const a = unitVector(from.lon, from.lat);
    const b = unitVector(to.lon, to.lat);
    const omega = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    const sin = Math.sin(omega);
    const steps = Math.max(1, Math.ceil(omega / (stepDegrees * RAD)));
    for (let step = index === 0 ? 0 : 1; step <= steps; step += 1) {
      const t = step / steps;
      if (sin < 1e-9) {
        draw(t < 1 ? a : b);
        continue;
      }
      const ka = Math.sin((1 - t) * omega) / sin;
      const kb = Math.sin(t * omega) / sin;
      draw([ka * a[0] + kb * b[0], ka * a[1] + kb * b[1], ka * a[2] + kb * b[2]]);
    }
  }
  return d;
}
