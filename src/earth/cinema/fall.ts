/** Ce qui tombe du ciel autour du véhicule : pluie en traits, flocons qui dansent, éclaboussures au sol. */
import { Pass, type GL, type Values } from './gfx';
import { add, mix, scale, type Vec3 } from './math';
import { FALL_FRAGMENT, FALL_VERTEX } from './shaders/fall';
import type { Shot } from './shot';

const DROPS = 3200;
const FLAKES = 3600;
const LENS = 46;
const SPLASHES = 420;
/** Mètres par seconde, pour un monde à l'échelle de la voiture. */
const FAST = { rain: 11, snow: 1.35 };

export class Fall {
  private readonly pass: Pass;
  private readonly empty: WebGLVertexArrayObject;

  constructor(private readonly gl: GL) {
    this.pass = new Pass(gl, FALL_VERTEX, FALL_FRAGMENT);
    this.empty = gl.createVertexArray();
  }

  /** `flow` : vitesse du décor quand c'est lui qui avance, et non l'œil. `ground` : la chaussée ou l'eau sous le véhicule. */
  draw(shot: Shot, flow: { fast: number; way: number }, ground: { at: Vec3; along: number; across: number } | null, lamps: Values | null) {
    const { gl, pass } = this;
    const { mood, eye, time, size, level, common, look, yaw } = shot;
    const [rain, snow] = mood.fall;
    if (rain < 0.02 && snow < 0.02) return;
    // La boîte suit la taille du véhicule ; elle tombe juste dans la boucle du paysage.
    const big = Math.pow(2, Math.round(Math.log2(size / 8)));
    const side = 32 * big;
    const wind: Vec3 = [mood.storm * 3 * big, 0, 1.6 * big];
    const ride: Vec3 = [Math.cos(yaw) * shot.speed, 0, Math.sin(yaw) * shot.speed];
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(this.empty);
    pass.use({ u_front: [0, -1e4, 0], u_frontWay: [1, 0, 0], u_beam: [0, 0, 0] }, common, lamps ?? {}, { u_look: look, u_right: eye.right, u_up: eye.up, u_time: time });
    const light = add(scale(mood.high, 0.72), mood.middle, 0.16);
    const run = (kind: number, count: number, down: number, box: number, wide: number, long: number, force: number) => {
      const fallen: Vec3 = [wind[0] * time * 0.3 - flow.way, -down * time, wind[2] * time * 0.3];
      pass.set({
        u_kind: kind,
        u_fallen: fallen.map((v) => v % (box * 20)),
        u_fast: [wind[0] * 0.3 - ride[0], -down, wind[2] * 0.3 - ride[2]],
        u_box: [box, wide, long, 0.9 / shot.height],
        u_color: scale(light, force),
      });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(count * mix(0.35, 1, level.crowd)));
    };
    if (rain >= 0.02) {
      const many = mix(0.35, 1, Math.min(1, rain));
      run(0, DROPS * many, FAST.rain * big, side, 0.0055 * big, 0.042, 1.0);
      run(0, 260 * many, FAST.rain * big, side / 4, 0.004 * big, 0.03, 1.1);
      if (ground) {
        pass.set({ u_kind: 3, u_box: [side, 0.05 * big, 0, 0], u_color: scale(light, 1.1), u_spot: [...ground.at, 0], u_path: [ground.along, ground.across, Math.cos(yaw), Math.sin(yaw)] });
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(SPLASHES * many * level.crowd));
      }
    }
    if (snow >= 0.02) {
      const many = mix(0.3, 1, Math.min(1, snow));
      run(1, FLAKES * many, FAST.snow * big, side, 0.042 * big, 0, 1.75);
      run(1, (FLAKES / 3) * many, FAST.snow * big * 0.9, side / 2, 0.022 * big, 0, 1.75);
      run(2, LENS * many, FAST.snow * big * 0.6, side / 4, 0.024 * big, 0, 1.5);
    }
    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  destroy() {
    this.pass.destroy();
    this.gl.deleteVertexArray(this.empty);
  }
}
