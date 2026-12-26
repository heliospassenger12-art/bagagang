/**
 * Un trajet joué en accéléré : l'exemple, ou l'aperçu de son propre trajet.
 *
 * Vu de près, un train ne peut pas filer trop vite : la carte n'aurait pas le temps d'arriver. On montre donc trois moments,
 * le départ, le milieu et l'arrivée ; un avion et un bateau se regardent d'une traite.
 */
import { instantOf, journeyTimes, type Journey, type JourneyVehicle } from '@/domain/journey';

/** Un moment du film : l'heure jouée va de `from` à `to`, `speed` fois plus vite que la vraie. */
export interface Scene {
  from: number;
  to: number;
  speed: number;
}

/** Assez lent pour que la carte suive, vue de la hauteur du voyageur raconté. */
const PACE: Record<JourneyVehicle, number> = { plane: 80, train: 5, coach: 8, car: 7, boat: 80 };
/** Un film qui se regarde d'une traite dure à peu près ce temps (secondes), même pour un long-courrier. */
const WHOLE = { plane: 75, boat: 120 };
const FASTEST = 300;
/** Trois moments d'un trajet au sol, en secondes de film. */
const ACT = 26;
/** On voit le véhicule attendre un instant avant de partir. */
const WAIT = 2;

const scene = (from: number, seconds: number, speed: number): Scene => ({ from, to: from + seconds * speed * 1000, speed });

/** `opens` : part du trajet déjà faite quand le film commence. */
export function filmOf(journey: Journey, opens = 0): Scene[] {
  const { start, end } = journeyTimes(journey);
  const { vehicle } = journey;
  if (vehicle === 'plane' || vehicle === 'boat') {
    const speed = Math.min(FASTEST, Math.max(PACE[vehicle], (end - start) / 1000 / WHOLE[vehicle]));
    const from = opens > 0 ? instantOf(journey, opens) : start - WAIT * speed * 1000;
    return [{ from, to: end, speed }];
  }
  const speed = PACE[vehicle];
  const act = ACT * speed * 1000;
  const first = opens > 0 ? instantOf(journey, opens) : start - WAIT * speed * 1000;
  // Ce qui reste est court : un seul moment.
  if (end - first < act * 3) return [{ from: first, to: end, speed }];
  const middle = Math.max(first + act, (start + end) / 2 - act / 2);
  const scenes = [scene(first, ACT, speed)];
  if (middle + act < end - act) scenes.push(scene(middle, ACT, speed));
  scenes.push({ from: end - act * 0.8, to: end, speed });
  return scenes;
}
