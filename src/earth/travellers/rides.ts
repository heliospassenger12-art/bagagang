/** Les voyageurs en route : où est chacun à l'heure que joue la carte. */
import { rgb } from '../city/palette';
import type { FullCamera } from '../flight';
import { smooth } from '../gl';
import type { EarthClock, EarthTraveller } from '../protocol';
import type { VehicleKind } from './models';
import { Track } from './track';

/** Longueur à l'écran (points) : voyageur raconté, puis les autres. */
export const LENGTH: Record<VehicleKind, readonly [scene: number, other: number]> = {
  plane: [176, 58],
  train: [92, 32],
  coach: [112, 50],
  car: [84, 42],
  boat: [126, 56],
};
/** Radar : des dizaines de véhicules à la fois. */
export const SMALL = 21;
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
  /** Longueur du véhicule dessiné (mètres de la carte). */
  size: number;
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
      const track = old && old.traveller.track === traveller.track ? old.track : new Track(traveller.track);
      this.list.push({ lon: 0, lat: 0, lift: 0, metres: 0, distance: 0, heading: 0, moving: false, size: 1, alpha: 0, ...old, traveller, track, color: rgb(traveller.color) });
    }
  }

  /** `perPixel` : mètres de la carte dans un point de l'écran, au centre. */
  frame(perPixel: number, calm: boolean) {
    const clock = performance.now();
    const step = Math.min(200, clock - this.last);
    this.last = clock;
    const now = this.now();
    for (const ride of this.list) {
      const { track, traveller } = ride;
      const scene = traveller.id === this.sceneId;
      ride.alpha = calm ? 1 : Math.min(1, ride.alpha + step / 420);
      ride.size = lengthOf(traveller, scene) * perPixel;
      ride.distance = track.distanceAt(now);
      const place = track.placeAt(ride.distance);
      ride.lon = place.lon;
      ride.lat = place.lat;
      ride.metres = place.metres;
      ride.lift = this.liftOf(ride, place.metres, perPixel);
      ride.heading = track.headingAt(ride.distance, ride.size);
      ride.moving = track.movingAt(now);
    }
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
    if (this.list.some((ride) => ride.alpha < 1)) return 33;
    if (calm) return 1000;
    if (this.scene) return 33;
    return this.list.every((ride) => ride.traveller.small) ? 400 : 66;
  }
}

function lengthOf(traveller: EarthTraveller, scene: boolean): number {
  return traveller.small ? (traveller.kind === 'train' ? SMALL * 0.78 : SMALL) : LENGTH[traveller.kind][scene ? 0 : 1];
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
export function shotOf({ track, traveller, size }: Ride, now: number, clock: number): FullCamera {
  const { zoom, pitch, ground } = SHOTS[traveller.kind];
  // Un train se regarde par son milieu, pas par sa tête.
  const distance = track.distanceAt(now) - (traveller.kind === 'train' ? size * 0.75 : 0);
  const { lon, lat, metres } = track.placeAt(distance);
  const high = ground === undefined || track.top <= 0 ? 1 : smooth(0, 0.7, metres / track.top);
  const near = zoom + ((ground ?? zoom) - zoom) * (1 - high);
  // La direction se lit sur une bonne longueur : la carte ne tourne pas à chaque virage.
  const heading = track.headingAt(distance, 9_000_000 / 2 ** near);
  return { lon, lat, zoom: near, pitch, bearing: ((heading - 56 + 25 * Math.sin(clock / 24000) + 540) % 360) - 180 };
}
