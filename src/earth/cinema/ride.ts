/** Le véhicule regardé : sa place, ses ombres, son reflet, ses feux. */
import { cinemaColors } from '@/ui/cinemaColors';
import { rideLights } from '@/ui/earthColors';

import { LAMPS, TRAIN } from '../travellers/lamps';
import { loadOne, type VehicleKind, type VehicleModel } from '../travellers/models';
import { Pass, type GL, type Picture, type Values } from './gfx';
import { lin } from './look';
import { multiply, place, poseOf, scale, type Mat4, type Vec3 } from './math';
import { makePlate, PLATES } from './nameplate';
import type { Puffs } from './puffs';
import { DARK_FRAGMENT, DARK_VERTEX, RIDE_FRAGMENT, RIDE_VERTEX } from './shaders/ride';
import type { Shot } from './shot';

export interface Body {
  /** Longueur d'un élément, en mètres. */
  size: number;
  /** Hauteur du milieu du véhicule, en part de sa longueur : c'est lui qu'on regarde. */
  middle: number;
  /** Part de la longueur que l'on veut voir dans la largeur de l'image. */
  span: number;
  /** Au-dessus de cette hauteur, ni vitre ni feu : ce sont des valises, ou la cheminée. */
  top: number;
  /** Ses phares sont peints sur sa forme ; ceux de l'avion et du bateau ne sont que des lueurs. */
  lamps: boolean;
}

export const BODIES: Record<VehicleKind, Body> = {
  plane: { size: 38, middle: 0.03, span: 1.24, top: 9, lamps: false },
  train: { size: 24, middle: 0.13, span: 1.05, top: 9, lamps: true },
  coach: { size: 11, middle: 0.27, span: 1.02, top: 0.462, lamps: true },
  car: { size: 4.1, middle: 0.33, span: 1.12, top: 0.53, lamps: true },
  boat: { size: 44, middle: 0.2, span: 1.1, top: 9, lamps: false },
};

/** Place d'un élément : centre, cap, nez, roulis (radians). */
export interface Pose {
  at: Vec3;
  yaw: number;
  pitch: number;
  roll: number;
  part: string;
  turned: boolean;
}

const GLOWS: Record<VehicleKind, number> = { plane: 1, train: 0.8, coach: 0.5, car: 0.14, boat: 0.9 };

export const trainParts = TRAIN;

export class Ride {
  private readonly body: Pass;
  private readonly dark: Pass;
  private model: VehicleModel | null = null;
  private plate: Picture | null = null;
  poses: Pose[] = [];
  private matrices: Mat4[] = [];

  constructor(private readonly gl: GL, readonly kind: VehicleKind, private readonly detail: Picture) {
    this.body = new Pass(gl, RIDE_VERTEX, RIDE_FRAGMENT);
    this.dark = new Pass(gl, DARK_VERTEX, DARK_FRAGMENT);
  }

  async load(assets: string, version: string, name: string) {
    const { finish } = PLATES[this.kind];
    [this.model, this.plate] = await Promise.all([loadOne(this.gl, `${assets}/vehicles`, this.kind, version), name ? makePlate(this.gl, finish, name, assets, version) : null]);
  }

  get size() {
    return BODIES[this.kind].size;
  }

  setPoses(poses: Pose[]) {
    this.poses = poses;
    this.matrices = poses.map(({ at, yaw, pitch, roll, turned }) => poseOf(at, turned ? yaw + Math.PI : yaw, turned ? -pitch : pitch, turned ? -roll : roll, this.size));
  }

  private drawAll(pass: Pass, look: Mat4) {
    const { gl, model } = this;
    if (!model) return;
    gl.bindVertexArray(model.vao);
    this.poses.forEach(({ part, turned }, i) => {
      const [from, count] = (model.parts[part] ?? model.parts.body).fine;
      pass.set({ u_model: this.matrices[i], u_look: look, u_back: turned ? 1 : 0 });
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, from * 2);
    });
    gl.bindVertexArray(null);
  }

  drawShadow(look: Mat4) {
    if (!this.model) return;
    this.dark.use({ u_reach: this.model.reach });
    this.drawAll(this.dark, look);
  }

  /** `mirrored` : vu dans l'eau ou la route mouillée, à la hauteur `level`. */
  draw(shot: Shot, extra: Values = {}, mirrored: { matrix: Mat4; level: number } | null = null, solid = false) {
    if (!this.model) return;
    const { mood, common, look, size } = shot;
    this.body.use(common, extra, {
      u_image: { texture: this.model.image, target: this.gl.TEXTURE_2D },
      u_detail: this.detail,
      u_plate: this.plate ?? this.detail,
      u_plateAt: this.plate ? PLATES[this.kind].at : [0, 0, 0, 0],
      u_reach: this.model.reach,
      // Les grandes vitres de la voiture feraient une lanterne : on n'y laisse qu'une petite lumière.
      // Dans la route mouillée, les phares s'étirent déjà : leur reflet net ferait deux pastilles.
      u_lit: [mood.lit[0], mood.lit[1] * GLOWS[this.kind]],
      u_headed: mirrored ? 0 : 1,
      u_fall: [mood.fall[0], mood.snowy],
      u_size: size,
      u_top: [BODIES[this.kind].top, BODIES[this.kind].lamps ? 1 : 0],
      u_fill: scale(lin(cinemaColors.moonlight), 0.085 * mood.dark),
      u_time: shot.time,
      u_clip: mirrored ? mirrored.level : -1e6,
      u_solid: solid ? 1 : 0,
    });
    this.drawAll(this.body, mirrored ? multiply(look, mirrored.matrix) : look);
  }

  /** Une place du modèle (avant, droite, haut ; longueur 1) dans la scène. */
  spot(at: Vec3, pose = 0): Vec3 {
    return place(this.matrices[pose], [at[0], at[2], at[1]]);
  }

  /** Les feux : une lueur chacun, plus forte la nuit et dans la brume. */
  shine(shot: Shot, puffs: Puffs) {
    if (!this.model) return;
    const { mood, eye, time, size } = shot;
    const force = mood.lit[0];
    this.poses.forEach(({ part, turned }, i) => {
      if (part !== 'body') return;
      for (const { at, color, size: wide, blink = false } of LAMPS[this.kind]) {
        const spot = this.spot(at, i);
        const tail = turned && color === 'front';
        const beat = blink ? Math.pow(Math.max(0, Math.sin(time * 2.6)), 12) : 1;
        const to: Vec3 = [eye.at[0] - spot[0], eye.at[1] - spot[1], eye.at[2] - spot[2]];
        const m = this.matrices[i];
        const way = (m[0] * to[0] + m[1] * to[1] + m[2] * to[2]) / (Math.hypot(...to) * size);
        // Un phare n'éblouit que si l'on est devant lui ; les feux de position se voient de partout.
        const facing = color === 'front' ? Math.max(0, way) ** 1.5 : color === 'back' ? Math.max(0, -way) ** 0.8 : 0.8;
        const alpha = (blink || color !== 'front' ? Math.max(0.12, force) : force) * beat * facing;
        const k = 0.42 * size * wide * (1 + 0.8 * mood.air[2]);
        const tint = lin(rideLights[tail ? 'back' : color]);
        puffs.add({ at: spot, size: k * (color === 'front' ? 2.1 : 1.3), color: [tint[0] * 3, tint[1] * 3, tint[2] * 3], alpha, glow: true });
      }
    });
  }

  destroy() {
    this.body.destroy();
    this.dark.destroy();
    if (this.plate) this.gl.deleteTexture(this.plate.texture);
    if (this.model) {
      this.gl.deleteTexture(this.model.image);
      this.gl.deleteVertexArray(this.model.vao);
    }
  }
}
