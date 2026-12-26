/**
 * Au-dessus de la carte : le numéro de ligne de chaque véhicule sur sa tige ; de loin, un point de couleur.
 * Tout est dessiné d'un coup par la carte graphique, même avec des centaines de bus.
 */
import type { CustomLayerInterface, Map as MapLibreMap } from 'maplibre-gl';

import { rgb } from '../city/palette';
import { clamp01, locator, makeProgram, smooth } from '../gl';
import type { Projector } from '../projector';
import type { EarthTheme } from '../protocol';
import { latOf, lonOf, poseOf, type Fleet, type Mover } from './fleet';
import { MODEL_ZOOM, scaleFor } from './layer';
import { lengthOf, ROOF } from './models';
import { HALO, SpriteSheet, type Sprite } from './sprites';

const VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 i_box;
layout(location = 2) in vec4 i_uv;
layout(location = 3) in vec4 i_tint;
layout(location = 4) in float i_light;
uniform vec2 u_size;
out vec2 v_uv;
out vec4 v_tint;
out float v_light;
void main() {
  vec2 p = i_box.xy + a_corner * i_box.zw * 0.5;
  gl_Position = vec4(p.x / u_size.x * 2.0 - 1.0, 1.0 - p.y / u_size.y * 2.0, 0.0, 1.0);
  v_uv = mix(i_uv.xy, i_uv.zw, a_corner * 0.5 + 0.5);
  v_tint = i_tint;
  v_light = i_light;
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in vec2 v_uv;
in vec4 v_tint;
in float v_light;
uniform sampler2D u_sheet;
out vec4 color;
void main() {
  vec4 texel = texture(u_sheet, v_uv) * v_tint.a;
  color = vec4(texel.rgb * v_tint.rgb, texel.a * (1.0 - v_light));
}`;

const EARTH = 40075016.686;
const FLOATS = 13;
const FADE_MS = 190;
/** Zooms à partir desquels les numéros s'affichent : ceux des trams d'abord. */
const RAIL_ZOOM = 12.4;
const BUS_ZOOM = 13.2;
const MOST = 80;
/** Un doigt touche un véhicule à cette distance. */
const TOUCH = 28;

export interface Tagged {
  mover: Mover;
  x: number;
  y: number;
}

export interface PlateHost {
  projector: Projector;
  size(): { width: number; height: number };
  /** Où poser l'étiquette du véhicule choisi ; `null` : il n'est pas à l'écran. */
  onTag(place: Tagged | null): void;
}

interface Drawn {
  mover: Mover;
  /** Pied de la tige (toit du véhicule), puis centre de la plaque. */
  x: number;
  y: number;
  plateY: number;
  away: number;
  sprite: Sprite;
  shown: number;
}

const isRail = (kind: string) => kind !== 'bus';

export class PlateLayer implements CustomLayerInterface {
  readonly id = 'plates';
  readonly type = 'custom' as const;
  readonly renderingMode = '2d' as const;
  selectedId: string | null = null;
  calm = false;
  /** Une plaque apparaît ou s'efface : il faut redessiner. */
  busy = false;
  private map: MapLibreMap | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private at: (name: string) => WebGLUniformLocation | null = () => null;
  private vao: WebGLVertexArrayObject | null = null;
  private corners: WebGLBuffer | null = null;
  private boxes: WebGLBuffer | null = null;
  private texture: WebGLTexture | null = null;
  private readonly sheet = new SpriteSheet(Math.min(3, window.devicePixelRatio || 1));
  private night = false;
  private shown = new Map<string, number>();
  private wanted = new Set<string>();
  private drawn: Drawn[] = [];
  private last = 0;
  private pickedAt = 0;

  constructor(private readonly fleet: Fleet, private readonly host: PlateHost) {
    // Les numéros écrits avant l'arrivée de la police sont refaits avec elle.
    void document.fonts?.load('600 16px BagaEarth').then(() => {
      this.sheet.clear();
      this.map?.triggerRepaint();
    }, () => undefined);
  }

  setTheme(theme: EarthTheme) {
    this.night = theme === 'night';
  }

  onAdd(map: MapLibreMap, context: WebGLRenderingContext | WebGL2RenderingContext) {
    const gl = context as WebGL2RenderingContext;
    this.map = map;
    this.gl = gl;
    this.program = makeProgram(gl, VERTEX, FRAGMENT);
    this.at = locator(gl, this.program);
    this.corners = gl.createBuffer();
    this.boxes = gl.createBuffer();
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxes);
    for (const [at, size, offset] of [[1, 4, 0], [2, 4, 16], [3, 4, 32], [4, 1, 48]]) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, FLOATS * 4, offset);
      gl.vertexAttribDivisor(at, 1);
    }
    gl.bindVertexArray(null);
    const { size } = this.sheet;
    this.texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
    this.sheet.clear();
  }

  onRemove() {
    const { gl } = this;
    if (gl) {
      gl.deleteProgram(this.program);
      gl.deleteVertexArray(this.vao);
      gl.deleteBuffer(this.corners);
      gl.deleteBuffer(this.boxes);
      gl.deleteTexture(this.texture);
    }
    this.gl = this.program = this.vao = this.corners = this.boxes = this.texture = this.map = null;
  }

  /** Le véhicule sous le doigt : sa plaque d'abord, sinon le plus proche. */
  hit(x: number, y: number): { id: string; onPlate: boolean } | null {
    let best: { id: string; away: number; onPlate: boolean } | null = null;
    for (const { mover, x: vx, y: vy, plateY, sprite, shown } of this.drawn) {
      const { id } = mover.vehicle;
      const onPlate = shown > 0.4 && Math.abs(x - vx) < sprite.width / 2 && Math.abs(y - plateY) < sprite.height / 2;
      const away = onPlate ? Math.hypot(x - vx, y - plateY) / 4 : Math.hypot(x - vx, y - vy - 6);
      if (away < TOUCH && (!best || away < best.away)) best = { id, away, onPlate };
    }
    return best;
  }

  render() {
    const { map, gl, program, vao, fleet, host, sheet } = this;
    if (!map || !gl || !program || !vao) return;
    this.busy = false;
    this.drawn = [];
    if (!fleet.size || !host.projector.ready) {
      if (this.selectedId !== null) host.onTag(null);
      return;
    }
    const now = performance.now();
    const step = Math.min(120, now - this.last);
    this.last = now;
    const { width, height } = host.size();
    const zoom = map.getZoom();
    const near = zoom >= MODEL_ZOOM;
    const lean = Math.sin((map.getPitch() * Math.PI) / 180);
    const lift = near ? smooth(MODEL_ZOOM, MODEL_ZOOM + 0.35, zoom) * (9 + 15 * lean) : 0;
    const perPixel = (EARTH * Math.cos((map.getCenter().lat * Math.PI) / 180)) / (512 * 2 ** zoom);
    let tag: Tagged | null = null;
    const { epoch } = sheet;
    for (const mover of fleet.list) {
      if (mover.alpha <= 0) continue;
      const { kind } = mover.vehicle;
      let { x, y } = mover;
      let up = mover.z;
      if (near) {
        const size = scaleFor(kind, zoom, perPixel);
        const pose = poseOf(mover, mover.here, Math.min(lengthOf(kind), 16) * size);
        ({ x, y } = pose);
        up = pose.z + ROOF[kind] * size;
      }
      const place = host.projector.project(lonOf(x), latOf(y), up);
      if (!place || place.x < -40 || place.y < -30 || place.x > width + 40 || place.y > height + 70) continue;
      const sprite = sheet.plate(mover.vehicle, this.night);
      const plateY = near ? place.y - lift - sprite.height / 2 + HALO : place.y;
      this.drawn.push({ mover, x: place.x, y: place.y, plateY, away: place.away, sprite, shown: 0 });
      if (mover.vehicle.id === this.selectedId) tag = { mover, x: place.x, y: near ? place.y - lift : place.y - 9 };
    }
    let [disc, glow, ring, stem] = [sheet.disc(), sheet.glow(), sheet.ring(), sheet.stem()];
    if (sheet.epoch !== epoch) {
      // La planche était pleine : on redemande tout ce qui sert à cette image.
      for (const item of this.drawn) item.sprite = sheet.plate(item.mover.vehicle, this.night);
      [disc, glow, ring, stem] = [sheet.disc(), sheet.glow(), sheet.ring(), sheet.stem()];
    }
    if (this.selectedId !== null) host.onTag(tag);
    if (now - this.pickedAt > 160) {
      this.pickedAt = now;
      this.wanted = this.pick(zoom);
    }
    // Du plus loin au plus près : le plus proche passe devant.
    this.drawn.sort((a, b) => a.y - b.y);
    const kept = new Set<string>();
    const out: number[] = [];
    const add = (sprite: Sprite, x: number, y: number, w: number, h: number, tint: readonly number[], alpha: number, light = 0) =>
      out.push(x, y, w, h, sprite.u0, sprite.v0, sprite.u1, sprite.v1, tint[0], tint[1], tint[2], alpha, light);
    const white = [1, 1, 1];
    for (const item of this.drawn) {
      const { mover, x, y, plateY, sprite } = item;
      const { vehicle, alpha } = mover;
      kept.add(vehicle.id);
      const chosen = vehicle.id === this.selectedId;
      const goal = !chosen && this.wanted.has(vehicle.id) ? 1 : 0;
      let shown = this.shown.get(vehicle.id) ?? (this.calm ? goal : 0);
      if (shown !== goal) {
        shown = this.calm ? goal : clamp01(shown + (goal > shown ? step : -step) / FADE_MS);
        if (shown !== goal) this.busy = true;
      }
      this.shown.set(vehicle.id, shown);
      item.shown = shown;
      const fresh = vehicle.freshness ?? 1;
      const solid = alpha * (0.5 + 0.5 * fresh);
      if (near) {
        if (shown > 0 || chosen) {
          const seen = (chosen ? 1 : shown) * alpha;
          add(ring, x, y, 13, 9.75, white, seen);
          add(stem, x, y - (lift + 2) / 2, 5, lift + 2, white, seen);
        }
      } else {
        const color = rgb(vehicle.color);
        const r = (3.1 + 2.6 * smooth(10, 14, zoom)) * (isRail(vehicle.kind) ? 1.25 : 1) * (chosen ? 1.5 : 1);
        const dot = solid * (1 - shown);
        if (dot > 0) {
          if (this.night) add(glow, x, y, r * 8.5, r * 8.5, color, dot * 0.95, 1);
          add(disc, x, y, (r + (this.night ? 0.8 : 1.7)) * 2, (r + (this.night ? 0.8 : 1.7)) * 2, white, dot);
          add(disc, x, y, r * 2, r * 2, color, dot);
        }
      }
      if (shown > 0) {
        const pop = (0.6 + 0.4 * shown) * Math.max(0.74, Math.min(1.08, item.away ** -0.28)) * (near ? 1 : 0.9);
        add(sprite, x, plateY + (1 - pop) * (near ? sprite.height / 2 - HALO : 0), sprite.width * pop, sprite.height * pop, white, solid * shown);
      }
    }
    for (const id of this.shown.keys()) if (!kept.has(id)) this.shown.delete(id);
    if (!out.length) return;

    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    sheet.upload(gl);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.uniform1i(this.at('u_sheet'), 0);
    gl.uniform2f(this.at('u_size'), width, height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.boxes);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, out.length / FLOATS);
    gl.bindVertexArray(null);
  }

  /** Choisit les numéros à montrer pour qu'aucun n'en cache un autre ; ceux déjà affichés sont gardés d'abord. */
  private pick(zoom: number): Set<string> {
    const picked = new Set<string>();
    const boxes: { x0: number; y0: number; x1: number; y1: number }[] = [];
    const rank = ({ mover: { vehicle } }: Drawn) =>
      (vehicle.id === this.selectedId ? 100 : 0) + (isRail(vehicle.kind) ? 8 : 0) + (this.wanted.has(vehicle.id) ? 5 : 0) + (vehicle.freshness ?? 1) * 2;
    const order = this.drawn.filter(({ mover: { vehicle } }) => zoom >= (isRail(vehicle.kind) ? RAIL_ZOOM : BUS_ZOOM) || vehicle.id === this.selectedId);
    order.sort((a, b) => rank(b) - rank(a) || (a.mover.vehicle.id < b.mover.vehicle.id ? -1 : 1));
    for (const { mover, x, plateY, sprite } of order) {
      const w = sprite.width / 2 - HALO + 1;
      const h = sprite.height / 2 - HALO + 1;
      const box = { x0: x - w, x1: x + w, y0: plateY - h, y1: plateY + h };
      if (boxes.some((other) => box.x0 < other.x1 && box.x1 > other.x0 && box.y0 < other.y1 && box.y1 > other.y0)) continue;
      boxes.push(box);
      picked.add(mover.vehicle.id);
      if (picked.size >= MOST) break;
    }
    return picked;
  }
}
