/** Le nom de la ville en lettres géantes, posé dans le ciel à l'arrivée d'un voyage. */
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl';

import { earthColors } from '@/ui/earthColors';

import { rgb } from '../city/palette';
import type { FullCamera } from '../flight';
import { clamp01, locator, makeProgram, smooth } from '../gl';
import { toMercator } from '../projector';
import type { EarthTheme } from '../protocol';
import { CAP, nameMesh } from './mesh';

const VERTEX = `#version 300 es
layout(location = 0) in vec3 a_pos;
layout(location = 1) in vec3 a_normal;
uniform mat4 u_matrix;
uniform vec2 u_turn;
out vec3 v_normal;
out float v_up;
void main() {
  vec3 p = vec3(a_pos.x * u_turn.x + a_pos.z * u_turn.y, a_pos.y, a_pos.z * u_turn.x - a_pos.x * u_turn.y);
  v_normal = vec3(a_normal.x * u_turn.x + a_normal.z * u_turn.y, a_normal.y, a_normal.z * u_turn.x - a_normal.x * u_turn.y);
  v_up = a_pos.y / ${CAP}.0 + 0.5;
  gl_Position = u_matrix * vec4(p, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in vec3 v_normal;
in float v_up;
uniform vec3 u_low;
uniform vec3 u_high;
uniform vec3 u_side;
out vec4 color;
void main() {
  vec3 n = normalize(v_normal);
  float front = step(0.62, abs(n.z));
  float light = dot(n, normalize(vec3(-0.45, 0.75, 0.5)));
  vec3 face = mix(u_low, u_high, clamp(v_up, 0.0, 1.0));
  vec3 side = u_side * (0.74 + 0.34 * light);
  color = vec4(mix(side, face, front), 1.0);
}`;

const EARTH = 40075016.686;
const STAGGER = 85;
const FALL = 760;

interface Shown {
  camera: FullCamera;
  /** Distance devant le centre de la ville, en mètres. */
  ahead: number;
  /** Mètres par unité de contour, et altitude du bas des lettres. */
  scale: number;
  height: number;
  bornAt: number;
  letters: { vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; count: number; x: number; y: number }[];
}

/** Rebond d'une lettre qui tombe et se pose. */
export function bounce(t: number): number {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t - 1.5 / d) ** 2 + 0.75;
  if (t < 2.5 / d) return n * (t - 2.25 / d) ** 2 + 0.9375;
  return n * (t - 2.625 / d) ** 2 + 0.984375;
}

/**
 * Où poser les lettres pour qu'elles flottent au-dessus de la ville : au fond de l'image, à un quart
 * de hauteur au-dessus du centre, sans passer sous les boutons du bord.
 */
export function placeName(camera: FullCamera, view: { width: number; height: number; fov: number }, name: { width: number; height: number }) {
  const metres = (EARTH * Math.cos((camera.lat * Math.PI) / 180)) / (512 * 2 ** camera.zoom);
  const pitch = (camera.pitch * Math.PI) / 180;
  const sin = Math.sin(pitch);
  const cos = Math.cos(pitch);
  const reach = 0.5 / Math.tan(view.fov / 2);
  const ahead = 0.46;
  const rise = 0.23;
  const height = Math.max(0.04, (rise * reach + rise * ahead * sin - reach * ahead * cos) / (reach * sin + rise * cos));
  const depth = (reach + ahead * sin - height * cos) / reach;
  const scale = Math.min((view.width * 0.7 * depth) / name.width, (view.height * 0.2 * depth) / name.height);
  return { ahead: ahead * view.height * metres, height: height * view.height * metres, scale: scale * metres };
}

export class LetterLayer implements CustomLayerInterface {
  readonly id = 'letters';
  readonly type = 'custom' as const;
  readonly renderingMode = '3d' as const;
  calm = false;
  private map: MapLibreMap | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private at: ((name: string) => WebGLUniformLocation | null) | null = null;
  private shown: Shown | null = null;
  private colors = earthColors.day.letters;

  setTheme(theme: EarthTheme) {
    this.colors = earthColors[theme].letters;
  }

  onAdd(map: MapLibreMap, context: WebGLRenderingContext | WebGL2RenderingContext) {
    const gl = context as WebGL2RenderingContext;
    this.map = map;
    this.gl = gl;
    this.program = makeProgram(gl, VERTEX, FRAGMENT);
    this.at = locator(gl, this.program);
  }

  onRemove() {
    this.hide();
    this.gl?.deleteProgram(this.program);
    this.program = null;
    this.gl = null;
    this.map = null;
  }

  show(name: string, camera: FullCamera, view: { width: number; height: number; fov: number }) {
    this.hide();
    const { gl } = this;
    if (!gl) return;
    const mesh = nameMesh(name);
    if (!mesh.letters.length) return;
    const { ahead, height, scale } = placeName(camera, view, mesh);
    this.shown = {
      camera,
      ahead,
      scale,
      height,
      bornAt: performance.now(),
      letters: mesh.letters.map(({ vertices, indices, x, y }) => {
        const vao = gl.createVertexArray();
        const points = gl.createBuffer();
        const order = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, points);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        gl.bindVertexArray(null);
        return { vao, buffers: [points, order], count: indices.length, x, y };
      }),
    };
    this.map?.triggerRepaint();
  }

  hide() {
    const { gl, shown } = this;
    this.shown = null;
    if (!gl || !shown) return;
    for (const { vao, buffers } of shown.letters) {
      gl.deleteVertexArray(vao);
      for (const buffer of buffers) gl.deleteBuffer(buffer);
    }
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, args: CustomRenderMethodInput) {
    const { map, gl, program, at, shown } = this;
    if (!map || !gl || !program || !at || !shown) return;
    const zoom = map.getZoom();
    // Les lettres se rangent quand on s'approche beaucoup ou qu'on repart.
    const near = 1 - smooth(shown.camera.zoom + 0.9, shown.camera.zoom + 1.7, zoom);
    const size = near * smooth(Math.max(12.2, shown.camera.zoom - 2.4), Math.max(12.6, shown.camera.zoom - 1.6), zoom);
    if (size <= 0.01) return;
    const main = args.defaultProjectionData.mainMatrix as unknown as ArrayLike<number>;
    const { lon, lat } = shown.camera;
    const metre = 1 / (EARTH * Math.cos((lat * Math.PI) / 180));
    const ground = map.getTerrain() ? (map.queryTerrainElevation([lon, lat]) ?? 0) : 0;
    // Le nom tourne avec nous autour de la ville : on le lit toujours de face.
    const bearing = (map.getBearing() * Math.PI) / 180;
    const [cx, cy] = toMercator(lon, lat);
    const mx = cx + Math.sin(bearing) * shown.ahead * metre;
    const my = cy - Math.cos(bearing) * shown.ahead * metre;
    // Droite, haut et face des lettres, dans le repère de la carte (est, sud, haut).
    const right = [Math.cos(bearing), Math.sin(bearing), 0];
    const face = [-Math.sin(bearing), Math.cos(bearing), 0];
    const age = performance.now() - shown.bornAt;
    let moving = false;
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.uniform3fv(at('u_low'), rgb(this.colors.low));
    gl.uniform3fv(at('u_high'), rgb(this.colors.high));
    gl.uniform3fv(at('u_side'), rgb(this.colors.side));
    shown.letters.forEach((letter, i) => {
      const t = this.calm ? 1 : clamp01((age - i * STAGGER) / FALL);
      if (t < 1) moving = true;
      if (t <= 0) return;
      const fall = (1 - bounce(t)) * 620;
      const turn = (1 - smooth(0, 0.8, t)) * (i % 2 ? 1.5 : -1.5);
      const s = shown.scale * metre * size;
      const lift = (shown.height + ground) * metre;
      const x = mx + right[0] * letter.x * s;
      const y = my + right[1] * letter.x * s;
      const z = lift + (letter.y + fall) * s;
      const model = [right[0] * s, right[1] * s, 0, 0, 0, 0, s, 0, face[0] * s, face[1] * s, 0, 0, x, y, z, 1];
      const matrix = new Float32Array(16);
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) matrix[c * 4 + r] = main[r] * model[c * 4] + main[4 + r] * model[c * 4 + 1] + main[8 + r] * model[c * 4 + 2] + main[12 + r] * model[c * 4 + 3];
      gl.uniformMatrix4fv(at('u_matrix'), false, matrix);
      gl.uniform2f(at('u_turn'), Math.cos(turn), Math.sin(turn));
      gl.bindVertexArray(letter.vao);
      gl.drawElements(gl.TRIANGLES, letter.count, gl.UNSIGNED_SHORT, 0);
    });
    gl.bindVertexArray(null);
    if (moving) map.triggerRepaint();
  }
}
