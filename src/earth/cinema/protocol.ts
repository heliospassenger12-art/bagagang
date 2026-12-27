/**
 * Le « langage » entre l'app et la vue cinéma (« À bord ») : du JSON, comme pour la Terre en 3D (`../protocol.ts`).
 * Le moteur ne sait rien des personnes ni du trajet : seulement le véhicule, l'heure du soleil et le temps qu'il fait.
 */
import type { VehicleKind } from '../travellers/models';

export interface CinemaSky {
  /** Chaque part va de 0 à 1. */
  clouds: number;
  rain: number;
  snow: number;
  fog: number;
  storm: number;
}

/** Ce que l'on voit autour du véhicule. */
export interface CinemaScene {
  vehicle: VehicleKind;
  /** Hauteur du soleil en degrés (négative : il est couché), et sa direction depuis l'avant du véhicule (90 = à droite). */
  sun: number;
  sunSide: number;
  /** `null` : météo inconnue, le ciel est dégagé. */
  sky: CinemaSky | null;
  /** Il avance ; sinon il attend le départ, ou il est arrivé. */
  moving: boolean;
  /** Avion : 0 = au sol ou dans les nuages, 1 = au-dessus. */
  above: number;
}

export interface CinemaOptions {
  scene: CinemaScene;
  /** « Réduire les animations » : une belle image, presque immobile ; on tourne toujours autour au doigt. */
  calm: boolean;
  /** Rien ne bouge et rien ne se calcule (écran quitté). */
  paused: boolean;
  /** Place prise en bas par la fiche, en part de la hauteur : le véhicule reste au milieu de ce qu'on voit. */
  bottom: number;
  /** Le nom écrit sur la carrosserie ; vide : rien. */
  name: string;
}

export type CinemaCommand =
  | { type: 'set'; options: Partial<CinemaOptions> }
  /** Tourner autour sans le doigt (boutons, VoiceOver) : degrés, puis distance (1 = pareil). */
  | { type: 'turn'; by: number; closer?: number };

export type CinemaEvent =
  | { type: 'ready' }
  | { type: 'failed'; reason: 'webgl' | 'script' }
  /** Le doigt a bougé la vue pour la première fois. */
  | { type: 'touched' };

export const DEFAULT_SKY: CinemaSky = { clouds: 0.18, rain: 0, snow: 0, fog: 0, storm: 0 };

export const DEFAULT_CINEMA: CinemaOptions = {
  scene: { vehicle: 'plane', sun: 30, sunSide: 60, sky: null, moving: true, above: 1 },
  calm: false,
  paused: false,
  bottom: 0,
  name: '',
};
