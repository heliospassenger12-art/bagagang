/**
 * Les traits vus à travers la ville : la carte pose une ligne de tram ou un trajet sous les immeubles, ici on redessine en
 * transparence ce qu'ils cachent. On suit la ligne d'un bout à l'autre, même au milieu des toits.
 */
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl';

import { CITY_ZOOM } from './city/layer';
import { rgb } from './city/palette';
import { locator, makeProgram, smooth } from './gl';
import { linePoints } from './overlay';
import type { EarthLine, EarthTheme } from './protocol';

const EARTH = 40075016.686;
/** Nombres par point : place, bord, taille, couleur. */
export const TRACE_STRIDE = 12;
/** On ne prépare que le voisinage du centre de l'écran, en mètres de chaque côté. */
export const TRACE_REACH = 7000;
/** Un point au moins tous les 80 m : le trait épouse les collines. */
const STEP = 80;
/** Bord blanc de part et d'autre du trait, en pixels, comme sur la carte. */
const RIM = 1.75;

type Ground = (lon: number, lat: number) => number;

/** Partie du segment qui passe dans le carré autour du centre, de 0 (départ) à 1 (arrivée) ; `null` s'il n'y passe pas. */
function inReach(a: readonly number[], b: readonly number[]): [number, number] | null {
  let from = 0;
  let to = 1;
  for (const axis of [0, 1]) {
    const run = b[axis] - a[axis];
    for (const [side, room] of [[-run, a[axis] + TRACE_REACH], [run, TRACE_REACH - a[axis]]]) {
      if (side === 0) {
        if (room < 0) return null;
      } else if (side < 0) from = Math.max(from, room / side);
      else to = Math.min(to, room / side);
    }
  }
  return from < to ? [from, to] : null;
}

/** Les rubans à dessiner, en mètres depuis `center` : deux points par endroit, un de chaque côté du trait. */
export function traceMesh(lines: readonly EarthLine[], center: { lon: number; lat: number }, ground: Ground | null): { vertices: Float32Array<ArrayBuffer>; indices: Uint32Array<ArrayBuffer> } {
  const vertices: number[] = [];
  const indices: number[] = [];
  const mercator = (lat: number) => {
    const sin = Math.sin((lat * Math.PI) / 180);
    return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
  };
  const around = EARTH * Math.cos((center.lat * Math.PI) / 180);
  const cy = mercator(center.lat);
  // Le trait du dessus sur la carte est le dernier ; ici, le premier dessiné garde sa place.
  for (const line of [...lines].reverse()) {
    if (line.arc) continue;
    const color = rgb(line.color);
    const half = (line.width ?? 4) / 2;
    const kind = (line.glow ? 1 : 0) + (line.dashed ? 2 : 0);
    const spots = linePoints(line).map(([lon, lat]) => [((lon - center.lon) / 360) * around, (mercator(lat) - cy) * around, lon, lat]);
    let run: number[][] = [];
    const close = () => {
      const turns = run.slice(1).map((b, i) => {
        const long = Math.hypot(b[0] - run[i][0], b[1] - run[i][1]);
        return [-(b[1] - run[i][1]) / long, (b[0] - run[i][0]) / long, long];
      });
      let far = 0;
      for (const [i, [x, y, lon, lat]] of run.entries()) {
        if (!turns.length) break;
        const before = turns[Math.max(0, i - 1)];
        const after = turns[Math.min(turns.length - 1, i)];
        let mx = before[0] + after[0];
        let my = before[1] + after[1];
        const size = Math.hypot(mx, my);
        // Dans un virage, le bord s'écarte un peu ; un demi-tour garde le bord d'avant.
        const stretch = size < 0.2 ? 0 : 1 / Math.max(0.6, size / 2) / size;
        [mx, my] = stretch ? [mx * stretch, my * stretch] : before;
        const z = ground ? ground(lon, lat) : 0;
        const at = vertices.length / TRACE_STRIDE;
        for (const side of [-1, 1]) vertices.push(x, y, z, mx, my, side, half, far, kind, ...color);
        if (i < turns.length) {
          indices.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
          far += turns[i][2];
        }
      }
      run = [];
    };
    for (let i = 0; i + 1 < spots.length; i++) {
      const [a, b] = [spots[i], spots[i + 1]];
      const part = inReach(a, b);
      if (!part) {
        close();
        continue;
      }
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) * (part[1] - part[0]);
      if (long < 0.05) continue;
      const point = (t: number) => a.map((value, k) => value + (b[k] - value) * t);
      if (part[0] > 0) close();
      if (!run.length) run.push(point(part[0]));
      const steps = Math.ceil(long / STEP);
      for (let k = 1; k <= steps; k++) run.push(point(part[0] + ((part[1] - part[0]) * k) / steps));
      if (part[1] < 1) close();
    }
    close();
  }
  return { vertices: Float32Array.from(vertices), indices: Uint32Array.from(indices) };
}

const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_pos;
layout(location = 1) in vec3 a_edge;
layout(location = 2) in vec3 a_size;
layout(location = 3) in vec3 a_color;
uniform mat4 u_matrix;
/** Mètres par pixel au centre de l'écran. */
uniform float u_metre;
uniform float u_halo;
uniform float u_wide;
out vec2 v_at;
flat out float v_half;
flat out float v_kind;
flat out vec3 v_color;
void main() {
  bool glow = mod(a_size.z, 2.0) > 0.5;
  // Halo : seulement autour des traits lumineux.
  float reach = u_halo > 0.5 ? (glow ? a_size.x * u_wide : 0.0) : a_size.x + ${(RIM + 1).toFixed(2)};
  gl_Position = u_matrix * vec4(a_pos.xy + a_edge.xy * a_edge.z * reach * u_metre, a_pos.z + 2.0, 1.0);
  v_at = vec2(a_size.y, a_edge.z * reach);
  v_half = a_size.x;
  v_kind = a_size.z;
  v_color = a_color;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_at;
flat in float v_half;
flat in float v_kind;
flat in vec3 v_color;
uniform float u_strength;
uniform float u_night;
uniform float u_halo;
uniform float u_wide;
/** Mètres par pixel d'un pointillé. */
uniform float u_dot;
out vec4 color;
void main() {
  float far = abs(v_at.y);
  float soft = max(fwidth(v_at.y), 0.001);
  bool glow = mod(v_kind, 2.0) > 0.5;
  if (u_halo > 0.5) {
    float away = 1.0 - far / (v_half * u_wide);
    float light = away * away * u_strength * mix(0.5, 0.75, u_night);
    color = vec4(v_color * light, light * 0.7);
    return;
  }
  float inside = clamp((v_half - far) / soft + 0.5, 0.0, 1.0);
  if (v_kind > 1.5) {
    // Pointillé : des perles rondes, comme sur la carte.
    float every = 4.2 * v_half;
    float along = mod(v_at.x / u_dot, every) - every * 0.5;
    float round_ = length(vec2(along, v_at.y));
    inside = clamp((v_half - round_) / max(fwidth(round_), 0.001) + 0.5, 0.0, 1.0);
  }
  bool neon = glow && u_night > 0.5;
  float rim = neon ? 0.0 : clamp((v_half + ${RIM.toFixed(2)} - far) / soft + 0.5, 0.0, 1.0) * 0.92;
  vec3 paint = mix(vec3(1.0), v_color, inside);
  if (neon) paint = mix(v_color, vec3(1.0), 0.6 * clamp((v_half * 0.34 - far) / soft + 0.5, 0.0, 1.0));
  float alpha = max(inside, rim) * u_strength;
  if (alpha < 0.02) discard;
  color = vec4(paint * alpha, alpha);
}`;

export class TraceLayer implements CustomLayerInterface {
  readonly id = 'trace';
  readonly type = 'custom' as const;
  readonly renderingMode = '3d' as const;
  /** Sans immeubles, rien ne cache les traits. */
  enabled = true;
  private lines: readonly EarthLine[] = [];
  private ground: Ground | null = null;
  private night = 0;
  private map: MapLibreMap | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private at: (name: string) => WebGLUniformLocation | null = () => null;
  private shape: { vao: WebGLVertexArrayObject; vertices: WebGLBuffer; indices: WebGLBuffer } | null = null;
  private count = 0;
  /** Centre des rubans préparés ; `null` = à refaire. */
  private home: { lon: number; lat: number } | null = null;

  setLines(lines: readonly EarthLine[]) {
    this.lines = lines;
    this.home = null;
  }

  setGround(ground: Ground | null) {
    this.ground = ground;
    this.home = null;
  }

  setTheme(theme: EarthTheme) {
    this.night = theme === 'night' ? 1 : 0;
  }

  onAdd(map: MapLibreMap, context: WebGLRenderingContext | WebGL2RenderingContext) {
    const gl = context as WebGL2RenderingContext;
    this.map = map;
    this.gl = gl;
    this.program = makeProgram(gl, VERTEX, FRAGMENT);
    this.at = locator(gl, this.program);
    const shape = { vao: gl.createVertexArray(), vertices: gl.createBuffer(), indices: gl.createBuffer() };
    gl.bindVertexArray(shape.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, shape.vertices);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape.indices);
    for (const at of [0, 1, 2, 3]) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 3, gl.FLOAT, false, TRACE_STRIDE * 4, at * 12);
    }
    gl.bindVertexArray(null);
    this.shape = shape;
    this.home = null;
  }

  onRemove() {
    const { gl, program, shape } = this;
    if (gl && program) gl.deleteProgram(program);
    if (gl && shape) {
      gl.deleteVertexArray(shape.vao);
      gl.deleteBuffer(shape.vertices);
      gl.deleteBuffer(shape.indices);
    }
    this.program = this.shape = this.gl = this.map = null;
    this.count = 0;
  }

  /** Refait les rubans quand les traits ou le relief changent, ou quand on s'est éloigné. */
  private prepare(gl: WebGL2RenderingContext, lon: number, lat: number): { lon: number; lat: number } {
    const { home, shape } = this;
    const wide = Math.cos((lat * Math.PI) / 180);
    if (home && Math.hypot((lon - home.lon) * wide, lat - home.lat) * (EARTH / 360) < TRACE_REACH * 0.4) return home;
    const next = { lon, lat };
    const { vertices, indices } = traceMesh(this.lines, next, this.ground);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, shape!.vertices);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape!.indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    this.count = indices.length;
    this.home = next;
    return next;
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, args: CustomRenderMethodInput) {
    const { map, gl, program, shape, at } = this;
    if (!map || !gl || !program || !shape || !this.enabled || !this.lines.length) return;
    const zoom = map.getZoom();
    const strength = smooth(CITY_ZOOM[0], CITY_ZOOM[1], zoom);
    if (!strength) return;
    const center = map.getCenter();
    const home = this.prepare(gl, center.lng, center.lat);
    if (!this.count) return;
    const main = args.defaultProjectionData.mainMatrix as unknown as ArrayLike<number>;
    const x = (home.lon + 180) / 360;
    const sin = Math.sin((home.lat * Math.PI) / 180);
    const y = 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
    const around = EARTH * Math.cos((home.lat * Math.PI) / 180);
    const matrix = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      matrix[i] = main[i] / around;
      matrix[4 + i] = main[4 + i] / around;
      matrix[8 + i] = main[8 + i] / around;
      matrix[12 + i] = main[i] * x + main[4 + i] * y + main[12 + i];
    }
    gl.useProgram(program);
    gl.uniformMatrix4fv(at('u_matrix'), false, matrix);
    gl.uniform1f(at('u_metre'), around / (512 * 2 ** zoom));
    gl.uniform1f(at('u_dot'), around / (512 * 2 ** Math.floor(zoom)));
    gl.uniform1f(at('u_night'), this.night);
    gl.uniform1f(at('u_wide'), this.night ? 6 : 4);
    gl.bindVertexArray(shape.vao);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.depthMask(false);
    // Seulement ce qui est caché : derrière ce que la ville a déjà dessiné.
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.GREATER);
    gl.disable(gl.STENCIL_TEST);
    gl.uniform1f(at('u_halo'), 1);
    gl.uniform1f(at('u_strength'), strength * (this.night ? 0.6 : 0.45));
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
    // Aller et retour se superposent : un point de l'écran n'est peint qu'une fois.
    gl.enable(gl.STENCIL_TEST);
    gl.stencilMask(255);
    gl.clearStencil(0);
    gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.stencilFunc(gl.EQUAL, 0, 255);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.uniform1f(at('u_halo'), 0);
    gl.uniform1f(at('u_strength'), strength * (this.night ? 0.8 : 0.62));
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
    gl.disable(gl.STENCIL_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
}
