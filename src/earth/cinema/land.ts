/** Le paysage du train, du car et de la voiture : la voie, les prés et les forêts, le lac, les montagnes. */
import { cinemaColors } from '@/ui/cinemaColors';

import { boxInFrame } from '../frame';
import { smooth } from '../gl';
import type { VehicleKind } from '../travellers/models';
import { Canvas, Pass, Shape, type Depths, type GL, type Layout, type Values } from './gfx';
import { bendAt, bendSlope, CHUNK, CHUNKS, FAR_ROUND, groundAt, peakAt, ROUND, scatter, THINGS, wayHeight, waySlope, woodAt, type ThingKind } from './ground';
import { lin, type Look } from './look';
import { add, mirror, mix, scale, unit, type Mat4, type Vec3 } from './math';
import { buildProps, PROP_NUMBERS } from './props';
import type { Puffs } from './puffs';
import { trainParts, type Pose, type Ride } from './ride';
import { DARK_FRAGMENT } from './shaders/ride';
import { GROUND_FRAGMENT, GROUND_VERTEX, PEAK_FRAGMENT, PEAK_VERTEX, PROP_FRAGMENT, PROP_VERTEX, WAY_FRAGMENT, WAY_VERTEX } from './shaders/land';
import type { Shot, Textures } from './shot';

/** Distances à la voie où le sol est mesuré. */
const SIDES = [0, 3.4, 5.4, 6.4, 7.6, 9.5, 12.5, 17, 23, 31, 42, 57, 77, 104, 140, 188, 250, 330, 430, 560, 720, 920, 1250];
const ROWS = [...SIDES.slice(1).reverse().map((d) => -d), ...SIDES];
const STEP = 8;
const WAY_STEP = 4;
/** Morceaux dessinés devant et derrière l'œil, et ceux où les arbres sont dessinés en détail. */
const REACH = 15;
/** Où est la voiture sur la chaussée, et la demi-largeur de celle-ci. */
const LANES: Record<'coach' | 'car', number> = { coach: 5.3, car: 3.7 };
const RAIL = 1.08;
const PEAK = { step: 48, rows: 58, near: 900, far: 13500, parts: 16 };
const RING = { turns: 420, rows: 12, near: 15000, far: 23000 };

/** Jusqu'où l'on voit chaque sorte, en morceaux ; au-delà de `fine`, la forme légère. */
const SEEN: Record<ThingKind, { far: number; fine: number; sway: number }> = {
  fir: { far: 9, fine: 0.55, sway: 0.35 },
  round: { far: 9, fine: 0.55, sway: 0.5 },
  bush: { far: 3, fine: 9, sway: 0.6 },
  tuft: { far: 0.35, fine: 9, sway: 3 },
  house: { far: 9, fine: 9, sway: 0 },
  post: { far: 2.2, fine: 9, sway: 0 },
  sleeper: { far: 0.8, fine: 9, sway: 0 },
};

/** Place d'un groupe de triangles : le plus petit x, y, z, puis le plus grand. */
type Room = readonly [number, number, number, number, number, number];
/** Un groupe : début, nombre, et sa place. */
type Lot = { from: number; count: number; room: Room };

interface Crowd {
  shapes: { shape: Shape; count: number }[];
  buffer: WebGLBuffer;
  /** Les exemplaires de chaque morceau, par groupes voisins. */
  parts: Lot[][];
}

/** Les plus nombreux sont rangés en quatre par morceau (devant, derrière, à gauche, à droite) : on ne dessine que ceux que l'on voit. */
const SPLIT: ReadonlySet<ThingKind> = new Set(['fir', 'round', 'bush']);
/** Une forme peut pencher sous le vent : un peu de marge autour, en mètres. */
const SWAY = 2;

const EACH = 24;

const inFrame = (look: Mat4, [x0, y0, z0, x1, y1, z1]: Room, x: number, y = 0, z = 0) => boxInFrame(look, x0 + x, y0 + y, z0 + z, x1 + x, y1 + y, z1 + z);

export class Land {
  /** Où regarder : un peu derrière la tête du train, au milieu des autres. */
  readonly back: number;
  private readonly ground: Pass;
  private readonly peaks: Pass;
  private readonly props: Pass;
  private readonly darkProps: Pass;
  private readonly way: Pass;
  private readonly rails: boolean;
  private readonly lane: number;
  private readonly soil: { shape: Shape; lots: Lot[] };
  private readonly road: { shape: Shape; lots: Lot[] };
  private readonly range: { shape: Shape; lots: Lot[] };
  private readonly ring: { shape: Shape; lots: Lot[] };
  private readonly crowds = new Map<ThingKind, Crowd>();
  private glass: Canvas | null = null;
  private reflected = false;
  private readonly paints: Values;

  constructor(private readonly gl: GL, private readonly textures: Textures, private readonly vehicle: VehicleKind) {
    this.rails = vehicle === 'train';
    this.back = this.rails ? 0.12 : 0;
    this.lane = this.rails ? 2.6 : LANES[vehicle === 'coach' ? 'coach' : 'car'];
    this.ground = new Pass(gl, GROUND_VERTEX, GROUND_FRAGMENT);
    this.peaks = new Pass(gl, PEAK_VERTEX, PEAK_FRAGMENT);
    this.props = new Pass(gl, PROP_VERTEX, PROP_FRAGMENT);
    this.darkProps = new Pass(gl, PROP_VERTEX, DARK_FRAGMENT);
    this.way = new Pass(gl, WAY_VERTEX, WAY_FRAGMENT);
    this.soil = this.buildGround();
    this.road = this.rails ? this.buildRails() : this.buildRoad();
    this.range = this.buildPeaks();
    this.ring = this.buildRing();
    this.buildCrowds();
    const { land, way, trees, flowers } = cinemaColors;
    const paint = (colors: Record<string, string>) => Object.fromEntries(Object.entries(colors).map(([name, hex]) => [`u_${name}`, lin(hex)]));
    this.paints = {
      ...paint({ meadow: land.meadow, dry: land.meadowDry, field: land.field, soil: land.earth, forest: land.forest, rock: land.rock, rockLight: land.rockLight }),
      ...paint({ verge: way.verge, asphalt: way.asphalt, mark: way.mark, ballast: way.ballast, railColor: way.rail, wood: way.sleeper }),
      ...paint({ autumn: trees.autumn, trunk: trees.trunk, wall: land.wall, roof: land.roof }),
      ...paint({ flower0: flowers[0], flower1: flowers[1], flower2: flowers[2] }),
      u_detail: textures.detail,
      u_clear: this.lane,
      u_lane: this.lane,
      u_track: this.rails ? [0, RAIL] : [this.lane / 2, vehicle === 'coach' ? 1.7 : 0.85],
    };
  }

  // --- Les formes -----------------------------------------------------------------

  /** `block` : longueur d'un groupe de triangles ; `halves` : ce qui est à gauche et à droite de la voie est rangé à part. */
  private strip(points: Float32Array, stride: number, layout: readonly Layout[], along: number, across: number, block: number, halves = false, faces: (j: number) => boolean = () => true) {
    const order: number[] = [];
    const starts: number[] = [];
    const cuts = halves ? [0, across / 2, across] : [0, across];
    for (let first = 0; first < along; first += block) {
      for (let half = 1; half < cuts.length; half++) {
        starts.push(order.length);
        for (let i = first; i < Math.min(along, first + block); i++) {
          for (let j = cuts[half - 1]; j < cuts[half]; j++) {
            if (!faces(j)) continue;
            const a = i * (across + 1) + j;
            const b = a + across + 1;
            order.push(a, a + 1, b, b, a + 1, b + 1);
          }
        }
      }
    }
    return this.shaped(points, stride, layout, order, starts);
  }

  private shaped(points: Float32Array, stride: number, layout: readonly Layout[], order: number[], starts: number[]) {
    const shape = new Shape(this.gl);
    shape.points(points, stride, layout);
    shape.order(Uint32Array.from(order));
    const lots = starts.map((from, n): Lot => {
      const room: [number, number, number, number, number, number] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      const end = starts[n + 1] ?? order.length;
      for (let i = from; i < end; i++) {
        for (let axis = 0; axis < 3; axis++) {
          const value = points[(order[i] * stride) / 4 + axis];
          room[axis] = Math.min(room[axis], value);
          room[axis + 3] = Math.max(room[axis + 3], value);
        }
      }
      return { from, count: end - from, room };
    });
    return { shape, lots };
  }

  private buildGround() {
    const { gl } = this;
    const along = ROUND / STEP;
    const across = ROWS.length;
    const heights = new Float32Array((along + 1) * across);
    const waters = new Float32Array(heights.length);
    for (let i = 0; i <= along; i++) {
      ROWS.forEach((d, j) => {
        const { y, water } = groundAt((i % along) * STEP, d);
        heights[i * across + j] = y;
        waters[i * across + j] = water;
      });
    }
    const points = new Float32Array(heights.length * 8);
    const at = (i: number, j: number) => heights[(((i % along) + along) % along) * across + j];
    for (let i = 0; i <= along; i++) {
      const x = i * STEP;
      ROWS.forEach((d, j) => {
        const [a, b] = [Math.max(0, j - 1), Math.min(across - 1, j + 1)];
        const dz = (at(i, b) - at(i, a)) / (ROWS[b] - ROWS[a]);
        const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * STEP) - dz * bendSlope(x);
        points.set([x, at(i, j), bendAt(x) + d, dx, dz, waters[i * across + j], woodAt(x % ROUND, d), d], (i * across + j) * 8);
      });
    }
    const F = gl.FLOAT;
    return this.strip(points, 32, [{ at: 0, count: 3, type: F, offset: 0 }, { at: 1, count: 4, type: F, offset: 12 }, { at: 2, count: 1, type: F, offset: 28 }], along, across - 1, CHUNK / STEP, true);
  }

  /** Des bandes le long de la voie. Chaque trait : distance au milieu, hauteur, matière, penchant ; `null` les sépare. */
  private buildBands(profile: readonly (readonly [number, number, number, number] | null)[]) {
    const { gl } = this;
    const along = ROUND / WAY_STEP;
    const across = profile.length;
    const points = new Float32Array((along + 1) * across * 6);
    for (let i = 0; i <= along; i++) {
      const x = i * WAY_STEP;
      profile.forEach((line, j) => {
        const [d, up, matter, lean] = line ?? [0, -3, 0, 0];
        points.set([x, wayHeight(x) + up, bendAt(x) + d, d, matter, lean], (i * across + j) * 6);
      });
    }
    const F = gl.FLOAT;
    const solid = (j: number) => profile[j] !== null && profile[j + 1] !== null;
    return this.strip(points, 24, [{ at: 0, count: 3, type: F, offset: 0 }, { at: 1, count: 3, type: F, offset: 12 }], along, across - 1, CHUNK / WAY_STEP, false, solid);
  }

  private buildRoad() {
    const w = this.lane;
    return this.buildBands([-w - 0.9, -w - 0.1, -w * 0.5, 0, w * 0.5, w + 0.1, w + 0.9].map((d) => [d, Math.abs(d) > w + 0.5 ? -0.35 : 0.05 - 0.006 * Math.abs(d), 0, 0] as const));
  }

  private buildRails() {
    const rail = (side: number) => [null, [side - 0.055, 0.02, 2, -1], [side - 0.05, 0.19, 2, -0.8], [side + 0.05, 0.19, 2, 0.8], [side + 0.055, 0.02, 2, 1]] as const;
    return this.buildBands([[-3.7, -0.75, 1, -1], [-2.3, -0.03, 1, -0.5], [0, 0, 1, 0], [2.3, -0.03, 1, 0.5], [3.7, -0.75, 1, 1], ...rail(-RAIL), ...rail(RAIL)]);
  }

  private peakPoint(points: Float32Array, n: number, at: Vec3, heights: (i: number, j: number) => number, i: number, j: number, across: (j: number) => number, step: number) {
    // Normale et creux d'après les voisins.
    const here = heights(i, j);
    const [l, r, a, b] = [heights(i - 1, j), heights(i + 1, j), heights(i, j - 1), heights(i, j + 1)];
    const wide = across(j + 1) - across(j - 1);
    const normal = unit([-(r - l) / (2 * step), 1, -(b - a) / wide]);
    const hollow = Math.max(0, Math.min(1, 0.6 + (here - (l + r + a + b) / 4) / 55));
    points.set([...at, ...normal, hollow], n * 7);
  }

  /** Les deux chaînes de part et d'autre de la vallée, découpées en morceaux : les moitiés gauche et droite se suivent. */
  private buildPeaks() {
    const { gl } = this;
    const along = Math.ceil(FAR_ROUND / PEAK.step);
    const step = FAR_ROUND / along;
    const row = (j: number) => PEAK.near * Math.pow(PEAK.far / PEAK.near, j / (PEAK.rows - 1));
    const points = new Float32Array(2 * (along + 1) * PEAK.rows * 7);
    const order: number[] = [];
    const starts: number[] = [];
    const parts = Math.floor(along / PEAK.parts);
    [-1, 1].forEach((side, s) => {
      const grid = new Float32Array(along * (PEAK.rows + 2));
      for (let i = 0; i < along; i++) for (let j = 0; j < PEAK.rows + 2; j++) grid[i * (PEAK.rows + 2) + j] = peakAt(i * step, row(j - 1), side);
      const heights = (i: number, j: number) => grid[(((i % along) + along) % along) * (PEAK.rows + 2) + j + 1];
      const base = s * (along + 1) * PEAK.rows;
      for (let i = 0; i <= along; i++) {
        for (let j = 0; j < PEAK.rows; j++) this.peakPoint(points, base + i * PEAK.rows + j, [i * step, heights(i, j), side * row(j)], heights, i, j, (k) => side * row(k), step);
      }
      for (let part = 0; part < PEAK.parts; part++) {
        starts.push(order.length);
        for (let i = part * parts; i < (part + 1) * parts; i++) {
          // Le dernier morceau reprend le reste : chacun garde ainsi le même nombre de faces.
          const [p, q] = [Math.round((i * along) / (parts * PEAK.parts)), Math.round(((i + 1) * along) / (parts * PEAK.parts))];
          for (let j = 0; j < PEAK.rows - 1; j++) {
            const [a, b] = [base + p * PEAK.rows + j, base + q * PEAK.rows + j];
            order.push(a, a + 1, b, b, a + 1, b + 1);
          }
        }
      }
    });
    return this.shaped(points, 28, [{ at: 0, count: 3, type: gl.FLOAT, offset: 0 }, { at: 1, count: 4, type: gl.FLOAT, offset: 12 }], order, starts);
  }

  /** Tout au fond, une couronne de sommets si lointains qu'ils ne bougent pas : la vallée se referme sur eux. */
  private buildRing() {
    const { gl } = this;
    const { turns, rows, near, far } = RING;
    const points = new Float32Array((turns + 1) * rows * 7);
    const radius = (j: number) => near + ((far - near) * j) / (rows - 1);
    const grid = new Float32Array(turns * (rows + 2));
    const step = FAR_ROUND / turns;
    for (let i = 0; i < turns; i++) for (let j = 0; j < rows + 2; j++) grid[i * (rows + 2) + j] = peakAt(i * step, 4200 + j * 420, 1) * 1.05 * smooth(-1, 3, j);
    const heights = (i: number, j: number) => grid[(((i % turns) + turns) % turns) * (rows + 2) + j + 1];
    for (let i = 0; i <= turns; i++) {
      const a = (i / turns) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      for (let j = 0; j < rows; j++) {
        const n = i * rows + j;
        this.peakPoint(points, n, [c * radius(j), heights(i, j), s * radius(j)], heights, i, j, radius, (Math.PI * 2 * radius(j)) / turns);
        // La pente est mesurée le long du cercle : on la remet dans le sens du paysage.
        const [tangent, up, out] = points.subarray(n * 7 + 3, n * 7 + 6);
        points.set([-s * tangent + c * out, up, c * tangent + s * out], n * 7 + 3);
      }
    }
    return this.strip(points, 28, [{ at: 0, count: 3, type: gl.FLOAT, offset: 0 }, { at: 1, count: 4, type: gl.FLOAT, offset: 12 }], turns, rows - 1, turns / 14);
  }

  private buildCrowds() {
    const { gl } = this;
    const forms = buildProps();
    const things = scatter(this.rails ? 4.2 : this.lane + 0.9, this.rails);
    const F = gl.FLOAT;
    for (const kind of THINGS) {
      const list = things[kind];
      const total = list.reduce((all, part) => all + part.length, 0);
      if (total === 0) continue;
      const data = new Float32Array(total * 6);
      const { points: form } = forms[kind][0];
      let [wide, high] = [0, 0];
      for (let i = 0; i < form.length; i += PROP_NUMBERS) {
        wide = Math.max(wide, Math.hypot(form[i], form[i + 2]));
        high = Math.max(high, form[i + 1]);
      }
      let n = 0;
      const parts = list.map((part, chunk) => {
        const groups: (typeof part)[] = SPLIT.has(kind) ? [[], [], [], []] : [[]];
        for (const thing of part) groups[SPLIT.has(kind) ? (thing.x < (chunk + 0.5) * CHUNK ? 0 : 1) + (thing.z < bendAt(thing.x) ? 0 : 2) : 0].push(thing);
        return groups.filter((group) => group.length > 0).map((group): Lot => {
          const room: [number, number, number, number, number, number] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
          const from = n;
          for (const { x, y, z, size, turn, tint } of group) {
            data.set([x, y, z, size, turn, tint], n++ * 6);
            const away = wide * size + SWAY;
            [x - away, y - 3, z - away].forEach((value, axis) => (room[axis] = Math.min(room[axis], value)));
            [x + away, y + high * size + 1, z + away].forEach((value, axis) => (room[axis + 3] = Math.max(room[axis + 3], value)));
          }
          return { from, count: group.length, room };
        });
      });
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const shapes = forms[kind].map(({ points, order }) => {
        const shape = new Shape(gl);
        shape.points(points, PROP_NUMBERS * 4, [{ at: 0, count: 3, type: F, offset: 0 }, { at: 1, count: 3, type: F, offset: 12 }, { at: 2, count: 2, type: F, offset: 24 }]);
        shape.order(order);
        return { shape, count: order.length };
      });
      this.crowds.set(kind, { shapes, buffer, parts });
    }
  }

  // --- La place des choses --------------------------------------------------------------

  /** Le milieu de la voie n'est pas la place du véhicule : il roule à droite. */
  private get off() {
    return this.rails ? 0 : this.lane / 2;
  }

  private get lift() {
    return this.rails ? 0.19 : 0.05;
  }

  private pose(x: number): { at: Vec3; yaw: number; pitch: number } {
    const yaw = Math.atan(bendSlope(x));
    return { at: [x - Math.sin(yaw) * this.off, wayHeight(x) + this.lift, bendAt(x) + Math.cos(yaw) * this.off], yaw, pitch: Math.atan(waySlope(x)) };
  }

  /** `shift` : ce que le paysage a déjà bouclé, pour que les nuages continuent leur route. */
  spot(way: number): { at: Vec3; yaw: number; shift: number } {
    const x = ((way % ROUND) + ROUND) % ROUND;
    const { at, yaw } = this.pose(x);
    return { at, yaw, shift: way - x };
  }

  poses(way: number, time: number, speed: number): Pose[] {
    const x = ((way % ROUND) + ROUND) % ROUND;
    const alive = Math.min(1, speed / 12);
    if (this.rails) {
      return trainParts.map(({ part, back, turned }, i) => {
        const { at, yaw, pitch } = this.pose(x - back * 24);
        return { part, turned, at, yaw, pitch, roll: Math.sin(time * 1.7 - i * 0.8) * 0.005 * alive };
      });
    }
    const { at, yaw, pitch } = this.pose(x);
    const rough = this.vehicle === 'coach' ? 0.7 : 1;
    // La caisse vit sur ses ressorts et penche un peu dans les virages.
    const lean = (Math.atan(bendSlope(x + 8)) - yaw) * 0.6;
    const drift = Math.sin(time * 0.43) * 0.14 * alive;
    return [{
      part: 'body', turned: false,
      at: [at[0], at[1] + (Math.sin(time * 9.1) * 0.006 + Math.sin(time * 5.3) * 0.008) * alive * rough, at[2] + drift],
      yaw: yaw + Math.cos(time * 0.43) * 0.0035 * alive, pitch: pitch + Math.sin(time * 3.1) * 0.0022 * alive, roll: lean + Math.sin(time * 2.2) * 0.0035 * alive,
    }];
  }

  heightAt(x: number, z: number): number {
    const inside = ((x % ROUND) + ROUND) % ROUND;
    const d = z - bendAt(inside);
    const { y } = groundAt(inside, d);
    return Math.abs(d) < this.lane + 1 ? Math.max(y, wayHeight(inside) + 0.05) : y;
  }

  /** Ce que l'on voit dans les reflets, sous l'horizon. */
  floor(mood: Look): Vec3 {
    const base = this.rails ? cinemaColors.land.meadow : mood.snowy > 0.5 ? cinemaColors.land.snow : cinemaColors.land.meadow;
    const paint = lin(base);
    const white = lin(cinemaColors.land.snow);
    const light = add(mood.high, mood.lightColor, 0.35 * Math.max(0.15, mood.light[1]));
    return [0, 1, 2].map((i) => mix(paint[i], white[i], mood.snowy) * light[i] * 0.72) as Vec3;
  }

  // --- Le dessin -----------------------------------------------------------------------

  resize(depths: Depths, width: number, height: number) {
    this.glass?.destroy();
    this.glass = new Canvas(this.gl, depths, Math.ceil(width / 2), Math.ceil(height / 2), { depth: true });
  }

  /** Les morceaux proches de l'œil ; `inFrame` écarte ensuite ceux qui sont hors de l'image. */
  private *seen(eye: Shot['eye'], reach: number): Generator<{ part: number; move: number; far: number }> {
    const first = Math.floor(eye.at[0] / CHUNK);
    for (let k = -Math.ceil(reach); k <= Math.ceil(reach); k++) {
      const index = first + k;
      const middle = (index + 0.5) * CHUNK - eye.at[0];
      const far = Math.max(0, Math.abs(middle) / CHUNK - 0.5);
      if (far > reach) continue;
      const turn = Math.floor(index / CHUNKS);
      yield { part: index - turn * CHUNKS, move: turn * ROUND, far };
    }
  }

  /** La chaussée sous le véhicule, là où les gouttes éclatent. */
  wetPlace({ at, yaw, size }: Shot): { at: Vec3; along: number; across: number } | null {
    if (this.rails) return null;
    return { at: [at[0] + Math.sin(yaw) * this.off, at[1] + 0.01, at[2] - Math.cos(yaw) * this.off], along: size * 4.5, across: this.lane * 2 };
  }

  light(shot: Shot, ride: Ride): Values {
    const { mood, size, at, yaw } = shot;
    const force = mood.lit[0];
    const beam = scale(lin(cinemaColors.beam), 5.5 * force * (1 + mood.dark * 0.3));
    const nose = ride.spot([ride.kind === 'train' ? 0.44 : 0.48, 0, 0.17]);
    const cloudy = smooth(0.15, 0.5, mood.cover) * (1 - smooth(0.72, 0.95, mood.cover));
    return {
      ...this.paints,
      u_front: nose,
      u_frontWay: [Math.cos(yaw), -0.012, Math.sin(yaw)],
      u_beam: beam,
      u_middleAt: [at[0], at[1] + size * 0.2, at[2]],
      u_cabin: [size, mood.lit[1] * mood.dark * (ride.kind === 'car' ? 0.12 : 0.5)],
      u_passing: [shot.time * 11 % 1900, shot.time * 5 % 1900, 0.72 * cloudy],
      u_fall: [mood.fall[0], mood.snowy],
      u_snowColor: lin(cinemaColors.land.snow),
      u_snowLine: 520,
      u_time: shot.time,
      u_look: shot.look,
    };
  }

  reflect(shot: Shot, ride: Ride) {
    const { gl, glass } = this;
    if (!glass || this.rails || shot.mood.fall[0] < 0.04) return;
    glass.open();
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const level = shot.at[1] - 0.01;
    ride.draw(shot, {}, { matrix: mirror(level), level }, true);
    glass.close();
    this.reflected = true;
  }

  /** `look` : ce que l'on dessine, l'image ou la carte des ombres. Hors de là, rien n'est envoyé. */
  private things(pass: Pass, eye: Shot['eye'], look: Mat4, level: Shot['level'], dark: boolean) {
    const { gl } = this;
    for (const [kind, { shapes, buffer, parts }] of this.crowds) {
      const { far: reach, fine, sway } = SEEN[kind];
      if (dark && (kind === 'tuft' || kind === 'sleeper')) continue;
      pass.set({ u_sway: sway, u_grass: kind === 'tuft' ? 1 : 0 });
      const share = kind === 'sleeper' || kind === 'house' || kind === 'post' ? 1 : 0.35 + 0.65 * level.crowd;
      for (const { part, move, far } of this.seen(eye, dark ? 0.6 : reach * (0.4 + 0.6 * level.crowd))) {
        const { shape, count: faces } = shapes[far < fine && !dark ? 0 : 1];
        const lots = parts[part].filter(({ room }) => inFrame(look, room, move));
        if (!lots.length) continue;
        pass.set({ u_move: move });
        gl.bindVertexArray(shape.vao);
        for (const { from, count } of lots) {
          shape.link(buffer, EACH, [{ at: 3, count: 4, type: gl.FLOAT, offset: 0, each: true }, { at: 4, count: 2, type: gl.FLOAT, offset: 16, each: true }], from * EACH);
          gl.drawElementsInstanced(gl.TRIANGLES, faces, gl.UNSIGNED_SHORT, 0, Math.ceil(count * share));
        }
      }
    }
    gl.bindVertexArray(null);
  }

  private clearWay(eye: Vec3, at: Vec3, size: number): number[] {
    const [x, z] = [at[0] - eye[0], at[2] - eye[2]];
    const far = Math.hypot(x, z) || 1;
    return [x / far, z / far, far, size * (this.rails ? 0.62 : 0.95)];
  }

  drawShadow(look: Mat4, eye: Shot['eye'], at: Vec3, size: number, time: number, level: Shot['level']) {
    this.darkProps.use({ u_look: look, u_eye: eye.at, u_time: time, u_clearWay: this.clearWay(eye.at, at, size) });
    this.things(this.darkProps, { ...eye, at }, look, level, true);
  }

  draw(shot: Shot, ride: Ride) {
    const { gl } = this;
    const { eye, common, mood } = shot;
    const values = this.light(shot, ride);
    const pieces = (lots: readonly Lot[], from: number, to: number, x: number, y = 0, z = 0) => {
      for (let i = from; i < to; i++) if (inFrame(shot.look, lots[i].room, x, y, z)) gl.drawElements(gl.TRIANGLES, lots[i].count, gl.UNSIGNED_INT, lots[i].from * 4);
    };
    const strips = (pass: Pass, { shape, lots }: { shape: Shape; lots: Lot[] }, reach: number) => {
      const each = lots.length / CHUNKS;
      gl.bindVertexArray(shape.vao);
      for (const { part, move } of this.seen(eye, reach)) {
        pass.set({ u_move: move });
        pieces(lots, part * each, (part + 1) * each, move);
      }
      gl.bindVertexArray(null);
    };
    // Du plus près au plus loin : ce qui est caché n'est pas calculé.
    const { trees } = cinemaColors;
    this.props.use(common, values, { u_clearWay: this.clearWay(eye.at, shot.at, shot.size), u_home: mood.lit[0], u_leaf: lin(trees.leaf), u_leafLight: lin(trees.leafLight), u_mark: lin(cinemaColors.flowers[0]) });
    this.things(this.props, eye, shot.look, shot.level, false);
    const glass = this.glass!;
    this.way.use(common, values, { u_mirror: glass.picture, u_mirrored: this.reflected ? glass.width / shot.width : 0 });
    strips(this.way, this.road, 5);
    this.reflected = false;
    this.ground.use(common, values);
    strips(this.ground, this.soil, REACH);

    this.peaks.use(common, values);
    const far = shot.way - shot.at[0];
    const own = (((far + eye.at[0]) % FAR_ROUND) + FAR_ROUND) % FAR_ROUND;
    const part = FAR_ROUND / PEAK.parts;
    gl.bindVertexArray(this.range.shape.vao);
    for (let k = -8; k <= 8; k++) {
      const index = Math.floor(own / part) + k;
      const turn = Math.floor(index / PEAK.parts);
      const x = eye.at[0] - own + turn * FAR_ROUND;
      this.peaks.set({ u_slide: [x, 0, 0] });
      // Un côté de la vallée, puis l'autre.
      const here = index - turn * PEAK.parts;
      for (const lot of [here, PEAK.parts + here]) pieces(this.range.lots, lot, lot + 1, x);
    }
    this.peaks.set({ u_slide: [eye.at[0], 0, eye.at[2]] });
    gl.bindVertexArray(this.ring.shape.vao);
    pieces(this.ring.lots, 0, this.ring.lots.length, eye.at[0], 0, eye.at[2]);
    gl.bindVertexArray(null);
  }

  /** L'eau et la neige que les roues soulèvent, et la lumière des phares dans l'air. */
  breath(shot: Shot, ride: Ride, puffs: Puffs) {
    const { mood, size, time, speed, yaw } = shot;
    const way: Vec3 = [Math.cos(yaw), 0, Math.sin(yaw)];
    const right: Vec3 = [-way[2], 0, way[0]];
    const force = Math.min(1, speed / 14) * Math.max(mood.fall[0], mood.snowy * 0.9);
    if (force > 0.05) {
      const lit = scale(add(mood.high, mood.lightColor, 0.3), mood.snowy > 0.3 ? 1.05 : 0.8);
      const wheels = this.rails ? [[0.3, 0.09], [-0.3, 0.09], [-1.2, 0.09], [-1.9, 0.09]] : ride.kind === 'coach' ? [[0.27, 0.17], [-0.3, 0.17]] : [[0.27, 0.25], [-0.29, 0.25]];
      wheels.forEach(([along, side], w) => {
        for (const s of [-1, 1]) {
          for (let i = 0; i < 9; i++) {
            const beat = (time * 2.1 + i / 9 + w * 0.21 + (s > 0 ? 0.13 : 0)) % 1;
            const id = Math.floor(time * 2.1 + i / 9);
            const base = add(add(shot.at, way, along * size - beat * size * 0.42), right, s * (side * size + beat * size * 0.05));
            puffs.add({ at: [base[0], base[1] + 0.12 + beat * (1 - beat * 0.5) * size * 0.075, base[2]], size: size * (0.022 + 0.075 * beat), color: lit, alpha: 0.34 * force * Math.sin(Math.PI * Math.sqrt(beat)), seed: i * 0.37 + id * 0.11 + w });
          }
        }
      });
    }
    const thick = Math.max(mood.air[2] * 0.9, mood.fall[0] * 0.5, mood.fall[1] * 0.4, mood.dark * 0.16) * mood.lit[0];
    if (thick > 0.02) {
      const tint = lin(cinemaColors.beam);
      const lamps = ride.kind === 'train' ? [[0.44, 0.062, 0.125]] : ride.kind === 'coach' ? [[0.49, 0.15, 0.135]] : [[0.475, 0.17, 0.26]];
      for (const [f, r, u] of lamps) {
        for (const s of [-1, 1]) {
          const from = ride.spot([f, s * r, u]);
          for (let i = 0; i < 9; i++) {
            const k = (i + 0.6) / 9;
            const go = k * k * 26;
            puffs.add({ at: [from[0] + way[0] * go, from[1] - go * 0.02, from[2] + way[2] * go], size: 0.35 + go * 0.16, color: scale(tint, 1.5), alpha: thick * 0.24 * (1 - k) ** 1.6, glow: true, along: way, stretch: 1.9 });
          }
        }
      }
    }
  }

  destroy() {
    for (const pass of [this.ground, this.peaks, this.props, this.darkProps, this.way]) pass.destroy();
    for (const { shape } of [this.soil, this.road, this.range, this.ring]) shape.destroy();
    for (const { shapes, buffer } of this.crowds.values()) {
      this.gl.deleteBuffer(buffer);
      for (const { shape } of shapes) shape.destroy();
    }
    this.glass?.destroy();
  }
}
