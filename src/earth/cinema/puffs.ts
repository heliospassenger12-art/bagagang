/** Une pile de petites images lumineuses ou vaporeuses, refaite à chaque image. */
import { Pass, Shape, type GL, type Picture } from './gfx';
import type { Vec3 } from './math';
import { PUFF_FRAGMENT, PUFF_VERTEX } from './shaders/puffs';
import type { Shot } from './shot';

const NUMBERS = 14;
const MOST = 600;

export interface Puff {
  at: Vec3;
  size: number;
  color: Vec3;
  alpha: number;
  /** Lueur (s'ajoute à ce qui est derrière) ou vapeur (le cache un peu). */
  glow?: boolean;
  seed?: number;
  /** Étirée le long d'une direction. */
  along?: Vec3;
  stretch?: number;
}

export class Puffs {
  private readonly pass: Pass;
  private readonly shape: Shape;
  private readonly buffer: WebGLBuffer;
  private readonly data = new Float32Array(MOST * NUMBERS);
  private count = 0;

  constructor(private readonly gl: GL, private readonly detail: Picture) {
    this.pass = new Pass(gl, PUFF_VERTEX, PUFF_FRAGMENT);
    this.shape = new Shape(gl);
    const F = gl.FLOAT;
    this.buffer = this.shape.points(
      MOST * NUMBERS * 4,
      NUMBERS * 4,
      [
        { at: 0, count: 4, type: F, offset: 0, each: true },
        { at: 1, count: 4, type: F, offset: 16, each: true },
        { at: 2, count: 3, type: F, offset: 32, each: true },
        { at: 3, count: 3, type: F, offset: 44, each: true },
      ],
      gl.DYNAMIC_DRAW,
    );
  }

  add({ at, size, color, alpha, glow = false, seed = 0, along, stretch = 1 }: Puff) {
    if (this.count >= MOST || alpha <= 0.002) return;
    this.data.set([...at, size, ...color, alpha, glow ? 0 : 1, seed, along ? stretch : 0, ...(along ?? [0, 0, 0])], this.count++ * NUMBERS);
  }

  draw({ look, eye, height, common, time }: Shot) {
    const { gl } = this;
    if (this.count > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.count * NUMBERS);
      gl.enable(gl.BLEND);
      // Une lueur éclaire ce qui est derrière elle, une vapeur le voile : l'alpha choisit.
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      this.pass.use(common, { u_look: look, u_right: eye.right, u_up: eye.up, u_detail: this.detail, u_time: time, u_least: 2.2 / height });
      gl.bindVertexArray(this.shape.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
      gl.bindVertexArray(null);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    this.count = 0;
  }

  destroy() {
    this.pass.destroy();
    this.shape.destroy();
  }
}
