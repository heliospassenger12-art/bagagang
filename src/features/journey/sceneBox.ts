/** Où se pose le véhicule dans son décor dessiné (points). */
import type { JourneyVehicle } from '@/domain/journey';

import { PORTRAIT } from './VehiclePortrait';

/** Largeur du véhicule, en part de la scène, et la plus grande hauteur de son dessin. Le train est long et bas : son dessin est vide au-dessus de lui. */
const SIZE: Record<JourneyVehicle, readonly [wide: number, high: number]> = { plane: [0.62, 0.86], train: [0.92, 2.1], coach: [0.52, 0.86], car: [0.46, 0.86], boat: [0.5, 0.86] };
/** De combien le bas du dessin descend sous le haut du sol (points) : un pneu mord sur la route, une roue de train se pose sur le rail. */
const STANDS: Record<JourneyVehicle, number> = { plane: 3, train: 0.5, coach: 3, car: 3, boat: 5 };

/** Le haut du rail, de la route ou de l'eau. */
export const floorOf = (vehicle: JourneyVehicle, height: number) => Math.round(height * (vehicle === 'boat' ? 0.76 : 0.84));

export const portraitWidth = (vehicle: JourneyVehicle, width: number, height: number) => Math.min(width * SIZE[vehicle][0], (height * SIZE[vehicle][1]) / PORTRAIT.ratio);

/** Le haut du dessin, pour que ses roues ou sa quille touchent le sol. */
export const portraitTop = (vehicle: JourneyVehicle, floor: number, wide: number) => floor + STANDS[vehicle] - wide * PORTRAIT.ratio * PORTRAIT.floor;
