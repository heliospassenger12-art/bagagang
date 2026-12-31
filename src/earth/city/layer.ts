/**
 * La ville en relief : choisit les morceaux à charger autour de ce qu'on regarde, puis les dessine
 * (ombres, immeubles, arbres) par-dessus la carte.
 */
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl';

import { earthColors } from '@/ui/earthColors';

import type { EarthTheme } from '../protocol';
import { unitsPerMetre, type TileRef } from './build';
import { BOX, SIDES, STRIDE, UNITS } from './mesh';
import { cityPalette, rgb } from './palette';
import { BUILDING_FRAGMENT, BUILDING_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX, TREE_FRAGMENT, TREE_VERTEX } from './shaders';
import { boxSeen, sightOf, type Ground } from './sight';
import { TREE_STRIDE } from './trees';
import type { CityOrder, CityReply } from './worker';

const EARTH = 40075016.686;
const GRID = 33;
/** Zoom où les immeubles commencent à sortir de terre, puis où ils ont leur vraie hauteur. */
export const CITY_ZOOM = [13.1, 14.2] as const;
/** Zoom à partir duquel on charge le détail. */
const NEAR_ZOOM = 14.45;
/** Morceau refusé par le réseau : on attend au plus ce temps avant de le redemander (ms). */
const RETRY_MOST = 60000;

/** Direction du soleil (est, sud, haut) : fin d'après-midi, au sud-ouest. */
export const SUN: readonly [number, number, number] = [-0.56, 0.6, 0.571];

interface Piece {
  id: string;
  level: 'near' | 'far';
  tile: TileRef;
  state: 'waiting' | 'loading' | 'ready' | 'empty' | 'failed';
  /** Dernière image où ce morceau était utile, et moment où il est arrivé. */
  used: number;
  born: number;
  tries: number;
  retryAt: number;
  mesh?: { vao: WebGLVertexArrayObject; shadow: WebGLVertexArrayObject; vertices: WebGLBuffer; indices: WebGLBuffer; cells: Uint32Array; boxes: Int32Array };
  trees?: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number };
  /** Le sol posé sous ce morceau, son point le plus bas et le plus haut. */
  ground?: { texture: WebGLTexture; stamp: number; range: Ground };
}

interface Wanted {
  id: string;
  level: 'near' | 'far';
  tile: TileRef;
  away: number;
}

export interface CityQuality {
  /** Nombre maximal de morceaux détaillés à l'écran. */
  near: number;
  far: number;
  shadows: boolean;
  trees: boolean;
}

export interface CityHost {
  startWorker(): Worker;
  /** Adresse des tuiles de rues, connue une fois la carte chargée. */
  streets(): string | null;
}

type Program = { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };

function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`ville : ${gl.getShaderInfoLog(shader)}`);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`ville : ${gl.getProgramInfoLog(program)}`);
  const known = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    at(name) {
      if (!known.has(name)) known.set(name, gl.getUniformLocation(program, name));
      return known.get(name)!;
    },
  };
}

/** Un arbre rond, un sapin et leur tronc : `x, y, z, partie, nx, ny, nz`. */
export function treeMesh(): Float32Array<ArrayBuffer> {
  const out: number[] = [];
  const push = (p: number[], part: number, n: number[]) => out.push(p[0], p[1], p[2], part, n[0], n[1], n[2]);
  // Tronc
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const b = ((i + 1) / 4) * Math.PI * 2;
    const p = (angle: number, z: number) => [Math.cos(angle) * 0.13, Math.sin(angle) * 0.13, z];
    const n = [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0];
    for (const point of [p(a, 0), p(b, 0), p(b, 1.1), p(a, 0), p(b, 1.1), p(a, 1.1)]) push(point, 0, n);
  }
  // Feuillage rond : un icosaèdre
  const t = (1 + Math.sqrt(5)) / 2;
  const corners = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((c) => {
    const size = Math.hypot(c[0], c[1], c[2]);
    return c.map((v) => v / size);
  });
  const faces = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  for (const i of faces) {
    const c = corners[i];
    push([c[0], c[1], 1.72 + c[2] * 0.96], 1, c);
  }
  // Sapin : deux cônes
  for (const [low, high, radius] of [[0.5, 2.6, 0.92], [1.6, 3.7, 0.66]]) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = ((i + 1) / 6) * Math.PI * 2;
      const lift = 0.4;
      const n = (angle: number) => [Math.cos(angle) * 0.92, Math.sin(angle) * 0.92, lift];
      push([Math.cos(a) * radius, Math.sin(a) * radius, low], 2, n(a));
      push([Math.cos(b) * radius, Math.sin(b) * radius, low], 2, n(b));
      push([0, 0, high], 2, n((a + b) / 2));
    }
  }
  return Float32Array.from(out);
}

const SEA: Ground = [0, 0];
const GROUND_POINTS = [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]] as const;

export class CityLayer implements CustomLayerInterface {
  readonly id = 'city';
  readonly type = 'custom' as const;
  readonly renderingMode = '3d' as const;
  quality: CityQuality = { near: 10, far: 12, shadows: true, trees: true };
  enabled = true;
  /** Sans relief, sans animation de croissance (réglage « moins de mouvements »). */
  calm = false;
  private map: MapLibreMap | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private worker: Worker | null = null;
  private pieces = new Map<string, Piece>();
  private frame = 0;
  private programs: { building: Program; shadow: Program; tree: Program } | null = null;
  private treeShape: { buffer: WebGLBuffer; count: number } | null = null;
  private palette = cityPalette('day');
  private light = { sun: rgb('#FFFFFF'), sky: rgb('#FFFFFF'), haze: rgb('#FFFFFF'), shadow: rgb('#000000') };
  private night = 0;
  private groundStamp = 1;
  private heights = { stamp: 0, of: new Map<string, Ground>() };

  constructor(private readonly host: CityHost) {}

  setTheme(theme: EarthTheme) {
    const colors = earthColors[theme];
    this.palette = cityPalette(theme);
    this.light = { sun: rgb(colors.city.sun), sky: rgb(colors.city.ambient), haze: rgb(colors.haze), shadow: rgb(colors.city.shadow) };
    this.night = theme === 'night' ? 1 : 0;
    this.map?.triggerRepaint();
  }

  /** Le relief a changé (nouvelle tuile, relief allumé ou éteint) : reposer les immeubles. */
  groundChanged() {
    this.groundStamp++;
    this.map?.triggerRepaint();
  }

  /** Vrai quand tout ce qui est à l'écran est arrivé. */
  get settled(): boolean {
    for (const piece of this.pieces.values()) if (piece.used >= this.frame - 1 && (piece.state === 'loading' || piece.state === 'waiting')) return false;
    return true;
  }

  /** Commence à charger un lieu avant d'y arriver (pendant le vol). */
  prepare(lon: number, lat: number) {
    if (!this.enabled) return;
    const at = (z: number): TileRef => {
      const n = 2 ** z;
      const r = (lat * Math.PI) / 180;
      return { z, x: Math.floor(((lon + 180) / 360) * n), y: Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n) };
    };
    const center = at(15);
    const list: Wanted[] = [{ id: idOf('far', at(14)), level: 'far', tile: at(14), away: 1 }];
    for (const [dx, dy] of [[0, 0], [0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const tile = { z: 15, x: center.x + dx, y: center.y + dy };
      list.push({ id: idOf('near', tile), level: 'near', tile, away: 1 + Math.abs(dx) + Math.abs(dy) });
    }
    this.want(list);
  }

  onAdd(map: MapLibreMap, context: WebGLRenderingContext | WebGL2RenderingContext) {
    const gl = context as WebGL2RenderingContext;
    this.map = map;
    this.gl = gl;
    this.programs = {
      building: compile(gl, BUILDING_VERTEX, BUILDING_FRAGMENT),
      shadow: compile(gl, SHADOW_VERTEX, SHADOW_FRAGMENT),
      tree: compile(gl, TREE_VERTEX, TREE_FRAGMENT),
    };
    const shape = treeMesh();
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, shape, gl.STATIC_DRAW);
    this.treeShape = { buffer, count: shape.length / 7 };
    if (!this.worker) {
      this.worker = this.host.startWorker();
      this.worker.onmessage = (event: MessageEvent<CityReply>) => this.receive(event.data);
    }
  }

  onRemove() {
    for (const piece of this.pieces.values()) this.release(piece);
    this.pieces.clear();
    const { gl, programs, treeShape } = this;
    if (gl && programs) for (const { program } of Object.values(programs)) gl.deleteProgram(program);
    if (gl && treeShape) gl.deleteBuffer(treeShape.buffer);
    this.programs = null;
    this.treeShape = null;
    this.gl = null;
    this.map = null;
  }

  destroy() {
    this.worker?.terminate();
    this.worker = null;
  }

  private release(piece: Piece) {
    const { gl } = this;
    if (!gl) return;
    if (piece.mesh) {
      gl.deleteVertexArray(piece.mesh.vao);
      gl.deleteVertexArray(piece.mesh.shadow);
      gl.deleteBuffer(piece.mesh.vertices);
      gl.deleteBuffer(piece.mesh.indices);
    }
    if (piece.trees) {
      gl.deleteVertexArray(piece.trees.vao);
      gl.deleteBuffer(piece.trees.buffer);
    }
    if (piece.ground) gl.deleteTexture(piece.ground.texture);
    piece.mesh = undefined;
    piece.trees = undefined;
    piece.ground = undefined;
  }

  /** Note les morceaux utiles et lance les téléchargements, du plus proche au plus lointain. */
  private want(list: Wanted[]) {
    const now = performance.now();
    const streets = this.host.streets();
    for (const { id, level, tile } of list) {
      const piece = this.pieces.get(id);
      if (piece) piece.used = this.frame;
      else this.pieces.set(id, { id, level, tile, state: 'waiting', used: this.frame, born: 0, tries: 0, retryAt: 0 });
    }
    if (!streets || !this.worker) return;
    let running = 0;
    for (const piece of this.pieces.values()) {
      if (piece.state !== 'loading') continue;
      if (piece.used < this.frame - 90) {
        this.worker.postMessage({ cancel: piece.id });
        this.pieces.delete(piece.id);
      } else running++;
    }
    for (const { id } of [...list].sort((a, b) => a.away - b.away)) {
      if (running >= 4) break;
      const piece = this.pieces.get(id)!;
      if (piece.state === 'failed' && now >= piece.retryAt) piece.state = 'waiting';
      if (piece.state !== 'waiting') continue;
      piece.state = 'loading';
      running++;
      const order: CityOrder = { id, level: piece.level, tile: piece.tile, streets };
      this.worker.postMessage(order);
    }
    // On garde les derniers morceaux vus, pas plus.
    const kept = [...this.pieces.values()].filter((p) => p.state !== 'loading');
    const room = this.quality.near + this.quality.far + 14;
    if (kept.length > room) {
      kept.sort((a, b) => a.used - b.used);
      for (const piece of kept.slice(0, kept.length - room)) {
        if (piece.used >= this.frame - 1) break;
        this.release(piece);
        this.pieces.delete(piece.id);
      }
    }
  }

  private receive(reply: CityReply) {
    const piece = this.pieces.get(reply.id);
    const { gl } = this;
    if (!piece || !gl) return;
    if (reply.failed) {
      // On réessaie après 3 s, 6 s, 12 s… puis toutes les minutes : un tunnel ne laisse pas un trou dans la ville. La carte
      // ne se redessine qu'à ce moment-là, pas en attendant (batterie).
      const wait = Math.min(RETRY_MOST, 1500 * 2 ** ++piece.tries);
      piece.state = 'failed';
      piece.retryAt = performance.now() + wait;
      setTimeout(() => this.map?.triggerRepaint(), wait + 20);
      return;
    }
    piece.state = reply.empty ? 'empty' : 'ready';
    piece.born = performance.now();
    if (reply.vertices && reply.indices?.length) {
      const vertices = gl.createBuffer();
      const indices = gl.createBuffer();
      const attributes = (vao: WebGLVertexArrayObject, full: boolean) => {
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
        const set = (at: number, size: number, type: number, normalized: boolean, offset: number) => {
          gl.enableVertexAttribArray(at);
          gl.vertexAttribPointer(at, size, type, normalized, STRIDE, offset);
        };
        set(0, 2, gl.SHORT, false, 0);
        set(1, 2, gl.UNSIGNED_SHORT, false, 4);
        set(2, 2, gl.SHORT, false, 8);
        set(4, 4, gl.UNSIGNED_BYTE, true, 16);
        if (full) {
          set(3, 4, gl.BYTE, true, 12);
          set(5, 2, gl.UNSIGNED_SHORT, false, 20);
        }
        gl.bindVertexArray(null);
      };
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
      gl.bufferData(gl.ARRAY_BUFFER, reply.vertices, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, reply.indices, gl.STATIC_DRAW);
      const vao = gl.createVertexArray();
      const shadow = gl.createVertexArray();
      attributes(vao, true);
      attributes(shadow, false);
      piece.mesh = { vao, shadow, vertices, indices, cells: reply.cells!, boxes: reply.boxes! };
    }
    if (reply.trees?.length && this.treeShape) {
      const buffer = gl.createBuffer();
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.treeShape.buffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, reply.trees, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 2, gl.SHORT, false, TREE_STRIDE, 0);
      gl.vertexAttribDivisor(2, 1);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, TREE_STRIDE, 4);
      gl.vertexAttribDivisor(3, 1);
      gl.bindVertexArray(null);
      piece.trees = { vao, buffer, count: reply.trees.length / TREE_STRIDE };
    }
    this.map?.triggerRepaint();
  }

  /** Hauteur du sol sous ce morceau, lue dans le relief de la carte. */
  private layGround(piece: Piece): boolean {
    const { gl, map } = this;
    if (!gl || !map?.getTerrain()) return false;
    if (piece.ground?.stamp === this.groundStamp) return true;
    const { z, x, y } = piece.tile;
    const n = 2 ** z;
    const values = new Float32Array(GRID * GRID);
    let found = false;
    let [low, high] = [Infinity, -Infinity];
    for (let row = 0; row < GRID; row++) {
      const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + row / (GRID - 1))) / n))) * 180) / Math.PI;
      for (let column = 0; column < GRID; column++) {
        const height = map.queryTerrainElevation([((x + column / (GRID - 1)) / n) * 360 - 180, lat]);
        if (height) found = true;
        values[row * GRID + column] = height ?? 0;
        low = Math.min(low, height ?? 0);
        high = Math.max(high, height ?? 0);
      }
    }
    const texture = piece.ground?.texture ?? gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, GRID, GRID, 0, gl.RED, gl.FLOAT, values);
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST);
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, name, gl.CLAMP_TO_EDGE);
    piece.ground = { texture, stamp: found ? this.groundStamp : 0, range: [low, high] };
    return true;
  }

  /** Le sol le plus bas et le plus haut sous un morceau (ses coins et son milieu), relu quand le relief change. */
  private groundUnder({ z, x, y }: TileRef): Ground {
    const { map } = this;
    if (!map?.getTerrain()) return SEA;
    if (this.heights.stamp !== this.groundStamp) this.heights = { stamp: this.groundStamp, of: new Map() };
    const key = `${z}/${x}/${y}`;
    let ground = this.heights.of.get(key);
    if (!ground) {
      const n = 2 ** z;
      const all = GROUND_POINTS.map(([dx, dy]) => {
        const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + dy)) / n))) * 180) / Math.PI;
        return map.queryTerrainElevation([((x + dx) / n) * 360 - 180, lat]) ?? 0;
      });
      this.heights.of.set(key, (ground = [Math.min(...all), Math.max(...all)]));
    }
    return ground;
  }

  /** Ce qu'il faut montrer, d'après la caméra. */
  private look(main: ArrayLike<number>, zoom: number, centerDistance: number): Wanted[] {
    const map = this.map!;
    const center = map.getCenter();
    const n14 = 2 ** 14;
    const r = (center.lat * Math.PI) / 180;
    const wx = (center.lng + 180) / 360;
    const wy = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
    const metre = 1 / (EARTH * Math.cos(r));
    const seen = (tile: TileRef): number | null => {
      const away = sightOf(main, tile, this.groundUnder(tile), wx, wy, metre);
      return away === null ? null : Math.max(0.05, away / centerDistance);
    };
    const list: Wanted[] = [];
    if (zoom >= NEAR_ZOOM) {
      const n15 = 2 ** 15;
      const cx = Math.floor(wx * n15);
      const cy = Math.floor(wy * n15);
      const near: Wanted[] = [];
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const tile = { z: 15, x: cx + dx, y: cy + dy };
          const away = seen(tile);
          if (away !== null && away < 2.05) near.push({ id: idOf('near', tile), level: 'near', tile, away });
        }
      }
      near.sort((a, b) => a.away - b.away);
      list.push(...near.slice(0, this.quality.near));
    }
    const cx = Math.floor(wx * n14);
    const cy = Math.floor(wy * n14);
    const far: Wanted[] = [];
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const tile = { z: 14, x: cx + dx, y: cy + dy };
        const away = seen(tile);
        if (away !== null && away < 6.2) far.push({ id: idOf('far', tile), level: 'far', tile, away: away * 0.9 });
      }
    }
    far.sort((a, b) => a.away - b.away);
    list.push(...far.slice(0, this.quality.far));
    return list;
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, args: CustomRenderMethodInput) {
    const { map, gl, programs } = this;
    if (!map || !gl || !programs || !this.enabled) return;
    this.frame++;
    const zoom = map.getZoom();
    if (zoom < CITY_ZOOM[0] - 0.4) return;
    const main = args.defaultProjectionData.mainMatrix as unknown as ArrayLike<number>;
    const canvas = map.getCanvas();
    const centerDistance = (0.5 / Math.tan(args.fov / 2)) * canvas.clientHeight;
    const wanted = this.look(main, zoom, centerDistance);
    this.want(wanted);
    const rise = Math.min(1, Math.max(0, (zoom - CITY_ZOOM[0]) / (CITY_ZOOM[1] - CITY_ZOOM[0])));
    const now = performance.now();
    let moving = false;
    const visible = wanted.map(({ id }) => this.pieces.get(id)!).filter((piece) => piece?.state === 'ready');
    if (rise <= 0 || !visible.length) return;
    const covered = new Set(visible.filter((p) => p.level === 'near' && p.mesh).map((p) => `${p.tile.x}/${p.tile.y}`));
    const lat = map.getCenter().lat;
    const metre = (rise * rise * (3 - 2 * rise)) / (EARTH * Math.cos((lat * Math.PI) / 180));
    const grown = (piece: Piece) => {
      const value = this.calm ? 1 : Math.min(1, (now - piece.born) / 1100);
      if (value < 1) moving = true;
      return value;
    };
    const jobs = visible.map((piece) => ({ piece, matrix: tileMatrix(main, piece.tile, metre), grow: grown(piece), hasGround: this.layGround(piece) }));

    const begin = (program: Program) => {
      gl.useProgram(program.program);
      gl.uniform1i(program.at('u_ground'), 0);
      gl.activeTexture(gl.TEXTURE0);
      return program;
    };
    const place = (program: Program, job: (typeof jobs)[number]) => {
      gl.uniformMatrix4fv(program.at('u_matrix'), false, job.matrix);
      gl.uniform1f(program.at('u_grow'), job.grow);
      gl.uniform1f(program.at('u_groundOn'), job.hasGround ? 1 : 0);
      if (job.hasGround) gl.bindTexture(gl.TEXTURE_2D, job.piece.ground!.texture);
    };
    /** Dessine les cases visibles d'un morceau, d'un seul trait quand elles se suivent. */
    const drawCells = ({ piece, matrix, grow, hasGround }: (typeof jobs)[number], cast?: readonly [number, number]) => {
      const { mesh, level, tile } = piece;
      const { cells, boxes } = mesh!;
      const ground = hasGround ? piece.ground!.range : SEA;
      const side = SIDES[level];
      // Une tuile de détail (zoom 15) couvre plusieurs cases d'un morceau vu de loin.
      const fine = 2 ** (15 - tile.z);
      const detail = (place: number) => Math.floor((place * fine) / side);
      let from = -1;
      for (let i = 0; i < cells.length; i++) {
        const shown =
          i < cells.length - 1 &&
          !(level === 'far' && covered.has(`${tile.x * fine + detail(i % side)}/${tile.y * fine + detail(Math.floor(i / side))}`)) &&
          // Un immeuble qui sort de terre dépasse un instant sa hauteur : on attend qu'il soit posé.
          (grow < 1 || boxSeen(matrix, boxes, i * BOX, ground, cast));
        if (shown && from < 0) from = cells[i];
        if (!shown && from >= 0) {
          if (cells[i] > from) gl.drawElements(gl.TRIANGLES, cells[i] - from, gl.UNSIGNED_INT, from * 4);
          from = -1;
        }
      }
    };
    const daylight = (program: Program) => {
      gl.uniform3fv(program.at('u_palette[0]'), this.palette);
      gl.uniform3f(program.at('u_sun'), SUN[0], SUN[1], SUN[2]);
      gl.uniform3fv(program.at('u_sunColor'), this.light.sun);
      gl.uniform3fv(program.at('u_sky'), this.light.sky);
      gl.uniform3fv(program.at('u_haze'), this.light.haze);
      gl.uniform1f(program.at('u_hazeAmount'), 0.85);
      gl.uniform1f(program.at('u_night'), this.night);
      gl.uniform1f(program.at('u_far'), centerDistance);
      gl.uniform1f(program.at('u_alpha'), 1);
    };
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.STENCIL_TEST);

    if (this.quality.shadows && rise === 1) {
      const program = begin(programs.shadow);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.depthMask(false);
      gl.enable(gl.STENCIL_TEST);
      gl.stencilMask(255);
      gl.clearStencil(0);
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.stencilFunc(gl.EQUAL, 0, 255);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      const strength = this.night ? 0.34 : 0.2;
      const { shadow } = this.light;
      gl.uniform4f(program.at('u_color'), shadow[0] * strength, shadow[1] * strength, shadow[2] * strength, strength);
      for (const job of jobs) {
        const { mesh, level, tile } = job.piece;
        if (!mesh || level !== 'near') continue;
        place(program, job);
        const scale = unitsPerMetre(tile);
        const cast = [(-SUN[0] / SUN[2]) * scale, (-SUN[1] / SUN[2]) * scale] as const;
        gl.uniform2f(program.at('u_cast'), cast[0], cast[1]);
        gl.bindVertexArray(mesh.shadow);
        drawCells(job, cast);
      }
      gl.disable(gl.STENCIL_TEST);
      gl.depthMask(true);
    }

    gl.disable(gl.BLEND);
    const building = begin(programs.building);
    daylight(building);
    const bearing = (map.getBearing() * Math.PI) / 180;
    gl.uniform3f(building.at('u_view'), Math.sin(bearing), -Math.cos(bearing), 0);
    for (const job of jobs) {
      const { mesh } = job.piece;
      if (!mesh) continue;
      place(building, job);
      gl.bindVertexArray(mesh.vao);
      drawCells(job);
    }
    if (this.quality.trees && this.treeShape) {
      const program = begin(programs.tree);
      daylight(program);
      gl.uniform1f(program.at('u_time'), this.calm ? 0 : (now % 100000) / 1000);
      for (const job of jobs) {
        const { trees, tile } = job.piece;
        if (!trees) continue;
        place(program, job);
        gl.uniform1f(program.at('u_scale'), unitsPerMetre(tile));
        gl.bindVertexArray(trees.vao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, this.treeShape.count, trees.count);
      }
    }
    gl.bindVertexArray(null);
    if (moving) map.triggerRepaint();
  }
}

const idOf = (level: 'near' | 'far', { z, x, y }: TileRef) => `${level}/${z}/${x}/${y}`;

/** Unités de la tuile et mètres → écran. Calcul en double précision, sinon tout tremble de près. */
export function tileMatrix(main: ArrayLike<number>, { z, x, y }: TileRef, metre: number): Float32Array<ArrayBuffer> {
  const n = 2 ** z;
  const s = 1 / n / UNITS;
  const tx = x / n;
  const ty = y / n;
  const out = new Float32Array(16);
  for (let i = 0; i < 4; i++) {
    out[i] = main[i] * s;
    out[4 + i] = main[4 + i] * s;
    out[8 + i] = main[8 + i] * metre;
    out[12 + i] = main[i] * tx + main[4 + i] * ty + main[12 + i];
  }
  return out;
}
