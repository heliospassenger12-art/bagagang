/**
 * La brume de l'horizon : plus le sol est loin, plus il se fond dans le ciel. Dessinée entre la
 * carte et les immeubles (qui ont la même brume dans leur propre dessin).
 */
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl';

import { earthColors } from '@/ui/earthColors';

import { rgb } from './city/palette';
import type { EarthTheme } from './protocol';

const VERTEX = `#version 300 es
in vec2 a_pos;
out float v_y;
void main() { v_y = a_pos.y; gl_Position = vec4(a_pos, 0.0, 1.0); }`;

/** `u_lens` : cos et sin de l'inclinaison, demi-hauteur d'image vue à un mètre, force. */
const FRAGMENT = `#version 300 es
precision highp float;
in float v_y;
uniform vec4 u_lens;
uniform vec3 u_haze;
out vec4 color;
void main() {
  float down = u_lens.x - v_y * u_lens.z * u_lens.y;
  float away = down <= 0.0001 ? 1000.0 : u_lens.x / down;
  float amount = clamp((away - 1.5) / 5.5, 0.0, 1.0);
  amount = amount * amount * (3.0 - 2.0 * amount) * u_lens.w;
  if (down <= 0.0001) amount *= clamp(1.0 + down * 7.0, 0.0, 1.0);
  color = vec4(u_haze, 1.0) * amount;
}`;

export class HazeLayer implements CustomLayerInterface {
  readonly id = 'haze';
  readonly type = 'custom' as const;
  readonly renderingMode = '2d' as const;
  /** Faux autour d'un voyageur raconté : il a son propre ciel. */
  enabled = true;
  private map: MapLibreMap | null = null;
  private program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private color = rgb(earthColors.day.haze);

  setTheme(theme: EarthTheme) {
    this.color = rgb(earthColors[theme].haze);
  }

  onAdd(map: MapLibreMap, context: WebGLRenderingContext | WebGL2RenderingContext) {
    const gl = context as WebGL2RenderingContext;
    this.map = map;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'a_pos');
    gl.linkProgram(program);
    this.program = program;
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  }

  onRemove(_map: MapLibreMap, gl: WebGLRenderingContext | WebGL2RenderingContext) {
    gl.deleteProgram(this.program);
    gl.deleteBuffer(this.buffer);
    this.program = null;
  }

  render(context: WebGLRenderingContext | WebGL2RenderingContext, args: CustomRenderMethodInput) {
    const { map, program } = this;
    if (!map || !program || !this.enabled) return;
    const strength = Math.min(1, Math.max(0, (map.getZoom() - 12) / 1.4));
    const pitch = (map.getPitch() * Math.PI) / 180;
    if (strength <= 0 || pitch < 0.5) return;
    const gl = context as WebGL2RenderingContext;
    gl.useProgram(program);
    gl.uniform4f(gl.getUniformLocation(program, 'u_lens'), Math.cos(pitch), Math.sin(pitch), Math.tan(args.fov / 2), strength * 0.85);
    gl.uniform3fv(gl.getUniformLocation(program, 'u_haze'), this.color);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
