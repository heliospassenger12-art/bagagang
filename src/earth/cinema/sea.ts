/** L'océan autour du bateau, et le bateau qui flotte dessus. */
import { cinemaColors } from '@/ui/cinemaColors';

import { Canvas, Pass, Shape, type Depths, type GL } from './gfx';
import { lin } from './look';
import { mirror, mix, scale, add, type Vec3 } from './math';
import type { Puffs } from './puffs';
import type { Pose, Ride } from './ride';
import { SEA_FRAGMENT, SEA_VERTEX, WAVES } from './shaders/sea';
import type { Shot, Textures } from './shot';

/** Direction (degrés depuis l'avant du bateau), hauteur et longueur de chaque vague, en mètres. */
const SWELL: readonly (readonly [number, number, number])[] = [
  [158, 0.62, 74], [186, 0.42, 47], [131, 0.30, 31], [204, 0.20, 21], [166, 0.135, 13.7], [112, 0.10, 9.6], [221, 0.066, 6.4], [147, 0.045, 4.3], [193, 0.03, 2.9],
];
const RINGS = 190;
const TURNS = 220;
const FARTHEST = 42_000;
/** La ligne d'eau, plus haute que la quille (part de la longueur). */
const DRAFT = 0.045;

export function wavesFor(rough: number): Float32Array {
  const out = new Float32Array(WAVES * 4);
  SWELL.forEach(([side, high, long], i) => {
    const a = (side * Math.PI) / 180;
    out.set([Math.cos(a), Math.sin(a), high * (1 + rough * (i < 3 ? 1.1 : 0.7)), long], i * 4);
  });
  return out;
}

/** Hauteur de l'eau et ses pentes, à un endroit et à un instant : même calcul que le dessin. */
export function waterAt(waves: Float32Array, x: number, z: number, time: number, coarsest = 4): { y: number; dx: number; dz: number } {
  let [y, dx, dz] = [0, 0, 0];
  for (let i = 0; i < coarsest; i++) {
    const [wx, wz, a, long] = waves.subarray(i * 4, i * 4 + 4);
    const k = (Math.PI * 2) / long;
    const f = k * (wx * x + wz * z) - Math.sqrt(9.81 * k) * time;
    y += a * Math.sin(f);
    dx += wx * k * a * Math.cos(f);
    dz += wz * k * a * Math.cos(f);
  }
  return { y, dx, dz };
}

export class Sea {
  private readonly pass: Pass;
  private readonly shape: Shape;
  private readonly count: number;
  private glass: Canvas | null = null;
  private waves = wavesFor(0);
  private rough = 0;
  private flow = 0;
  private clock = 0;
  private reflected = false;

  constructor(private readonly gl: GL, private readonly textures: Textures) {
    this.pass = new Pass(gl, SEA_VERTEX, SEA_FRAGMENT);
    const points = new Float32Array((RINGS + 1) * (TURNS + 1) * 2);
    let n = 0;
    for (let r = 0; r <= RINGS; r++) {
      const t = r / RINGS;
      // Serré près du bateau, puis chaque anneau est plus large que le précédent.
      const far = 0.4 + 60 * t + (FARTHEST - 60) * Math.pow(t, 9);
      for (let a = 0; a <= TURNS; a++) {
        const turn = (a / TURNS) * Math.PI * 2;
        points[n++] = Math.cos(turn) * far;
        points[n++] = Math.sin(turn) * far;
      }
    }
    const order = new Uint32Array(RINGS * TURNS * 6);
    n = 0;
    for (let r = 0; r < RINGS; r++) {
      for (let a = 0; a < TURNS; a++) {
        const i = r * (TURNS + 1) + a;
        order.set([i, i + TURNS + 1, i + 1, i + 1, i + TURNS + 1, i + TURNS + 2], n);
        n += 6;
      }
    }
    this.count = n;
    this.shape = new Shape(gl);
    this.shape.points(points, 8, [{ at: 0, count: 2, type: gl.FLOAT, offset: 0 }]);
    this.shape.order(order);
  }

  resize(depths: Depths, width: number, height: number) {
    this.glass?.destroy();
    this.glass = new Canvas(this.gl, depths, Math.ceil(width / 2), Math.ceil(height / 2), { depth: true });
  }

  /** Le bateau suit la houle : il monte, pique du nez et roule, sans la brusquerie des petites vagues. */
  afloat(at: Vec3, yaw: number, time: number): { at: Vec3; yaw: number; pitch: number; roll: number } {
    const l = 44;
    const spots = ([[0.3, 0], [-0.3, 0], [0, 0.16], [0, -0.16]] as const).map(([x, z]) => waterAt(this.waves, at[0] + x * l + this.flow, at[2] + z * l, time, 4).y);
    const y = (spots[0] + spots[1] + spots[2] + spots[3]) / 4;
    return {
      at: [at[0], y * 0.85 - DRAFT * l, at[2]],
      yaw: yaw + Math.sin(time * 0.23) * 0.012,
      pitch: (spots[0] - spots[1]) / (0.6 * l) * 0.9 + 0.012,
      roll: ((spots[3] - spots[2]) / (0.32 * l)) * 0.75 + Math.sin(time * 0.61) * 0.014,
    };
  }

  reflect(shot: Shot, ride: Ride) {
    const { gl, glass } = this;
    if (!glass) return;
    glass.open();
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    ride.draw(shot, {}, { matrix: mirror(0), level: 0 }, true);
    glass.close();
    this.reflected = true;
  }

  draw(shot: Shot) {
    const { gl, glass } = this;
    const { mood, common, look } = shot;
    const rough = Math.max(mood.fall[0] * 0.7, mood.storm);
    if (Math.abs(rough - this.rough) > 0.002) {
      this.rough = mix(this.rough, rough, shot.dt > 0 ? Math.min(1, shot.dt) : 1);
      this.waves = wavesFor(this.rough);
    }
    this.flow = shot.way;
    this.clock = shot.time;
    const { sea } = cinemaColors;
    const dark = 1 - mood.dark * 0.35;
    this.pass.use(common, {
      u_look: look,
      u_flow: [shot.way, 0],
      u_waves: this.waves,
      u_time: shot.time,
      u_detail: this.textures.detail,
      u_deepSea: scale(lin(sea.deep), dark),
      u_shallow: scale(lin(sea.shallow), dark),
      u_foam: lin(sea.foam),
      u_fall: mood.fall,
      u_boat: [shot.size, Math.min(1, shot.speed / 8)],
      u_lamps: [1, 0.62, 0.26, mood.lit[1] * 0.5],
      u_mirrored: glass && this.reflected ? 0.5 * (glass.width / (shot.width / 2)) : 0,
      ...(glass ? { u_mirror: glass.picture } : {}),
    });
    gl.bindVertexArray(this.shape.vao);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
    this.reflected = false;
  }

  /** La fumée de la cheminée, et les embruns de l'étrave. */
  breath(shot: Shot, ride: Ride, puffs: Puffs) {
    const { mood, size, time, speed } = shot;
    const lit = add(mood.high, mood.lightColor, 0.30);
    const top = ride.spot([-0.062, 0, 0.60]);
    for (let i = 0; i < 16; i++) {
      const k = (i + ((time * 0.8) % 1)) / 16;
      const id = Math.floor(time * 0.8) - i;
      puffs.add({
        at: [top[0] - k * size * 0.95, top[1] + Math.pow(k, 0.7) * size * 0.24, top[2] + Math.sin(id * 1.7) * k * size * 0.05 + k * size * 0.10],
        size: size * (0.018 + 0.10 * k),
        color: lit,
        alpha: 0.34 * Math.min(1, k * 8) * (1 - k) ** 1.5,
        seed: id * 0.173,
      });
    }
    const force = Math.min(1, speed / 8);
    if (force < 0.05) return;
    const spray = scale(add(mood.high, mood.lightColor, 0.75), 1.1);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const beat = (time * 1.5 + i * 0.618) % 1;
        const from = ride.spot([0.44 - 0.03 * (i % 4), side * (0.04 + 0.025 * (i % 4)), DRAFT]);
        puffs.add({
          at: [from[0] - beat * size * 0.16, Math.max(0.1, from[1] + (0.7 + 2.4 * Math.sin(beat * Math.PI)) * 0.6), from[2] + side * beat * size * 0.085],
          size: size * (0.012 + 0.030 * beat),
          color: spray,
          alpha: 0.42 * force * Math.sin(beat * Math.PI) * (0.5 + 0.5 * Math.sin(i * 4.1)),
          seed: i * 0.31 + Math.floor(time * 1.5 + i * 0.618) * 0.19,
        });
      }
    }
  }

  destroy() {
    this.pass.destroy();
    this.shape.destroy();
    this.glass?.destroy();
  }
}
