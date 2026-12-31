/** Où sont les feux de chaque véhicule, et comment se compose un train : la carte et la vue cinéma s'en servent. */
import type { rideLights } from '@/ui/earthColors';

import type { VehicleKind } from './models';
import type { Vec3 } from './space';

/** Les feux de chaque véhicule : place dans le modèle (avant, droite, haut), couleur, taille. */
export const LAMPS: Record<VehicleKind, readonly { at: Vec3; color: keyof typeof rideLights; size: number; blink?: boolean; low?: boolean }[]> = {
  plane: [
    { at: [-0.025, -0.533, 0.04], color: 'left', size: 0.11 },
    { at: [-0.025, 0.533, 0.04], color: 'right', size: 0.11 },
    { at: [-0.5, 0, 0.255], color: 'white', size: 0.09 },
    { at: [0.02, 0, 0.085], color: 'left', size: 0.2, blink: true },
    { at: [0.17, -0.12, -0.055], color: 'front', size: 0.16, low: true },
    { at: [0.17, 0.12, -0.055], color: 'front', size: 0.16, low: true },
  ],
  train: [
    { at: [0.44, -0.062, 0.125], color: 'front', size: 0.17 },
    { at: [0.44, 0.062, 0.125], color: 'front', size: 0.17 },
  ],
  coach: [
    { at: [0.49, -0.15, 0.135], color: 'front', size: 0.19 },
    { at: [0.49, 0.15, 0.135], color: 'front', size: 0.19 },
    { at: [-0.5, -0.165, 0.2], color: 'back', size: 0.13 },
    { at: [-0.5, 0.165, 0.2], color: 'back', size: 0.13 },
  ],
  car: [
    { at: [0.475, -0.17, 0.26], color: 'front', size: 0.24 },
    { at: [0.475, 0.17, 0.26], color: 'front', size: 0.24 },
    { at: [-0.47, -0.185, 0.22], color: 'back', size: 0.17 },
    { at: [-0.47, 0.185, 0.22], color: 'back', size: 0.17 },
  ],
  boat: [
    { at: [-0.062, 0, 0.585], color: 'white', size: 0.13 },
    { at: [0.16, -0.25, 0.21], color: 'left', size: 0.11 },
    { at: [0.16, 0.25, 0.21], color: 'right', size: 0.11 },
  ],
};
/** Un train : motrice, voiture, motrice retournée. `back` : distance entre les milieux et la tête ; `half` : de son milieu à son attelage. */
export const TRAIN = [
  { part: 'body', back: 0, half: 0.505, turned: false },
  { part: 'wagon', back: 0.896, half: 0.391, turned: false },
  { part: 'body', back: 1.792, half: 0.505, turned: true },
] as const;
