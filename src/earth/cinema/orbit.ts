/**
 * Tourner autour du véhicule : le doigt pousse, la vue continue sur sa lancée, puis reprend toute seule sa lente ronde.
 * Calcul pur : aucune horloge, aucun écran.
 */
import { clamp01, smooth } from '../gl';
import type { VehicleKind } from '../travellers/models';
import { MOON } from './look';
import { turnTo } from './math';

export interface OrbitLimits {
  /** Hauteur de l'œil en degrés (négative : vu d'en dessous). */
  low: number;
  high: number;
  /** Distance : 1 = le cadrage choisi pour ce véhicule. */
  near: number;
  far: number;
}

export interface OrbitState {
  /** Où est l'œil autour du véhicule : 0 = devant lui, 90 = à sa droite, 180 = derrière. */
  yaw: number;
  pitch: number;
  zoom: number;
}

export const LIMITS: Record<VehicleKind, OrbitLimits> = {
  plane: { low: -24, high: 72, near: 0.55, far: 2.1 },
  train: { low: 2, high: 60, near: 0.55, far: 2.2 },
  coach: { low: 2, high: 60, near: 0.55, far: 2.4 },
  car: { low: 2, high: 60, near: 0.6, far: 2.8 },
  boat: { low: 2.5, high: 65, near: 0.6, far: 2.4 },
};

/** Degrés par seconde de la ronde, et combien de temps après le dernier geste elle reprend. */
const ROUND = 2.6;
const REST = 4;
const WAKE = 4;
/** Freinage de la lancée : part gardée après une seconde. */
const GLIDE = 0.055;
const FASTEST = 420;
/** Au bord, la vue résiste puis revient. */
const GIVE = 9;

const PITCHES: Record<VehicleKind, number> = { plane: 14, train: 8, coach: 8, car: 9, boat: 12 };

/**
 * La première image : de trois quarts, face à la lumière quand le soleil est bas (contre-jour, reflets), avec la lumière de
 * côté quand il est haut. `sunSide` : direction du soleil depuis l'avant du véhicule.
 */
export function openingView(vehicle: VehicleKind, sun: number, sunSide: number): OrbitState {
  const night = sun < -7;
  const low = night || sun < 15;
  // L'œil regarde vers l'opposé de sa place : pour voir le soleil ou la lune devant soi, il se met de l'autre côté.
  const wanted = low ? sunSide + (night ? MOON.side : 0) + 180 + 5 : sunSide + (vehicle === 'plane' ? 120 : 62);
  // Jamais tout à fait de face ni de dos : c'est là que le véhicule est le moins beau. En plein jour, toujours de l'avant.
  // Le train aussi : ses voitures filent derrière lui.
  // Vus avec le soleil dans le dos, les nuages perdent leur relief : l'avion se regarde presque à contre-jour.
  const nice = vehicle === 'train' ? [34, -34] : low ? [38, 142, -142, -38] : [38, -38];
  let best = nice[0];
  for (const yaw of nice) if (Math.abs(turnTo(yaw, wanted)) < Math.abs(turnTo(best, wanted))) best = yaw;
  // On se rapproche du soleil sans perdre le trois quarts.
  const pull = turnTo(best, wanted);
  const most = vehicle === 'train' ? 5 : 14;
  return { yaw: best + Math.max(-most, Math.min(most, pull)), pitch: PITCHES[vehicle], zoom: 1 };
}

export class Orbit {
  yaw: number;
  pitch: number;
  zoom: number;
  private spin = 0;
  private lift = 0;
  private held = false;
  /** Secondes depuis le dernier geste ; à l'ouverture, la ronde part tout de suite. */
  private idle = REST;
  private way = 1;
  private goal: { yaw: number; zoom: number } | null = null;

  constructor(start: OrbitState, readonly limits: OrbitLimits, public calm = false) {
    this.yaw = start.yaw;
    this.pitch = start.pitch;
    this.zoom = start.zoom;
  }

  /** Quelque chose bouge encore sans que l'on touche. */
  get moving(): boolean {
    return this.held || !this.calm || Math.abs(this.spin) + Math.abs(this.lift) > 0.05 || this.goal !== null || this.outside() !== 0;
  }

  grab() {
    this.held = true;
    this.idle = 0;
    this.spin = this.lift = 0;
    this.goal = null;
  }

  /** Le doigt a glissé de tant de degrés, en `seconds`. */
  drag(yaw: number, pitch: number, seconds: number) {
    const { low, high } = this.limits;
    const past = this.pitch < low ? low - this.pitch : this.pitch > high ? this.pitch - high : 0;
    this.yaw += yaw;
    this.pitch += pitch / (1 + past * 0.9);
    this.pitch = Math.max(low - GIVE, Math.min(high + GIVE, this.pitch));
    if (seconds > 0) {
      const clip = (speed: number) => Math.max(-FASTEST, Math.min(FASTEST, speed));
      this.spin = this.spin * 0.45 + clip(yaw / seconds) * 0.55;
      this.lift = this.lift * 0.45 + clip(pitch / seconds) * 0.55;
    }
    if (Math.abs(yaw) > 0.05) this.way = Math.sign(yaw);
  }

  /** `factor` plus grand que 1 : on s'éloigne. */
  pinch(factor: number) {
    this.idle = 0;
    this.goal = null;
    this.zoom = Math.max(this.limits.near, Math.min(this.limits.far, this.zoom * factor));
  }

  /** `still` : le doigt s'est arrêté avant de se lever, il ne lance rien. */
  release(still = false) {
    this.held = false;
    this.idle = 0;
    if (still || this.calm) this.spin = this.lift = 0;
  }

  turn(by: number, closer = 1) {
    this.idle = 0;
    this.spin = this.lift = 0;
    const from = this.goal ?? { yaw: this.yaw, zoom: this.zoom };
    this.goal = { yaw: from.yaw + by, zoom: Math.max(this.limits.near, Math.min(this.limits.far, from.zoom * closer)) };
  }

  private outside(): number {
    const { low, high } = this.limits;
    return this.pitch < low ? low - this.pitch : this.pitch > high ? high - this.pitch : 0;
  }

  step(seconds: number) {
    const dt = Math.min(0.1, seconds);
    if (this.held) return;
    this.idle += dt;
    if (this.goal) {
      const t = this.calm ? 1 : 1 - Math.exp(-dt * 5);
      this.yaw += (this.goal.yaw - this.yaw) * t;
      this.zoom += (this.goal.zoom - this.zoom) * t;
      if (Math.abs(this.goal.yaw - this.yaw) < 0.05 && Math.abs(this.goal.zoom - this.zoom) < 0.002) this.goal = null;
      return;
    }
    const keep = Math.pow(GLIDE, dt);
    this.yaw += this.spin * dt;
    this.pitch += this.lift * dt;
    this.spin *= keep;
    this.lift *= keep;
    if (Math.abs(this.spin) < 0.05) this.spin = 0;
    if (Math.abs(this.lift) < 0.05) this.lift = 0;
    const back = this.outside();
    if (back !== 0) {
      this.lift = 0;
      this.pitch += Math.abs(back) < 0.02 ? back : back * (1 - Math.exp(-dt * 9));
    }
    if (!this.calm) this.yaw += this.way * ROUND * smooth(0, 1, clamp01((this.idle - REST) / WAKE)) * dt;
    // Un nombre qui grandirait sans fin perdrait sa finesse.
    if (Math.abs(this.yaw) > 720) this.yaw %= 360;
  }
}
