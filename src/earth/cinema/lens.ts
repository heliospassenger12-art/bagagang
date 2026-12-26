/** Après le dessin : lueurs, rayons, objectif, étalonnage. */
import { Canvas, Pass, type Depths, type GL, type Picture } from './gfx';
import { FULL_VERTEX } from './shaders/common';
import { FINAL_FRAGMENT, FINAL_VERTEX, HALVE_FRAGMENT, RAYS_FRAGMENT, SWELL_FRAGMENT } from './shaders/lens';
import type { Shot } from './shot';

const STEPS = 5;

export class Lens {
  private readonly halve: Pass;
  private readonly swell: Pass;
  private readonly rays: Pass;
  private readonly final: Pass;
  private chain: Canvas[] = [];
  private beams: [Canvas, Canvas] | null = null;

  constructor(private readonly gl: GL, private readonly depths: Depths) {
    this.halve = new Pass(gl, FULL_VERTEX, HALVE_FRAGMENT);
    this.swell = new Pass(gl, FULL_VERTEX, SWELL_FRAGMENT);
    this.rays = new Pass(gl, FULL_VERTEX, RAYS_FRAGMENT);
    this.final = new Pass(gl, FINAL_VERTEX, FINAL_FRAGMENT);
  }

  resize(width: number, height: number) {
    this.drop();
    let [w, h] = [width, height];
    for (let i = 0; i < STEPS; i++) {
      [w, h] = [Math.max(2, Math.ceil(w / 2)), Math.max(2, Math.ceil(h / 2))];
      this.chain.push(new Canvas(this.gl, this.depths, w, h));
    }
    const small = () => new Canvas(this.gl, this.depths, Math.max(2, Math.ceil(width / 4)), Math.max(2, Math.ceil(height / 4)));
    this.beams = [small(), small()];
  }

  /** `out` : la toile de l'écran. */
  finish(shot: Shot, image: Picture, out: { width: number; height: number }, shown: number) {
    const { gl, chain, beams } = this;
    if (!beams) return;
    const { mood, common, look, eye } = shot;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    let from = image;
    let [w, h] = [shot.width, shot.height];
    chain.forEach((canvas, i) => {
      this.halve.use(common, { u_image: from, u_dot: [1 / w, 1 / h], u_over1: i === 0 ? 1.25 / mood.exposure : 0 });
      canvas.open();
      draw();
      from = canvas.picture;
      [w, h] = [canvas.width, canvas.height];
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = STEPS - 1; i > 0; i--) {
      this.swell.use(common, { u_image: chain[i].picture, u_dot: [1 / chain[i].width, 1 / chain[i].height], u_force: 0.85 });
      chain[i - 1].open();
      draw();
    }
    gl.disable(gl.BLEND);

    // Où est le soleil sur l'image ; derrière nous, il n'y a ni rayon ni reflet.
    const [x, y, z] = mood.sunWay;
    const at = [0, 1, 3].map((r) => look[r] * x + look[4 + r] * y + look[8 + r] * z);
    const facing = eye.ahead[0] * x + eye.ahead[1] * y + eye.ahead[2] * z;
    const spot = facing > 0.02 ? [at[0] / at[2] * 0.5 + 0.5, at[1] / at[2] * 0.5 + 0.5] : [-9, -9];
    const near = Math.max(0, Math.min(1, (facing - 0.45) / 0.35));
    const wide = shot.width / shot.height;
    if (near > 0 && mood.rays[0] > 0.002) {
      const values = { u_sunSpot: spot, u_wide: wide, u_frame: shot.frame % 64 };
      this.rays.use(common, values, { u_image: image, u_first: 1, u_stride: 0.82 });
      beams[0].open();
      draw();
      this.rays.use(common, values, { u_image: beams[0].picture, u_first: 0, u_stride: 0.07 });
      beams[1].open();
      draw();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, out.width, out.height);
    this.final.use(common, {
      u_image: image,
      u_bloom: chain[0].picture,
      u_raysImage: beams[1].picture,
      u_sunSpot: spot,
      u_wide: wide,
      u_flareColor: near > 0 ? mood.flare : [0, 0, 0],
      u_raysColor: mood.rays.map((v) => v * near),
      u_exposure: mood.exposure,
      u_bloomForce: mood.bloom,
      u_shadowTint: mood.shadeTint,
      u_lightTint: mood.lightTint,
      u_drops: Math.min(1, mood.fall[0] * 1.1),
      u_time: shot.time,
      u_frame: shot.frame % 512,
      u_shown: shown,
      u_dot: [1 / shot.width, 1 / shot.height],
    });
    draw();
  }

  private drop() {
    for (const canvas of [...this.chain, ...(this.beams ?? [])]) canvas.destroy();
    this.chain = [];
    this.beams = null;
  }

  destroy() {
    this.drop();
    for (const pass of [this.halve, this.swell, this.rays, this.final]) pass.destroy();
  }
}
