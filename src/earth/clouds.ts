/**
 * Autour du globe : le halo de l'atmosphère, de vrais nuages (photo satellite NASA) qui dérivent et
 * portent une ombre, et un modelé de lumière qui donne sa rondeur à la Terre. Tout s'efface en
 * descendant.
 */
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl';

import { earthColors } from '@/ui/earthColors';

import { rgb } from './city/palette';
import { clamp01, locator, makeProgram, smooth } from './gl';
import type { EarthTheme } from './protocol';

const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec4 a_point;
uniform mat4 u_matrix;
uniform float u_radius;
uniform vec4 u_eye;
out vec2 v_uv;
out vec3 v_dir;
out float v_front;
void main() {
  vec3 dir = vec3(sin(a_point.x) * cos(a_point.y), sin(a_point.y), cos(a_point.x) * cos(a_point.y));
  v_dir = dir;
  v_uv = a_point.zw;
  // Plus que zéro : face tournée vers nous.
  v_front = dot(dir, u_eye.xyz) - u_radius / u_eye.w;
  gl_Position = u_matrix * vec4(dir * u_radius, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec3 v_dir;
in float v_front;
uniform sampler2D u_clouds;
uniform vec4 u_eye;
uniform vec3 u_sun;
uniform int u_pass;
uniform float u_shift;
uniform float u_alpha;
uniform float u_night;
out vec4 color;
void main() {
  if (v_front <= 0.0) discard;
  vec3 dir = normalize(v_dir);
  float light = dot(dir, u_sun);
  if (u_pass == 0) {
    // Modelé : un côté dans l'ombre, un reflet du soleil sur la mer.
    float shade = smoothstep(0.35, -0.75, light) * mix(0.55, 0.42, u_night);
    vec3 half_ = normalize(u_sun + u_eye.xyz);
    float shine = pow(max(dot(dir, half_), 0.0), 26.0) * mix(0.20, 0.07, u_night);
    vec3 tint = mix(vec3(0.02, 0.10, 0.22), vec3(0.0, 0.01, 0.05), u_night);
    color = vec4(tint * shade + vec3(1.0, 0.97, 0.88) * shine, shade) * u_alpha;
    return;
  }
  float cover = texture(u_clouds, vec2(v_uv.x + u_shift, v_uv.y)).r;
  float edge = smoothstep(0.0, 0.10, v_front);
  if (u_pass == 1) {
    color = vec4(0.0, 0.05, 0.12, 1.0) * cover * 0.34 * edge * u_alpha;
    return;
  }
  float bright = mix(0.62, 1.0, smoothstep(-0.7, 0.5, light));
  vec3 white = mix(vec3(1.0), vec3(0.42, 0.50, 0.74), u_night) * bright;
  color = vec4(white, 1.0) * cover * mix(0.92, 0.50, u_night) * edge * u_alpha;
}`;

const HALO_VERTEX = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

/** `u_disc` : centre et rayon du globe, en points de l'image. */
const HALO_FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 u_disc;
uniform vec3 u_glow;
uniform float u_alpha;
out vec4 color;
void main() {
  vec2 from = gl_FragCoord.xy - u_disc.xy;
  float r = length(from) / u_disc.z;
  // Plus vif du côté du soleil, en haut à gauche.
  float side = 0.62 + 0.38 * dot(normalize(from + 0.001), normalize(vec2(-0.62, 0.55)));
  float inner = smoothstep(0.80, 1.0, r) * step(r, 1.0);
  float outer = r > 1.0 ? exp(-(r - 1.0) * 26.0) * 0.85 + exp(-(r - 1.0) * 7.0) * 0.30 : 0.0;
  float amount = (inner * inner * 0.62 + outer) * side * u_alpha;
  color = vec4(u_glow, r > 1.0 ? 0.55 : 0.75) * amount;
}`;

const COLUMNS = 96;
const ROWS = 64;

export class CloudLayer implements CustomLayerInterface {
  readonly id = 'clouds';
  readonly type = 'custom' as const;
  readonly renderingMode = '2d' as const;
  /** Les nuages dérivent (faux : image fixe). */
  drift = true;
  enabled = true;
  private map: MapLibreMap | null = null;
  private program: WebGLProgram | null = null;
  private at: ((name: string) => WebGLUniformLocation | null) | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private texture: WebGLTexture | null = null;
  private ready = false;
  private count = 0;
  private night = 0;
  private halo: { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null; vao: WebGLVertexArrayObject } | null = null;
  private glow = rgb(earthColors.day.halo);

  constructor(private readonly url: string) {}

  setTheme(theme: EarthTheme) {
    this.night = theme === 'night' ? 1 : 0;
    this.glow = rgb(earthColors[theme].halo);
  }

  onAdd(map: MapLibreMap, context: WebGLRenderingContext | WebGL2RenderingContext) {
    const gl = context as WebGL2RenderingContext;
    this.map = map;
    this.program = makeProgram(gl, VERTEX, FRAGMENT);
    this.at = locator(gl, this.program);
    const haloProgram = makeProgram(gl, HALO_VERTEX, HALO_FRAGMENT);
    const haloVao = gl.createVertexArray();
    gl.bindVertexArray(haloVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(haloProgram, 'a_pos');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    this.halo = { program: haloProgram, at: locator(gl, haloProgram), vao: haloVao };
    const points: number[] = [];
    for (let row = 0; row <= ROWS; row++) {
      // Du pôle au pôle, en serrant les rangs comme l'image (Mercator) le fait.
      const lat = Math.PI * (0.5 - row / ROWS);
      const v = Math.abs(lat) > 1.4844 ? (lat > 0 ? 0 : 1) : (1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2;
      for (let column = 0; column <= COLUMNS; column++) points.push((column / COLUMNS) * Math.PI * 2 - Math.PI, lat, column / COLUMNS, v);
    }
    const indices: number[] = [];
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const a = row * (COLUMNS + 1) + column;
        const b = a + COLUMNS + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    this.count = indices.length;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (!this.program || gl.isContextLost()) return;
      this.texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.ready = true;
      map.triggerRepaint();
    };
    image.src = this.url;
  }

  onRemove(_map: MapLibreMap, gl: WebGLRenderingContext | WebGL2RenderingContext) {
    gl.deleteProgram(this.program);
    if (this.texture) gl.deleteTexture(this.texture);
    if (this.halo) gl.deleteProgram(this.halo.program);
    this.halo = null;
    this.program = null;
    this.texture = null;
    this.ready = false;
  }

  render(context: WebGLRenderingContext | WebGL2RenderingContext, args: CustomRenderMethodInput) {
    const { map, program, at } = this;
    if (!map || !program || !at || !this.enabled) return;
    const zoom = map.getZoom();
    const fade = 1 - smooth(2.7, 4.7, zoom);
    if (fade <= 0 || args.defaultProjectionData.projectionTransition < 0.99) return;
    const gl = context as WebGL2RenderingContext;
    const [nx, ny, nz, nw] = args.defaultProjectionData.clippingPlane as unknown as number[];
    const size = Math.hypot(nx, ny, nz) || 1;
    // Le plan d'horizon donne la direction de la caméra et sa distance au centre de la Terre.
    const eye = [nx / size, ny / size, nz / size];
    const distance = Math.max(1.0001, -size / nw);
    // Le soleil reste en haut à gauche de l'écran : la Terre garde toujours son relief.
    const main = args.defaultProjectionData.mainMatrix as unknown as ArrayLike<number>;
    const right = unit([main[0], main[4], main[8]]);
    const up = unit([main[1], main[5], main[9]]);
    const sun = unit([0, 1, 2].map((i) => -0.62 * right[i] + 0.55 * up[i] + 0.62 * eye[i]));
    gl.useProgram(program);
    gl.uniformMatrix4fv(at('u_matrix'), false, Float32Array.from(main));
    gl.uniform4f(at('u_eye'), eye[0], eye[1], eye[2], distance);
    gl.uniform3f(at('u_sun'), sun[0], sun[1], sun[2]);
    gl.uniform1f(at('u_night'), this.night);
    gl.uniform1i(at('u_clouds'), 0);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.vao);
    const draw = (pass: number, radius: number, alpha: number, shift: number) => {
      gl.uniform1i(at('u_pass'), pass);
      gl.uniform1f(at('u_radius'), radius);
      gl.uniform1f(at('u_alpha'), alpha);
      gl.uniform1f(at('u_shift'), shift);
      gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    };
    draw(0, 1.0005, clamp01(fade * 1.4), 0);
    if (this.ready) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      // Un tour en vingt-cinq minutes : on le devine à peine.
      const shift = this.drift ? (performance.now() / 1500000) % 1 : 0;
      draw(1, 1.001, fade, shift - 0.0035);
      draw(2, 1.014, fade, shift);
    }
    if (this.halo && map.getPitch() < 12) {
      // Vu bien en face, le bord du globe est un cercle : on le retrouve à l'écran.
      const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
      const focal = (0.5 / Math.tan(args.fov / 2)) * height;
      const radius = focal * Math.tan(Math.asin(1 / distance));
      gl.useProgram(this.halo.program);
      gl.uniform3f(this.halo.at('u_disc'), ((main[12] / main[15]) * 0.5 + 0.5) * width, ((main[13] / main[15]) * 0.5 + 0.5) * height, radius);
      gl.uniform3f(this.halo.at('u_glow'), this.glow[0], this.glow[1], this.glow[2]);
      gl.uniform1f(this.halo.at('u_alpha'), clamp01(fade * 1.2) * (this.night ? 0.85 : 1));
      gl.bindVertexArray(this.halo.vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.bindVertexArray(null);
  }
}

function unit(v: number[]): number[] {
  const size = Math.hypot(v[0], v[1], v[2]) || 1;
  return v.map((x) => x / size);
}
