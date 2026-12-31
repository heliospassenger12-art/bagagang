/** Les voyageurs en route : où est chacun à l'heure que joue la carte. */
import { rgb } from '../city/palette';
import type { FullCamera } from '../flight';
import { clamp01, smooth } from '../gl';
import type { EarthClock, EarthTraveller } from '../protocol';
import { TRAIN } from './lamps';
import type { VehicleKind } from './models';
import { carsOn, engineOn, NOSE, RAKE, type Car } from './rake';
import { Track } from './track';

/** Longueur à l'écran (points) : voyageur raconté, puis les autres. */
export const LENGTH: Record<VehicleKind, readonly [scene: number, other: number]> = {
  plane: [176, 58],
  train: [92, 32],
  coach: [112, 50],
  car: [84, 42],
  boat: [126, 56],
};
/** Radar : des dizaines de véhicules à la fois. De loin (mètres dans un point), ils rapetissent pour moins se recouvrir. */
export const SMALL = 21;
const SHRINK = { from: 420, to: 2600, least: 0.62 };
/** Celui que l'on touche : combien de fois plus grand. */
const PICKED = 1.6;
/** Touché ou raconté, il grandit sous nos yeux au lieu de changer d'un coup (ms). */
const GROW_MS = 170;
/** Un retard annoncé change l'endroit où il est : il y glisse le long de son chemin, au lieu de sauter. */
const SLIDE_MS = 1600;
/** Plus près, l'écart ne se voit pas ; plus loin de son nouveau chemin, il n'est plus dessus. */
const SLIDE = { least: 40, aside: 3000 };
/** Vu de trop loin, un train entier couvrirait une région de son trajet : au-delà de cette part du chemin, la motrice seule. */
const RAKE_SHARE = 0.2;
/** Les voitures s'en vont dès qu'elles ne tiennent plus, et ne reviennent qu'après un moment sans virage serré (ms) : elles ne clignotent pas. */
const RAKE_BACK_MS = 1200;
const RAKE_FADE_MS = 500;
/** Hauteur de vol dessinée (points) : à sa vraie hauteur, un avion toucherait presque le sol. */
const LIFT = { share: 0.16, least: 14, most: 84, small: 7 };

export interface Ride {
  traveller: EarthTraveller;
  track: Track;
  color: [number, number, number];
  /** Apparition, de 0 à 1. */
  alpha: number;
  lon: number;
  lat: number;
  /** Hauteur dessinée au-dessus du sol (mètres de la carte). */
  lift: number;
  /** Hauteur réelle (mètres). */
  metres: number;
  distance: number;
  heading: number;
  moving: boolean;
  /** Longueur du véhicule dessiné : points de l'écran, puis mètres de la carte. */
  points: number;
  size: number;
  growing: boolean;
  /** Couleur de sa carrosserie ; `null` : celle du modèle. */
  paint: [number, number, number] | null;
  /** Ce qu'il lui reste à rattraper le long de son chemin (mètres), et depuis quand. */
  slide: { metres: number; since: number } | null;
  /** Un train raconté : ses voitures, motrice en tête. Vide pour les autres véhicules. */
  cars: readonly Car[];
  /** De 0 (la motrice seule) à 1 (le train entier), et depuis quand les trois voitures tiennent sur le chemin. */
  whole: number;
  fitsSince: number | null;
}

export class Rides {
  readonly list: Ride[] = [];
  clock: EarthClock | null = null;
  sceneId: string | null = null;
  private last = 0;

  /** L'heure que joue la carte. */
  now(): number {
    const { clock } = this;
    return clock ? clock.from + (Date.now() - clock.at) * clock.speed : Date.now();
  }

  get size(): number {
    return this.list.length;
  }

  find(id: string): Ride | undefined {
    return this.list.find((ride) => ride.traveller.id === id);
  }

  get scene(): Ride | undefined {
    return this.sceneId === null ? undefined : this.find(this.sceneId);
  }

  update(travellers: readonly EarthTraveller[]) {
    const before = new Map(this.list.map((ride) => [ride.traveller.id, ride]));
    this.list.length = 0;
    for (const traveller of travellers) {
      if (!traveller.track.length) continue;
      const old = before.get(traveller.id);
      const same = old && sameWay(old.traveller.track, traveller.track);
      const track = same ? old.track : new Track(traveller.track);
      const slide = old && !same && old.alpha > 0 ? slideOf(track, old, this.now()) : (old?.slide ?? null);
      this.list.push({ lon: 0, lat: 0, lift: 0, metres: 0, distance: 0, heading: 0, moving: false, points: 0, size: 1, growing: false, alpha: 0, ...old, traveller, track, slide, cars: old?.cars ?? [], whole: old?.whole ?? 0, fitsSince: old?.fitsSince ?? null, color: rgb(traveller.color), paint: traveller.paint ? rgb(traveller.paint) : null });
    }
  }

  /**
   * `perPixel` : mètres de la carte dans un point de l'écran, au centre. `grown` : combien de fois un train est dessiné plus grand
   * à cet endroit de l'écran ; toutes ses voitures ont la même taille, sinon elles se sépareraient.
   */
  frame(perPixel: number, calm: boolean, grown: (ride: Ride, spot: { lon: number; lat: number }) => number = () => 1) {
    const clock = performance.now();
    const step = Math.min(200, clock - this.last);
    this.last = clock;
    const now = this.now();
    for (const ride of this.list) {
      const { track, traveller } = ride;
      const scene = traveller.id === this.sceneId;
      ride.alpha = calm ? 1 : Math.min(1, ride.alpha + step / 420);
      const wanted = lengthOf(traveller, scene, perPixel);
      ride.growing = !calm && ride.points > 0 && Math.abs(wanted - ride.points) > 0.5;
      ride.points = ride.growing ? ride.points + (wanted - ride.points) * (1 - Math.exp(-step / GROW_MS)) : wanted;
      const train = isTrain(ride);
      ride.size = ride.points * perPixel * (train ? grown(ride, track.placeAt(track.distanceAt(now))) : 1);
      if (train) this.couple(ride, now, clock, step, calm);
      if (ride.slide && (calm || clock - ride.slide.since >= SLIDE_MS)) ride.slide = null;
      ride.distance = distanceOf(ride, now);
      const place = track.placeAt(ride.distance);
      if (train) ride.cars = carsOf(ride);
      const [engine] = ride.cars;
      ride.lon = engine?.lon ?? place.lon;
      ride.lat = engine?.lat ?? place.lat;
      ride.metres = place.metres;
      ride.lift = this.liftOf(ride, place.metres, perPixel);
      ride.heading = engine?.heading ?? track.headingAt(ride.distance, ride.size);
      ride.moving = track.movingAt(now);
    }
  }

  /** Le train entier, ou la motrice seule. */
  private couple(ride: Ride, now: number, clock: number, step: number, calm: boolean) {
    const { track, size } = ride;
    const fits = RAKE * size <= track.length * RAKE_SHARE && carsOn(track, drawnAt({ ...ride, whole: 1 }, now) + NOSE * size, size).length === TRAIN.length;
    const first = ride.cars.length === 0;
    ride.fitsSince = fits ? (ride.fitsSince ?? clock) : null;
    if (calm || first) {
      ride.whole = fits ? 1 : 0;
      return;
    }
    const wanted = ride.fitsSince !== null && (ride.whole > 0 || clock - ride.fitsSince >= RAKE_BACK_MS) ? 1 : 0;
    ride.whole = clamp01(ride.whole + (wanted ? step : -step) / RAKE_FADE_MS);
  }

  liftOf({ track, traveller }: Ride, metres: number, perPixel: number): number {
    if (track.top <= 0) return 0;
    if (traveller.small) return Math.min(1, metres / 11000) * LIFT.small * perPixel;
    const high = Math.max(LIFT.least, Math.min(LIFT.most, (LIFT.share * track.length) / perPixel));
    // Au décollage, il quitte le sol tout de suite : on voit qu'il vole.
    return (metres / track.top) ** 0.8 * high * perPixel;
  }

  /** Temps avant la prochaine image utile (ms) ; `null` : rien ne bouge. */
  wait(calm: boolean): number | null {
    if (!this.list.length) return null;
    if (this.list.some((ride) => ride.alpha < 1 || ride.slide || ride.growing || (ride.whole > 0 && ride.whole < 1))) return 33;
    if (calm) return 1000;
    if (this.scene) return 33;
    return this.list.every((ride) => ride.traveller.small) ? 400 : 66;
  }
}

/** Le même chemin aux mêmes heures : dans l'app, la liste entière est réécrite à chaque envoi. */
function sameWay(a: EarthTraveller['track'], b: EarthTraveller['track']): boolean {
  return a === b || (a.length === b.length && a.every((point, i) => point.every((value, j) => value === b[i][j])));
}

/** De l'endroit où on le voit à celui où il devrait être. */
function slideOf(track: Track, old: Ride, now: number): Ride['slide'] {
  const { distance, away } = track.nearest(old);
  const metres = distance - drawnAt({ ...old, track }, now);
  return away < SLIDE.aside && Math.abs(metres) > SLIDE.least ? { metres, since: performance.now() } : null;
}

/** Un train que l'on raconte se dessine voiture par voiture ; sur le radar, c'est une miniature. */
export function isTrain({ traveller: { kind, small } }: Pick<Ride, 'traveller'>): boolean {
  return kind === 'train' && !small;
}

type Placed = Pick<Ride, 'track' | 'traveller' | 'size' | 'whole'>;

/**
 * Où le dessiner sur son chemin à l'heure `now`. Un train est dessiné bien plus long qu'en vrai : au départ, il a la queue
 * en gare, et à l'arrivée, la tête. Sinon ses voitures dépassent derrière la ville, jusque dans la mer.
 */
function drawnAt(ride: Placed, now: number): number {
  const { track, size, whole } = ride;
  const distance = track.distanceAt(now);
  if (!isTrain(ride)) return distance;
  const head = NOSE * size;
  const tail = (NOSE + (RAKE - 2 * NOSE) * whole) * size;
  const room = track.length - head - tail;
  // Vu de très loin, même la motrice est plus longue que son chemin : elle se pose au milieu.
  return room > 0 ? tail + (distance / track.length) * room : track.length / 2;
}

/** Ses voitures là où il est. La motrice seule a son milieu sur le chemin ; attelée, ce sont ses deux attelages. */
function carsOf({ track, distance, size, whole }: Ride): Car[] {
  const alone = engineOn(track, distance, size);
  const cars = whole > 0 ? carsOn(track, distance + NOSE * size, size) : [];
  if (cars.length < 2) return [alone];
  const [engine, ...others] = cars;
  const mix = (a: number, b: number) => a + (b - a) * whole;
  return [{ ...engine, lon: mix(alone.lon, engine.lon), lat: mix(alone.lat, engine.lat) }, ...others];
}

/** La même place, glissement compris. */
function distanceOf(ride: Placed & Pick<Ride, 'slide'>, now: number): number {
  const { slide } = ride;
  return drawnAt(ride, now) + (slide ? slide.metres * (1 - smooth(0, SLIDE_MS, performance.now() - slide.since)) : 0);
}

function lengthOf({ kind, small, picked }: EarthTraveller, scene: boolean, perPixel: number): number {
  if (!small) return LENGTH[kind][scene ? 0 : 1];
  const whole = SMALL * (kind === 'train' ? 0.78 : 1);
  if (picked) return whole * PICKED;
  const far = clamp01(Math.log2(perPixel / SHRINK.from) / Math.log2(SHRINK.to / SHRINK.from));
  return whole * (1 - (1 - SHRINK.least) * far);
}

/** Le doigt répond sur tout le véhicule : quelques places de sa tête à sa queue (un train en traîne trois longueurs). */
export function bodyOf({ traveller: { small }, track, distance, size, cars }: Ride): readonly { lon: number; lat: number; metres: number }[] {
  if (small) return [track.placeAt(distance)];
  if (cars.length) return [cars[0].front, ...cars.flatMap(({ lon, lat, back }) => [{ lon, lat, metres: 0 }, back])];
  return [0.35, 0, -0.35].map((part) => track.placeAt(distance + size * part));
}

/** À quel point il vole au-dessus des nuages (0 à 1). */
export function aboveClouds({ metres }: Ride): number {
  return smooth(2600, 5200, metres);
}

/** Cadrages du voyageur raconté. Un avion au sol se regarde de près, puis la carte s'éloigne avec lui. */
const SHOTS: Record<VehicleKind, { zoom: number; pitch: number; ground?: number }> = {
  plane: { zoom: 6.4, pitch: 66, ground: 11.6 },
  train: { zoom: 12.9, pitch: 74 },
  coach: { zoom: 13.1, pitch: 74 },
  car: { zoom: 13.2, pitch: 74 },
  boat: { zoom: 11.2, pitch: 73 },
};

/** On le voit de trois quarts arrière, et la carte se balance lentement d'un côté à l'autre. */
export function shotOf(ride: Ride, now: number, clock: number): FullCamera {
  const { track, traveller, size } = ride;
  const { zoom, pitch, ground } = SHOTS[traveller.kind];
  // Un train se regarde par son milieu, pas par sa tête.
  const distance = distanceOf(ride, now) - (isTrain(ride) ? size * (RAKE / 2 - NOSE) * ride.whole : 0);
  const { lon, lat, metres } = track.placeAt(distance);
  const high = ground === undefined || track.top <= 0 ? 1 : smooth(0, 0.7, metres / track.top);
  const near = zoom + ((ground ?? zoom) - zoom) * (1 - high);
  // La direction se lit sur une bonne longueur : la carte ne tourne pas à chaque virage.
  const heading = track.headingAt(distance, 9_000_000 / 2 ** near);
  return { lon, lat, zoom: near, pitch, bearing: ((heading - 56 + 25 * Math.sin(clock / 24000) + 540) % 360) - 180 };
}
