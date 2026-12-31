/**
 * Un train posé sur son chemin : des voitures raides, attachées l'une à l'autre par le même point. Chaque attelage est SUR le
 * chemin, à une longueur de voiture du précédent : quel que soit le virage, aucune voiture ne se détache de sa voisine.
 */
import { TRAIN } from './lamps';
import { distanceBetween, headingBetween, type Place, type Track } from './track';

type Spot = { lon: number; lat: number };

export interface Car extends Spot {
  part: (typeof TRAIN)[number]['part'];
  turned: boolean;
  /** Vers l'avant du train, en degrés. */
  heading: number;
  /** Ses deux attelages. */
  front: Place;
  back: Place;
}

/** Du milieu de la motrice à son nez, en longueurs de véhicule. */
export const NOSE = TRAIN[0].half;
/** Le train entier, de la tête à la queue. */
export const RAKE = TRAIN.reduce((sum, { half }) => sum + 2 * half, 0);
/** Au-delà, deux voitures se plient au lieu de se suivre (degrés), ou leur milieu quitte le chemin (en longueurs). */
const MOST = { bend: 32, aside: 0.12 };

/** Où est l'attelage suivant : à `long` mètres à vol d'oiseau de celui qui est à `distance`. `null` : avant le départ, ou un chemin trop replié. */
function hitch(track: Track, distance: number, long: number): number | null {
  const from = track.placeAt(distance);
  let back = long;
  for (let i = 0; i < 12; i++) {
    const short = long - distanceBetween(from, track.placeAt(distance - back));
    if (Math.abs(short) < long / 500) break;
    back += short;
    if (back > long * 1.4) return null;
  }
  // Le tout premier mètre du chemin compte encore.
  return distance - back >= -long / 200 ? Math.max(0, distance - back) : null;
}

const middle = (a: Spot, b: Spot): Spot => ({ lon: (a.lon + b.lon) / 2, lat: (a.lat + b.lat) / 2 });
const turn = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** Les voitures qui tiennent sur le chemin quand le nez du train est à `nose` : les trois, ou moins si la place ou la courbure manque. */
export function carsOn(track: Track, nose: number, size: number): Car[] {
  const cars: Car[] = [];
  let distance = Math.min(track.length, nose);
  for (const { part, turned, half } of TRAIN) {
    const next = hitch(track, distance, 2 * half * size);
    if (next === null) break;
    const [front, back] = [track.placeAt(distance), track.placeAt(next)];
    const [spot, heading] = [middle(front, back), headingBetween(back, front)];
    const aside = distanceBetween(spot, track.placeAt((distance + next) / 2));
    if (aside > MOST.aside * size || (cars.length > 0 && turn(heading, cars[cars.length - 1].heading) > MOST.bend)) break;
    cars.push({ part, turned, ...spot, heading, front, back });
    distance = next;
  }
  return cars;
}

/** La motrice seule : son milieu toujours sur le chemin, et dans le sens où il va sur sa longueur. */
export function engineOn(track: Track, distance: number, size: number): Car {
  const { lon, lat } = track.placeAt(distance);
  const heading = track.headingAt(distance, 2 * NOSE * size);
  const [first] = TRAIN;
  return { part: first.part, turned: first.turned, lon, lat, heading, front: track.placeAt(distance + NOSE * size), back: track.placeAt(distance - NOSE * size) };
}
