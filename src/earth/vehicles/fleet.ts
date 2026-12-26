/**
 * Où dessiner chaque véhicule à cet instant. Une nouvelle position arrive toutes les 15 à 20 secondes ;
 * entre deux, le véhicule avance le long de son chemin. Il ne dépasse jamais la dernière position reçue.
 */
import { clamp01, smooth } from '../gl';
import { toMercator } from '../projector';
import type { EarthVehicle } from '../protocol';

const EARTH = 40075016.686;
const RAD = Math.PI / 180;
/** Plus loin que ça de son nouveau chemin, il y réapparaît au lieu de traverser la ville. */
const JUMP = 420;
/** Dessiné un peu en avance sur la nouvelle position (GPS imprécis) : il attend au lieu de reculer. */
const HOLD = 70;
const SETTLE_MS = 1700;
const FADE_MS = 500;
const DEFAULT_MS = 15000;
/** Un point au moins tous les 24 m : le véhicule suit aussi les bosses du terrain. */
const STRIDE = 24;

/** Chemin en coordonnées de carte (0 à 1), hauteur du sol et mètres parcourus à chaque point. */
interface Track {
  x: number[];
  y: number[];
  z: number[];
  along: number[];
  /** Relief pour lequel les hauteurs ont été lues. */
  stamp: number;
}

export interface Mover {
  vehicle: EarthVehicle;
  /** Mètres par unité de carte, à cette latitude. */
  metres: number;
  /** Position dessinée, et hauteur du sol. */
  x: number;
  y: number;
  z: number;
  /** 0 → 1 à l'apparition, 1 → 0 au départ. */
  alpha: number;
  track: Track;
  /** Distance parcourue sur `track` à cet instant. */
  here: number;
  from: number;
  start: number;
  ms: number;
  /** Écart entre l'ancien dessin et le nouveau chemin : au départ, puis ce qu'il en reste. */
  gapX: number;
  gapY: number;
  offX: number;
  offY: number;
  hold: boolean;
  born: number;
  left: number | null;
}

export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Direction : sinus et cosinus du cap. */
  sin: number;
  cos: number;
  /** Pente du sol sous la caisse. */
  slope: number;
}

const total = ({ along }: Track) => along[along.length - 1];

function trackFor(vehicle: EarthVehicle, metres: number, shown: { x: number; y: number } | null): Track {
  const end = toMercator(vehicle.lon, vehicle.lat);
  let points: (readonly [number, number])[];
  if (vehicle.path && vehicle.path.length > 1) points = vehicle.path.map(([lon, lat]) => toMercator(lon, lat));
  else {
    const away = shown ? Math.hypot(end[0] - shown.x, end[1] - shown.y) * metres : Infinity;
    const back = 40 / metres;
    const angle = (vehicle.heading ?? 0) * RAD;
    points = away > 6 && away < JUMP ? [[shown!.x, shown!.y], end] : [[end[0] - Math.sin(angle) * back, end[1] + Math.cos(angle) * back], end];
  }
  const track: Track = { x: [], y: [], z: [], along: [], stamp: -1 };
  const add = (x: number, y: number, along: number) => {
    track.x.push(x);
    track.y.push(y);
    track.z.push(0);
    track.along.push(along);
  };
  for (const [x, y] of points) {
    const last = track.x.length - 1;
    if (last < 0) {
      add(x, y, 0);
      continue;
    }
    const [x0, y0, from] = [track.x[last], track.y[last], track.along[last]];
    const step = Math.hypot(x - x0, y - y0) * metres;
    // Deux points confondus feraient perdre la direction.
    if (step < 0.05) continue;
    const parts = Math.ceil(step / STRIDE);
    for (let i = 1; i <= parts; i++) add(x0 + ((x - x0) * i) / parts, y0 + ((y - y0) * i) / parts, from + (step * i) / parts);
  }
  if (track.x.length < 2) {
    track.x.unshift(track.x[0]);
    track.y.unshift(track.y[0] + 40 / metres);
    track.z.unshift(0);
    track.along = [0, 40];
  }
  return track;
}

/** Point du chemin à cette distance (`x`, `y`, hauteur du sol) ; au-delà des bouts, on continue tout droit. */
function spot({ x, y, z, along }: Track, at: number): [number, number, number] {
  let low = 0;
  let high = along.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (along[middle] <= at) low = middle;
    else high = middle;
  }
  const t = (at - along[low]) / (along[high] - along[low]);
  return [x[low] + (x[high] - x[low]) * t, y[low] + (y[high] - y[low]) * t, z[low] + (z[high] - z[low]) * clamp01(t)];
}

/** Endroit du chemin le plus proche d'un point. */
function nearest({ x, y, along }: Track, px: number, py: number): { at: number; away: number } {
  let best = { at: 0, away: Infinity };
  for (let i = 0; i + 1 < x.length; i++) {
    const dx = x[i + 1] - x[i];
    const dy = y[i + 1] - y[i];
    const t = clamp01(((px - x[i]) * dx + (py - y[i]) * dy) / (dx * dx + dy * dy));
    const away = Math.hypot(x[i] + dx * t - px, y[i] + dy * t - py);
    // À égalité, le passage le plus avancé.
    if (away <= best.away) best = { at: along[i] + (along[i + 1] - along[i]) * t, away };
  }
  return best;
}

/** La place d'une caisse rigide de `length` mètres dont l'avant est à `front` : elle suit la courbe des rails. */
export function poseOf(mover: Mover, front: number, length: number): Pose {
  const [ax, ay, az] = spot(mover.track, front);
  const [bx, by, bz] = spot(mover.track, front - length);
  const size = Math.hypot(ax - bx, ay - by) || 1;
  return { x: (ax + bx) / 2 + mover.offX, y: (ay + by) / 2 + mover.offY, z: (az + bz) / 2, sin: (ax - bx) / size, cos: (by - ay) / size, slope: (az - bz) / length };
}

export const lonOf = (x: number) => x * 360 - 180;
export const latOf = (y: number) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / RAD;

export class Fleet {
  private movers = new Map<string, Mover>();
  private ground: ((lon: number, lat: number) => number) | null = null;
  private stamp = 0;
  /** Vrai tant que quelque chose bouge. */
  moving = false;

  get list(): Iterable<Mover> {
    return this.movers.values();
  }

  get size(): number {
    return this.movers.size;
  }

  find(id: string): Mover | undefined {
    const mover = this.movers.get(id);
    return mover && mover.left === null ? mover : undefined;
  }

  /** Le relief a changé (`null` : terrain plat). */
  setGround(ground: ((lon: number, lat: number) => number) | null) {
    this.ground = ground;
    this.stamp++;
  }

  /** Nouvelles positions. `calm` : pas de mouvement, chacun apparaît à sa place. */
  update(vehicles: readonly EarthVehicle[], now: number, calm = false) {
    const kept = new Set<string>();
    for (const vehicle of vehicles) {
      kept.add(vehicle.id);
      const old = this.movers.get(vehicle.id);
      if (old && old.left === null && old.vehicle.lon === vehicle.lon && old.vehicle.lat === vehicle.lat) {
        // Même position : seuls la couleur, l'étiquette ou l'âge ont changé.
        old.vehicle = vehicle;
        continue;
      }
      this.movers.set(vehicle.id, this.launch(vehicle, now, calm, old && old.left === null ? old : undefined));
    }
    for (const [id, mover] of this.movers) if (!kept.has(id) && mover.left === null) mover.left = now;
    this.moving = this.movers.size > 0;
  }

  private launch(vehicle: EarthVehicle, now: number, calm: boolean, old?: Mover): Mover {
    const metres = EARTH * Math.cos(vehicle.lat * RAD);
    const track = trackFor(vehicle, metres, old ?? null);
    const end = total(track);
    const mover: Mover = {
      vehicle, metres, track, x: 0, y: 0, z: 0, alpha: 0, here: end, from: end, start: now, ms: Math.max(1, vehicle.ms ?? DEFAULT_MS),
      gapX: 0, gapY: 0, offX: 0, offY: 0, hold: false, born: now, left: null,
    };
    if (old) {
      mover.born = old.born;
      const { at, away } = nearest(track, old.x, old.y);
      if (!calm && away * metres < JUMP) {
        const [x, y] = spot(track, at);
        mover.from = mover.here = at;
        mover.gapX = mover.offX = old.x - x;
        mover.gapY = mover.offY = old.y - y;
        mover.hold = end - at < 1 && away * metres < HOLD;
      } else mover.born = now;
    }
    const [x, y] = spot(track, mover.here);
    mover.x = x + mover.offX;
    mover.y = y + mover.offY;
    return mover;
  }

  /** Fait avancer tout le monde. */
  frame(now: number, calm = false) {
    this.moving = false;
    for (const [id, mover] of this.movers) {
      const { track } = mover;
      if (track.stamp !== this.stamp) {
        const { ground } = this;
        for (let i = 0; i < track.x.length; i++) track.z[i] = ground ? ground(lonOf(track.x[i]), latOf(track.y[i])) : 0;
        track.stamp = this.stamp;
      }
      const age = now - mover.start;
      const t = clamp01(age / mover.ms);
      mover.here = mover.from + (total(track) - mover.from) * t;
      const [x, y, z] = spot(track, mover.here);
      if (!mover.hold && (mover.offX || mover.offY)) {
        const rest = 1 - smooth(0, SETTLE_MS, age);
        mover.offX = mover.gapX * rest;
        mover.offY = mover.gapY * rest;
        if (rest > 0) this.moving = true;
      }
      mover.x = x + mover.offX;
      mover.y = y + mover.offY;
      mover.z = z;
      if (t < 1 && total(track) - mover.from > 0.3) this.moving = true;
      mover.alpha = calm ? 1 : clamp01((now - mover.born) / FADE_MS);
      if (mover.left !== null) {
        const gone = calm ? 1 : clamp01((now - mover.left) / FADE_MS);
        mover.alpha *= 1 - gone;
        if (gone >= 1) this.movers.delete(id);
      }
      if (mover.alpha < 1) this.moving = true;
    }
  }

  /** Vitesse la plus grande, en mètres par seconde (40 pendant une apparition) : sert à ne pas redessiner pour rien. */
  topSpeed(now: number): number {
    let top = 0;
    for (const { track, from, start, ms, alpha } of this.movers.values()) {
      if (alpha < 1) return 40;
      if (now - start < ms) top = Math.max(top, ((total(track) - from) / ms) * 1000);
    }
    return top;
  }
}
