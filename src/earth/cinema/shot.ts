/** Ce que partagent toutes les couches pendant une image. */
import type { Picture, Values } from './gfx';
import type { Look } from './look';
import type { CinemaLevel } from './levels';
import type { Eye, Mat4, Vec3 } from './math';

export interface Shot {
  eye: Eye;
  /** De la scène vers l'image. */
  look: Mat4;
  mood: Look;
  level: CinemaLevel;
  /** Réglages communs : ciel, brume, lumière, ombres, regard. */
  common: Values;
  time: number;
  /** Secondes depuis l'image d'avant ; zéro : image fixe. */
  dt: number;
  frame: number;
  /** Chemin parcouru, en mètres. */
  way: number;
  speed: number;
  /** Centre du véhicule, son cap en radians, sa longueur. */
  at: Vec3;
  yaw: number;
  size: number;
  width: number;
  height: number;
}

export interface Textures {
  noise: Picture;
  detail: Picture;
}
