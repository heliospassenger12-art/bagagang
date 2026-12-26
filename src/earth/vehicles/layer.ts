/** Les véhicules en 3D dans la ville : ombre, phares, caisses, et leur silhouette derrière les immeubles. */
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl';

import { earthColors } from '@/ui/earthColors';

import { SUN } from '../city/layer';
import { rgb } from '../city/palette';
import { locator, makeProgram, smooth } from '../gl';
import type { EarthTheme, EarthVehicle } from '../protocol';
import { poseOf, type Fleet, type Mover } from './fleet';
import { buildModels, COACHES, lengthOf, MODEL_STRIDE, PART, PARTS, WIDTH } from './models';
import { DECAL, DECAL_FRAGMENT, DECAL_VERTEX, VEHICLE_FRAGMENT, VEHICLE_VERTEX } from './shaders';

const EARTH = 40075016.686;
/** Zoom où les modèles 3D remplacent les points. */
export const MODEL_ZOOM = 14.5;
/** Nombres par caisse, puis par dessin au sol. */
const COACH = 12;
const GROUND = 16;
/** Au-delà de cette distance (1 = le centre de l'écran), un véhicule n'est plus qu'un point. */
const REACH = 3.4;

type Program = { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };

/**
 * Grossissement : à sa vraie taille, un bus ne ferait que quelques points sur l'écran. On le grossit de loin,
 * de moins en moins ; de tout près, il a sa vraie taille.
 */
export function scaleFor(kind: EarthVehicle['kind'], zoom: number, metresPerPixel: number): number {
  const wide = kind === 'bus' ? 1 : kind === 'boat' ? 0.8 : 0.86;
  return Math.max(1, ((29 + 13 * smooth(MODEL_ZOOM, 17, zoom)) * metresPerPixel * wide) / 12);
}

export class TrafficLayer implements CustomLayerInterface {
  readonly id = 'traffic';
  readonly type = 'custom' as const;
  readonly renderingMode = '3d' as const;
  calm = false;
  selectedId: string | null = null;
  private map: MapLibreMap | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private solid: Program | null = null;
  private decal: Program | null = null;
  private vaos: { solid: WebGLVertexArrayObject; decal: WebGLVertexArrayObject } | null = null;
  private buffers: { models: WebGLBuffer; corners: WebGLBuffer; coaches: WebGLBuffer; ground: WebGLBuffer } | null = null;
  /** Où commence chaque modèle dans la mémoire de la carte graphique, et son nombre de points. */
  private shapes = new Map<string, { first: number; count: number }>();
  private parts = new Float32Array(PARTS * 3);
  private light = { sun: rgb('#FFFFFF'), sky: rgb('#FFFFFF'), haze: rgb('#FFFFFF'), shadow: rgb('#000000'), beam: rgb('#FFFFFF') };
  private night = 0;

  constructor(private readonly fleet: Fleet) {}

  setTheme(theme: EarthTheme) {
    const { city, haze, vehicle } = earthColors[theme];
    this.light = { sun: rgb(city.sun), sky: rgb(city.ambient), haze: rgb(haze), shadow: rgb(city.shadow), beam: rgb(vehicle.front) };
    this.night = theme === 'night' ? 1 : 0;
    for (const name of ['glass', 'trim', 'dark', 'front', 'tail', 'sign'] as const) this.parts.set(rgb(vehicle[name]), PART[name] * 3);
  }

  onAdd(map: MapLibreMap, context: WebGLRenderingContext | WebGL2RenderingContext) {
    const gl = context as WebGL2RenderingContext;
    this.map = map;
    this.gl = gl;
    const program = (vertex: string, fragment: string): Program => {
      const made = makeProgram(gl, vertex, fragment);
      return { program: made, at: locator(gl, made) };
    };
    this.solid = program(VEHICLE_VERTEX, VEHICLE_FRAGMENT);
    this.decal = program(DECAL_VERTEX, DECAL_FRAGMENT);
    const models = buildModels();
    let points = 0;
    for (const [name, mesh] of models) {
      this.shapes.set(name, { first: points, count: mesh.length / 7 });
      points += mesh.length / 7;
    }
    const all = new Float32Array(points * 7);
    for (const [name, mesh] of models) all.set(mesh, this.shapes.get(name)!.first * 7);
    const filled = (data: Float32Array<ArrayBuffer>) => {
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return buffer;
    };
    const buffers = { models: filled(all), corners: filled(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), coaches: gl.createBuffer(), ground: gl.createBuffer() };
    const solid = gl.createVertexArray();
    gl.bindVertexArray(solid);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.models);
    for (const [at, size, offset] of [[0, 3, 0], [1, 3, 12], [2, 1, 24]]) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, MODEL_STRIDE, offset);
    }
    for (const at of [3, 4, 5]) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribDivisor(at, 1);
    }
    const decal = gl.createVertexArray();
    gl.bindVertexArray(decal);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.corners);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.ground);
    for (const at of [3, 4, 5, 6]) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, GROUND * 4, (at - 3) * 16);
      gl.vertexAttribDivisor(at, 1);
    }
    gl.bindVertexArray(null);
    this.vaos = { solid, decal };
    this.buffers = buffers;
  }

  onRemove() {
    const { gl, solid, decal, vaos, buffers } = this;
    if (gl) {
      for (const program of [solid, decal]) if (program) gl.deleteProgram(program.program);
      if (vaos) for (const vao of Object.values(vaos)) gl.deleteVertexArray(vao);
      if (buffers) for (const buffer of Object.values(buffers)) gl.deleteBuffer(buffer);
    }
    this.solid = this.decal = this.vaos = this.buffers = this.gl = this.map = null;
    this.shapes.clear();
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, args: CustomRenderMethodInput) {
    const { map, gl, solid, decal, vaos, buffers, fleet, light } = this;
    if (!map || !gl || !solid || !decal || !vaos || !buffers || !fleet.size) return;
    const now = performance.now();
    fleet.frame(now, this.calm);
    const zoom = map.getZoom();
    if (zoom < MODEL_ZOOM) return;
    const main = args.defaultProjectionData.mainMatrix as unknown as ArrayLike<number>;
    const canvas = map.getCanvas();
    const far = (0.5 / Math.tan(args.fov / 2)) * canvas.clientHeight;
    const center = map.getCenter();
    const cx = (center.lng + 180) / 360;
    const sin = Math.sin((center.lat * Math.PI) / 180);
    const cy = 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
    const around = EARTH * Math.cos((center.lat * Math.PI) / 180);
    const perPixel = around / (512 * 2 ** zoom);
    // Tout est compté en mètres depuis le centre de l'écran : de près, rien ne tremble.
    const matrix = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      matrix[i] = main[i] / around;
      matrix[4 + i] = main[4 + i] / around;
      matrix[8 + i] = main[8 + i] / around;
      matrix[12 + i] = main[i] * cx + main[4 + i] * cy + main[12 + i];
    }
    const seen = ({ x, y }: Mover): boolean => {
      const w = main[3] * x + main[7] * y + main[15];
      if (w <= 0 || w > far * REACH) return false;
      const px = (main[0] * x + main[4] * y + main[12]) / w;
      const py = (main[1] * x + main[5] * y + main[13]) / w;
      return Math.abs(px) < 1.5 && py > -1.7 && py < 1.3;
    };

    const coaches = new Map<string, number[]>();
    const ground: number[] = [];
    const grow = smooth(MODEL_ZOOM, MODEL_ZOOM + 0.35, zoom);
    for (const mover of fleet.list) {
      if (mover.alpha <= 0 || !seen(mover)) continue;
      const { vehicle } = mover;
      const { kind } = vehicle;
      const chosen = vehicle.id === this.selectedId;
      const size = scaleFor(kind, zoom, perPixel) * (0.3 + 0.7 * mover.alpha) * (0.35 + 0.65 * grow) * (chosen ? 1.12 : 1);
      const color = rgb(vehicle.color);
      const old = Math.max(0, Math.min(1, 1 - (vehicle.freshness ?? 1)));
      const paint = (place: number[], turn: number[], tint: readonly number[], alpha: number, long: number, wide: number, ahead: number, decalKind: number) =>
        ground.push(...place, ...turn, tint[0], tint[1], tint[2], alpha, long, wide, ahead, decalKind);
      for (const [i, coach] of COACHES[kind].entries()) {
        const pose = poseOf(mover, mover.here - coach.back * size, coach.length * size);
        const place = [(pose.x - cx) * around, (pose.y - cy) * around, pose.z, size];
        const turn = [pose.sin, pose.cos, pose.slope, old];
        let list = coaches.get(coach.model);
        if (!list) coaches.set(coach.model, (list = []));
        list.push(...place, ...turn, color[0], color[1], color[2], mover.alpha);
        const half = (coach.length / 2) * size;
        const wide = (WIDTH[kind] / 2) * size;
        if (chosen && !i) {
          const reach = Math.min(half + wide, 11 * size) * 1.9;
          const middle = poseOf(mover, mover.here, Math.min(lengthOf(kind), 16) * size);
          paint([(middle.x - cx) * around, (middle.y - cy) * around, middle.z, size], [0, 1, 0, 0], color, 0.95 * mover.alpha, reach, reach, 0, DECAL.halo);
        }
        // L'ombre part à l'opposé du soleil, de la hauteur du véhicule.
        const cast = (1.5 * size) / SUN[2];
        const shade = [place[0] - SUN[0] * cast * 0.6, place[1] - SUN[1] * cast * 0.6, place[2], size];
        paint(shade, turn, light.shadow, (this.night ? 0.5 : 0.34) * mover.alpha, half * 1.12, wide * 1.7, 0, DECAL.shadow);
        if (this.night) {
          paint(place, turn, color, 0.34 * mover.alpha * (1 - old), half * 1.5, wide * 4.2, 0, DECAL.neon);
          if (!i) paint(place, turn, light.beam, 0.5 * mover.alpha * (1 - old), 8.5 * size, 4.4 * size, half + 8.1 * size, DECAL.beam);
        }
      }
    }
    if (!coaches.size) return;

    const beat = this.calm ? 0.35 : ((now % 1700) / 1700) ** 0.7;
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.depthMask(false);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(-2, -6);
    gl.useProgram(decal.program);
    gl.uniformMatrix4fv(decal.at('u_matrix'), false, matrix);
    gl.uniform1f(decal.at('u_beat'), beat);
    gl.bindVertexArray(vaos.decal);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.ground);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ground), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ground.length / GROUND);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.useProgram(solid.program);
    gl.uniformMatrix4fv(solid.at('u_matrix'), false, matrix);
    gl.uniform1f(solid.at('u_far'), far);
    gl.uniform3fv(solid.at('u_parts[0]'), this.parts);
    gl.uniform3f(solid.at('u_sun'), SUN[0], SUN[1], SUN[2]);
    gl.uniform3fv(solid.at('u_sunColor'), light.sun);
    gl.uniform3fv(solid.at('u_sky'), light.sky);
    gl.uniform3fv(solid.at('u_haze'), light.haze);
    gl.uniform1f(solid.at('u_hazeAmount'), 0.7);
    gl.uniform1f(solid.at('u_night'), this.night);
    gl.bindVertexArray(vaos.solid);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.coaches);
    const runs: { model: string; from: number; count: number }[] = [];
    let from = 0;
    for (const [model, list] of coaches) {
      runs.push({ model, from, count: list.length / COACH });
      from += list.length;
    }
    const data = new Float32Array(from);
    for (const [i, list] of [...coaches.values()].entries()) data.set(list, runs[i].from);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const draw = () => {
      for (const run of runs) {
        for (const at of [3, 4, 5]) gl.vertexAttribPointer(at, 4, gl.FLOAT, false, COACH * 4, (run.from + (at - 3) * 4) * 4);
        const shape = this.shapes.get(run.model)!;
        gl.drawArraysInstanced(gl.TRIANGLES, shape.first, shape.count, run.count);
      }
    };
    // Ce qu'un immeuble cache se devine en transparence : on ne perd jamais son bus de vue.
    gl.enable(gl.STENCIL_TEST);
    gl.stencilMask(255);
    gl.clearStencil(0);
    gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.stencilFunc(gl.EQUAL, 0, 255);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.depthFunc(gl.GREATER);
    gl.uniform1f(solid.at('u_ghost'), this.night ? 0.42 : 0.34);
    gl.uniform1f(solid.at('u_lift'), 1.6);
    draw();
    gl.disable(gl.STENCIL_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.uniform1f(solid.at('u_ghost'), 0);
    gl.uniform1f(solid.at('u_lift'), 0);
    draw();
    gl.bindVertexArray(null);
  }
}
