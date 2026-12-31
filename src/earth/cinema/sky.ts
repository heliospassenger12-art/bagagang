/** Le ciel, les nuages et leur image tout autour (reflets). */
import { Canvas, Pass, type Depths, type GL, type Picture, type Values } from './gfx';
import type { CinemaLevel } from './levels';
import { multiply, perspective, type Mat4, type Vec3 } from './math';
import { AROUND_FRAGMENT, aroundRay, LAY_FRAGMENT, SKY_FRAGMENT } from './shaders/air';
import { cloudsFragment, SETTLE_FRAGMENT } from './shaders/clouds';
import { FULL_VERTEX } from './shaders/common';
import type { Shot, Textures } from './shot';

const AROUND = { width: 256, height: 128, steps: 30, light: 3 };
/** Le ciel des reflets est refait de temps en temps, pas à chaque image. */
const AROUND_EVERY = 20;

export interface CloudShape {
  /** La mer de nuages sous l'avion, ou les nuages vus d'en bas. */
  sea: boolean;
  slab: [number, number, number, number];
  puff: [number, number, number];
  reach: number;
  /** Distance du véhicule à l'œil. */
  meet: number;
  /** Le véhicule projette son ombre sur les nuages. */
  shade: number;
  /** Trouée que l'avion garde autour de lui quand il est dans la couche (0 à 1). */
  open: number;
}

export class Sky {
  private readonly march: Pass;
  private readonly marchAround: Pass;
  private readonly settle: Pass;
  private readonly back: Pass;
  private readonly lay: Pass;
  private readonly aroundPass: Pass;
  private raw: Canvas | null = null;
  private kept: [Canvas, Canvas] | null = null;
  private readonly aroundRaw: Canvas;
  private readonly around: Canvas;
  private turn = 0;
  private old: Mat4 | null = null;
  private oldDrift: Vec3 = [0, 0, 0];
  private aroundAge = Infinity;

  constructor(private readonly gl: GL, private readonly depths: Depths, private readonly textures: Textures, level: CinemaLevel, readonly sea: boolean) {
    this.march = new Pass(gl, FULL_VERTEX, cloudsFragment(sea, level.steps, level.lightSteps));
    this.marchAround = new Pass(gl, FULL_VERTEX, aroundRay(cloudsFragment(sea, AROUND.steps, AROUND.light)));
    this.settle = new Pass(gl, FULL_VERTEX, SETTLE_FRAGMENT);
    this.back = new Pass(gl, FULL_VERTEX, SKY_FRAGMENT);
    this.lay = new Pass(gl, FULL_VERTEX, LAY_FRAGMENT);
    this.aroundPass = new Pass(gl, FULL_VERTEX, AROUND_FRAGMENT);
    this.aroundRaw = new Canvas(gl, depths, AROUND.width, AROUND.height, { count: 3, repeat: true });
    this.around = new Canvas(gl, depths, AROUND.width, AROUND.height, { mips: true, repeat: true });
  }

  resize(width: number, height: number) {
    this.raw?.destroy();
    this.kept?.forEach((canvas) => canvas.destroy());
    this.raw = new Canvas(this.gl, this.depths, width, height, { count: 3 });
    this.kept = [new Canvas(this.gl, this.depths, width, height, { count: 2 }), new Canvas(this.gl, this.depths, width, height, { count: 2 })];
    this.old = null;
  }

  get reflections(): Picture {
    return this.around.picture;
  }

  /** On a changé de ciel : rien de l'ancien ne doit traîner. */
  forget() {
    this.old = null;
    this.aroundAge = Infinity;
  }

  private values(shape: CloudShape, drift: Vec3): Values {
    return { u_noise: this.textures.noise, u_drift: drift, u_slab: shape.slab, u_puff: shape.puff, u_reach: shape.reach, u_plane: shape.shade, u_open: shape.open };
  }

  private draw() {
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  /** Dessine les nuages de cette image. `keep` : ce que l'on garde des précédentes. */
  prepare(shot: Shot, shape: CloudShape, drift: Vec3, keep: number) {
    const { gl, raw, kept } = this;
    if (!raw || !kept) return;
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    const values = this.values(shape, drift);
    if (this.aroundAge > AROUND_EVERY) {
      this.aroundAge = 0;
      const eye: Vec3 = [shot.at[0], shape.sea ? shot.at[1] : 2, shot.at[2]];
      this.marchAround.use(shot.common, values, { u_eye: eye, u_meet: 0, u_frame: 0, u_plane: 0 });
      this.aroundRaw.open();
      this.draw();
      this.aroundRaw.close();
      this.aroundPass.use(shot.common, { u_clouds: this.aroundRaw.pictures[0], u_detail: this.textures.detail });
      this.around.open();
      this.draw();
      this.around.close();
    }
    this.aroundAge++;

    this.march.use(shot.common, values, { u_frame: shot.frame % 64, u_meet: shape.meet });
    raw.open();
    this.draw();
    const next = kept[this.turn];
    const before = kept[1 - this.turn];
    this.turn = 1 - this.turn;
    const moved: Vec3 = [drift[0] - this.oldDrift[0], drift[1] - this.oldDrift[1], drift[2] - this.oldDrift[2]];
    this.settle.use(shot.common, {
      u_far: raw.pictures[0],
      u_near: raw.pictures[1],
      u_away: raw.pictures[2],
      u_oldFar: before.pictures[0],
      u_oldNear: before.pictures[1],
      u_old: this.old ?? shot.look,
      u_moved: moved,
      u_dot: [1 / raw.width, 1 / raw.height],
      u_keep: this.old ? keep : 0,
    });
    next.open();
    this.draw();
    next.close();
    this.old = shot.look;
    this.oldDrift = [...drift];
  }

  /** Le ciel et ses nuages, au plus loin : APRÈS le paysage et le véhicule, pour ne peindre que ce qu'ils laissent voir. */
  drawBack(shot: Shot) {
    const { gl } = this;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.disable(gl.BLEND);
    this.back.use(shot.common, { u_detail: this.textures.detail, u_deep: 1 });
    this.draw();
    this.layClouds(shot, 0);
    gl.depthMask(true);
  }

  /** Les nuages entre l'œil et le véhicule : seulement là où il est dessiné. */
  drawFront(shot: Shot) {
    const { gl } = this;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.GREATER);
    gl.depthMask(false);
    this.layClouds(shot, 1);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
  }

  private layClouds(shot: Shot, which: 0 | 1) {
    const { gl, kept } = this;
    if (!kept) return;
    const canvas = kept[1 - this.turn];
    gl.enable(gl.BLEND);
    // L'image des nuages porte leur lumière, et dans l'alpha ce qu'on voit encore à travers eux.
    gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.SRC_ALPHA);
    this.lay.use(shot.common, { u_clouds: canvas.pictures[which], u_dot: [1 / canvas.width, 1 / canvas.height], u_deep: 1, u_misty: this.sea ? 0 : 1 });
    this.draw();
    gl.disable(gl.BLEND);
  }

  destroy() {
    for (const pass of [this.march, this.marchAround, this.settle, this.back, this.lay, this.aroundPass]) pass.destroy();
    this.raw?.destroy();
    this.kept?.forEach((canvas) => canvas.destroy());
    this.aroundRaw.destroy();
    this.around.destroy();
  }
}

export const eyeMatrix = (view: Mat4, fov: number, aspect: number, near: number, far: number, lift: number): Mat4 => {
  const lens = perspective(fov, aspect, near, far);
  // Le milieu de l'image monte : la fiche en bas ne cache pas le véhicule.
  lens[9] = -lift;
  return multiply(lens, view);
};
