/** Les voyageurs en route : leur véhicule, leur chemin, et pour celui que l'on raconte le ciel et la météo autour de lui. */
import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl';

import { brand } from '@/ui/brand';
import { rideLights, roughSky } from '@/ui/earthColors';

import type { Picture } from '../cinema/gfx';
import { makePlate, PLATES } from '../cinema/nameplate';
import { rgb } from '../city/palette';
import { clamp01, locator, makeProgram, smooth } from '../gl';
import type { EarthTheme } from '../protocol';
import { sunAt } from '../sun';
import { sceneLight, skyAt, type SceneLight, type Tint } from './light';
import { LAMPS } from './lamps';
import { loadModel, loadPicture, STAMP, type VehicleKind, type VehicleModel } from './models';
import { Pile } from './pile';
import type { Car } from './rake';
import { aboveClouds, type Ride, type Rides } from './rides';
import { AIR_FRAGMENT, FALL_FRAGMENT, FULL_VERTEX, RIBBON_FRAGMENT, RIBBON_VERTEX, RIDE_FRAGMENT, RIDE_VERTEX, SPRITE_FRAGMENT, SPRITE_VERTEX } from './shaders';
import { dot, EARTH_AROUND, leaned, Space, unit, type Base, type Vec3 } from './space';
import { distanceBetween } from './track';

const RAD = Math.PI / 180;
type Program = { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };

/** Nombres par dessin face à nous, puis par trait. */
const SPRITE = 12;
const RIBBON = 20;
/** Un dessin sans image : une lueur. */
const GLOW = -1;
/** Au-delà de cette longueur (points), on prend le modèle détaillé. */
const FINE_FROM = 40;
/** Un tiret du chemin (points), et combien on en dessine au plus de chaque côté du voyageur. */
const DASH = 9;
const DASHES = 150;
/** Champ de nuages autour de l'avion (points de l'écran) : devant, derrière, sur les côtés. */
const FIELD = { ahead: 1500, behind: 650, side: 1050 };
const CLOUDS = 46;
/** Vitesse à laquelle les nuages passent (points par seconde). */
const BREEZE = 24;
/** Un éclair doux, de temps en temps : jamais de clignotement. */
const STORM = { every: 9700, length: 420 };

/** Un véhicule d'une seule pièce. */
const ALONE: readonly (Car | undefined)[] = [undefined];
/** Sur le radar : deux motrices dos à dos, d'un seul bloc, élargies pour rester lisibles. */
const SMALL_TRAIN = [false, true] as const;
const SMALL_TRAIN_WIDE = 1.9;
/** Vus du dessus, les petits véhicules se penchent vers nous (degrés, moins ce que la carte penche déjà). */
const LEAN: Partial<Record<VehicleKind, number>> = { train: 50, plane: 28 };

const UNPAINTED: Tint = [0, 0, 0];

/** Un véhicule placé : ses axes à l'écran, et la lumière et l'œil vus de lui. */
interface Pose {
  base: Base;
  /** Le même endroit, posé à plat sur le sol. */
  ground: Base;
  ahead: Vec3;
  right: Vec3;
  up: Vec3;
  size: number;
}

export class TravellerLayer implements CustomLayerInterface {
  readonly id = 'travellers';
  readonly type = 'custom' as const;
  readonly renderingMode = '3d' as const;
  calm = false;
  /** Hauteur du sol, là où le relief est allumé. */
  ground: ((lon: number, lat: number) => number) | null = null;
  private map: MapLibreMap | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private programs: { ride: Program; sprite: Program; ribbon: Program; air: Program; fall: Program } | null = null;
  private vaos: { sprite: WebGLVertexArrayObject; ribbon: WebGLVertexArrayObject; full: WebGLVertexArrayObject } | null = null;
  private buffers: { corners: WebGLBuffer; stamps: WebGLBuffer; sprites: WebGLBuffer; ribbons: WebGLBuffer } | null = null;
  private puffs: WebGLTexture | null = null;
  private readonly models = new Map<VehicleKind, VehicleModel | null>();
  /** Notre nom, à écrire sur les flancs. */
  private readonly plates = new Map<VehicleKind, Picture>();
  private readonly space = new Space();
  private readonly sprites = new Pile(SPRITE);
  private readonly ribbons = new Pile(RIBBON);
  private readonly stamps = new Pile(STAMP);
  private night = false;
  private perPixel = 1;
  private size = { width: 1, height: 1 };
  private tilt = { pitch: 0, bearing: 0 };
  /** Chemin des nuages, qui passent même quand l'avion semble immobile. */
  private flow = 0;
  private last = 0;
  private readonly lights = Object.fromEntries(Object.entries(rideLights).map(([name, hex]) => [name, rgb(hex)])) as Record<keyof typeof rideLights, Tint>;

  constructor(private readonly rides: Rides, private readonly assets: string, private readonly version = '') {}

  setTheme(theme: EarthTheme) {
    this.night = theme === 'night';
  }

  onAdd(map: MapLibreMap, context: WebGLRenderingContext | WebGL2RenderingContext) {
    const gl = context as WebGL2RenderingContext;
    this.map = map;
    this.gl = gl;
    const program = (vertex: string, fragment: string): Program => {
      const made = makeProgram(gl, vertex, fragment);
      return { program: made, at: locator(gl, made) };
    };
    this.programs = {
      ride: program(RIDE_VERTEX, RIDE_FRAGMENT),
      sprite: program(SPRITE_VERTEX, SPRITE_FRAGMENT),
      ribbon: program(RIBBON_VERTEX, RIBBON_FRAGMENT),
      air: program(FULL_VERTEX, AIR_FRAGMENT),
      fall: program(FULL_VERTEX, FALL_FRAGMENT),
    };
    const buffers = { corners: gl.createBuffer(), stamps: gl.createBuffer(), sprites: gl.createBuffer(), ribbons: gl.createBuffer() };
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers.corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const cards = (buffer: WebGLBuffer | null, columns: number) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.corners);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      if (buffer) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        for (let i = 0; i < columns; i++) {
          gl.enableVertexAttribArray(4 + i);
          gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, columns * 16, i * 16);
          gl.vertexAttribDivisor(4 + i, 1);
        }
      }
      return vao;
    };
    this.vaos = { sprite: cards(buffers.sprites, SPRITE / 4), ribbon: cards(buffers.ribbons, RIBBON / 4), full: cards(null, 0) };
    gl.bindVertexArray(null);
    this.buffers = buffers;
  }

  onRemove() {
    const { gl } = this;
    if (gl) {
      for (const { program } of Object.values(this.programs ?? {})) gl.deleteProgram(program);
      for (const vao of Object.values(this.vaos ?? {})) gl.deleteVertexArray(vao);
      for (const buffer of Object.values(this.buffers ?? {})) gl.deleteBuffer(buffer);
      for (const model of this.models.values()) if (model) gl.deleteTexture(model.image);
      for (const { texture } of this.plates.values()) gl.deleteTexture(texture);
      if (this.puffs) gl.deleteTexture(this.puffs);
    }
    this.programs = this.vaos = this.buffers = this.puffs = this.gl = this.map = null;
    this.models.clear();
    this.plates.clear();
  }

  /** Va chercher un modèle la première fois qu'on en a besoin ; perdu en route, on le redemandera. */
  private model(kind: VehicleKind): VehicleModel | null {
    const known = this.models.get(kind);
    if (known !== undefined) return known;
    const { gl, buffers } = this;
    if (!gl || !buffers) return null;
    this.models.set(kind, null);
    loadModel(gl, `${this.assets}/vehicles`, kind, buffers.stamps, this.version).then(
      (model) => {
        if (this.gl !== gl || !model) return;
        this.models.set(kind, model);
        this.map?.triggerRepaint();
        void this.paintName(gl, kind);
      },
      () => window.setTimeout(() => this.models.delete(kind), 6000),
    );
    return null;
  }

  private async paintName(gl: WebGL2RenderingContext, kind: VehicleKind) {
    if (this.plates.has(kind)) return;
    const plate = await makePlate(gl, PLATES[kind].finish, brand.name, this.assets, this.version);
    if (!plate || this.gl !== gl) return;
    this.plates.set(kind, plate);
    this.map?.triggerRepaint();
  }

  private loadPuffs() {
    const { gl } = this;
    if (!gl || this.puffs) return;
    const [width, height] = [512, 320];
    const texture = (this.puffs = gl.createTexture());
    const bind = () => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    };
    bind();
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 7, gl.RGBA8, width, height, 3);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    for (const i of [0, 1, 2]) {
      loadPicture(`${this.assets}/puffs/${i}.webp`).then((image) => {
        const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        if (this.gl !== gl || !pen || gl.isContextLost()) return;
        pen.canvas.width = width;
        pen.canvas.height = height;
        pen.drawImage(image, 0, 0, width, height);
        bind();
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, width, height, 1, gl.RGBA, gl.UNSIGNED_BYTE, pen.getImageData(0, 0, width, height).data);
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
        this.map?.triggerRepaint();
      }, () => undefined);
    }
  }

  render(_gl: WebGLRenderingContext | WebGL2RenderingContext, args: CustomRenderMethodInput) {
    const { map, gl, programs, buffers, rides } = this;
    if (!map || !gl || !programs || !buffers || !rides.size) return;
    const canvas = map.getCanvas();
    this.size = { width: canvas.clientWidth || 1, height: canvas.clientHeight || 1 };
    const center = map.getCenter();
    this.perPixel = (EARTH_AROUND * Math.cos(center.lat * RAD)) / (512 * 2 ** map.getZoom());
    this.tilt = { pitch: map.getPitch(), bearing: map.getBearing() };
    this.space.set(args, center, this.size.height);
    rides.frame(this.perPixel, this.calm, (ride, { lon, lat }) => this.grown(ride, this.space.at(lon, lat, 0)));
    const clock = performance.now();
    const step = Math.min(200, clock - this.last);
    this.last = clock;

    const scene = rides.scene;
    const now = rides.now();
    const sun = scene ? sunAt(scene.lon, scene.lat, now) : { azimuth: 140, height: this.night ? -20 : 42 };
    const weather = skyAt(scene?.traveller.weather, now);
    const above = scene ? aboveClouds(scene) : 0;
    const light = sceneLight(sun.height, weather, above);
    // La nuit, la lune éclaire d'en haut ; un soleil rasant garde un peu de hauteur, sinon tout serait noir.
    const lamp = sun.height > -3 ? { azimuth: sun.azimuth, height: Math.max(9, sun.height) } : { azimuth: (sun.azimuth + 150) % 360, height: 48 };
    const toLamp = towards(lamp);

    gl.disable(gl.CULL_FACE);
    gl.disable(gl.STENCIL_TEST);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    this.sprites.clear();
    this.ribbons.clear();
    if (scene) this.air(0, scene, light, sun, weather);
    for (const ride of rides.list) if (!ride.traveller.small || ride.traveller.picked) this.path(ride, ride === scene);
    this.drawRibbons(false);
    if (scene) this.air(1, scene, light, sun, weather);
    if (scene?.traveller.kind === 'plane') {
      this.loadPuffs();
      const pace = scene.moving ? 1 : 0;
      if (!this.calm) this.flow += (Math.max(BREEZE, (this.speedOf(scene, now) / this.perPixel) * 1.1) * pace * step) / 1000;
    }
    this.drawShadows(lamp, light);
    const low = scene?.traveller.kind === 'plane' && above < 0.5;
    if (scene?.traveller.kind === 'plane' && !low) this.clouds(scene, light, weather);
    for (const ride of rides.list) if (ride.traveller.kind === 'boat') this.wake(ride, light);
    this.drawRibbons(false);
    this.drawSprites();

    this.drawRides(toLamp, light);

    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    for (const ride of rides.list) if (ride.traveller.kind === 'plane' && !ride.traveller.small) this.trail(ride, light);
    this.drawRibbons(false);
    for (const ride of rides.list) if (!ride.traveller.small) this.lamps(ride, light, clock);
    this.drawRibbons(true);
    // Un feu de l'autre côté du véhicule reste caché par lui.
    gl.enable(gl.DEPTH_TEST);
    this.drawSprites();
    gl.disable(gl.DEPTH_TEST);
    if (scene && low) {
      this.clouds(scene, light, weather);
      this.drawSprites();
    }
    if (scene) this.fall(weather, above, light, clock);
    gl.bindVertexArray(null);
  }

  // -------------------------------------------------------------------------
  // Où et comment
  // -------------------------------------------------------------------------

  private speedOf({ track }: Ride, now: number): number {
    const speed = this.rides.clock?.speed ?? 1;
    return ((track.distanceAt(now + 2000) - track.distanceAt(now - 2000)) / 4) * speed;
  }

  private floor(lon: number, lat: number): number {
    return this.ground?.(lon, lat) ?? 0;
  }

  /** Plus il est loin, plus il est petit, mais jamais autant qu'en vrai. */
  private grown({ alpha, traveller: { small } }: Ride, { away }: Base): number {
    return Math.max(0.6, away) ** (small ? 1 : 0.45) * (0.4 + 0.6 * alpha);
  }

  /** `car` : une voiture d'un train raconté ; sa motrice d'office. */
  private pose(ride: Ride, car: Car | undefined = ride.cars[0]): Pose {
    const { track, size, distance } = ride;
    const { kind, small, picked } = ride.traveller;
    const place = car ? { lon: car.lon, lat: car.lat, metres: 0 } : track.placeAt(distance);
    const lift = this.rides.liftOf(ride, place.metres, this.perPixel);
    // Une voiture s'appuie sur ses deux attelages : la suivante part de la même hauteur.
    const [front, back] = car ? [car.front, car.back].map(({ lon, lat }) => this.floor(lon, lat)) : [0, 0];
    const base = this.space.at(place.lon, place.lat, lift + (car ? (front + back) / 2 : this.floor(place.lon, place.lat)));
    const lean = small ? (LEAN[kind] ?? 0) - this.tilt.pitch : 0;
    // Les voitures d'un train ont toutes la taille calculée pour lui.
    const drawn = car ? size : size * this.grown(ride, base);
    const heading = ((car?.heading ?? track.headingAt(distance, small && kind === 'train' ? drawn * 2 : drawn)) + (car?.turned ? 180 : 0)) * RAD;
    let climb = car ? Math.atan2(car.turned ? back - front : front - back, distanceBetween(car.front, car.back) || 1) : 0;
    let roll = 0;
    if (track.top > 0) {
      const [before, after] = [-1, 1].map((side) => this.rides.liftOf(ride, track.placeAt(distance + side * drawn * 0.5).metres, this.perPixel));
      climb = Math.max(-0.2, Math.min(0.26, ((after - before) / drawn) * 0.4));
      if (!this.calm && !small) roll = Math.sin(performance.now() / 2600) * 0.045 + Math.sin(performance.now() / 1130) * 0.016;
    } else if (kind === 'boat' && !this.calm) {
      roll = Math.sin(performance.now() / 1300) * 0.035;
      climb = Math.sin(performance.now() / 1700 + 1) * 0.022;
    }
    const flat: Vec3 = [Math.sin(heading), Math.cos(heading), 0];
    const side: Vec3 = [Math.cos(heading), -Math.sin(heading), 0];
    const ahead: Vec3 = [flat[0] * Math.cos(climb), flat[1] * Math.cos(climb), Math.sin(climb)];
    const top: Vec3 = [-flat[0] * Math.sin(climb), -flat[1] * Math.sin(climb), Math.cos(climb)];
    const [c, s] = [Math.cos(roll), Math.sin(roll)];
    const drawnAt = lean > 0 ? leaned(base, lean, this.tilt.bearing) : base;
    return {
      base: picked ? closer(drawnAt) : drawnAt,
      ground: base,
      ahead,
      right: [side[0] * c - top[0] * s, side[1] * c - top[1] * s, side[2] * c - top[2] * s],
      up: [top[0] * c + side[0] * s, top[1] * c + side[1] * s, top[2] * c + side[2] * s],
      size: drawn,
    };
  }

  // -------------------------------------------------------------------------
  // Le chemin, la traînée, le sillage
  // -------------------------------------------------------------------------

  private path(ride: Ride, scene: boolean) {
    const { track, distance, color, alpha } = ride;
    const { perPixel } = this;
    // Un pas qui ne change que d'un zoom à l'autre : les tirets restent collés à la Terre.
    let step = 2 ** Math.round(Math.log2(DASH * perPixel));
    if (!scene) while (track.length / step > DASHES * 2) step *= 2;
    const from = scene ? Math.max(0, Math.floor((distance - DASHES * step) / step)) : 0;
    const to = scene ? Math.min(Math.ceil(track.length / step), Math.ceil((distance + DASHES * step) / step)) : Math.ceil(track.length / step);
    const wide = scene ? 4 : 3;
    const edge: Tint = this.night ? [0.03, 0.06, 0.14] : [1, 1, 1];
    const spot = (at: number) => {
      const place = track.placeAt(Math.min(track.length, at));
      return this.space.at(place.lon, place.lat, this.rides.liftOf(ride, place.metres, perPixel) + this.floor(place.lon, place.lat));
    };
    const line = (a: Base, b: Base, tint: Tint, strength: number, width: number, long: number) => {
      const [fa, fb] = [this.fade(a), this.fade(b)];
      if (fa <= 0 && fb <= 0) return;
      this.ribbon(a, b, tint, strength * fa * alpha, tint, strength * fb * alpha, width * a.away ** -0.6, width * b.away ** -0.6, 0, long);
    };
    const drawn: [Base, Base, boolean][] = [];
    let before = spot(from * step);
    for (let i = from; i < to; i++) {
      const [start, end] = [i * step, Math.min(track.length, (i + 1) * step)];
      const after = spot(end);
      if (end <= distance) drawn.push([before, after, true]);
      else if (start < distance) {
        const here = spot(distance);
        drawn.push([before, here, true]);
        if (i % 2 === 0) drawn.push([here, after, false]);
      } else if (i % 2 === 0) drawn.push([before, after, false]);
      before = after;
    }
    for (const [a, b, done] of drawn) line(a, b, edge, done ? 0.8 : 0.55, wide + 2.6, 1);
    for (const [a, b, done] of drawn) line(a, b, color, done ? 1 : 0.85, done ? wide : wide - 0.8, 1);
  }

  /** De plus en plus pâle au loin ; rien derrière nous ni derrière la Terre. */
  private fade(base: Base): number {
    return base.away < 0.05 ? 0 : base.front * (1 - smooth(2.6, 5.5, base.away));
  }

  private ribbon(a: Base, b: Base, tintA: Tint, alphaA: number, tintB: Tint, alphaB: number, wideA: number, wideB: number, soft: number, long: number) {
    // Un trait qui passe derrière nous se retournerait en travers de l'écran.
    if (Math.min(a.away, b.away) < 0.12) return;
    const [p, q] = [a.axes, b.axes];
    this.ribbons.push(p[12], p[13], p[14], p[15], q[12], q[13], q[14], q[15], ...tintA, alphaA, ...tintB, alphaB, wideA, wideB, soft, long);
  }

  /** Traînée blanche de l'avion : elle suit son chemin et s'élargit derrière lui. */
  private trail(ride: Ride, light: SceneLight) {
    const high = smooth(0.25, 0.75, ride.track.top > 0 ? ride.metres / ride.track.top : 0);
    if (!ride.moving || high <= 0) return;
    const scene = ride.traveller.id === this.rides.sceneId;
    const pose = this.pose(ride);
    const wings = pose.size * 0.215;
    const steps = scene ? 12 : 7;
    const reach = pose.size * (scene ? 2.1 : 1.5);
    const tint = light.cloud.map((v) => 0.35 + 0.65 * v) as Tint;
    for (const side of [-1, 1]) {
      let before: Base | null = null;
      for (let i = 0; i <= steps; i++) {
        const back = pose.size * 0.2 + (reach * i) / steps;
        const place = ride.track.placeAt(ride.distance - back);
        const heading = ride.heading * RAD;
        const spot = shifted(place, Math.cos(heading) * wings * side, -Math.sin(heading) * wings * side);
        const base = this.space.at(spot.lon, spot.lat, this.rides.liftOf(ride, place.metres, this.perPixel) - pose.size * 0.05);
        if (before) {
          const t = (i - 1) / steps;
          const u = i / steps;
          const strength = (at: number) => 0.72 * (1 - at) ** 1.3 * smooth(0, 0.12, at + 0.04) * high * ride.alpha * base.front;
          const wide = (at: number) => (pose.size / this.perPixel) * (0.035 + 0.075 * at);
          this.ribbon(before, base, tint, strength(t), tint, strength(u), wide(t), wide(u), 1, 0);
        }
        before = base;
      }
    }
  }

  /** L'écume derrière un bateau, en V. */
  private wake(ride: Ride, light: SceneLight) {
    if (!ride.moving) return;
    const pose = this.pose(ride);
    const heading = ride.heading * RAD;
    const tint = this.lights.foam.map((v, i) => v * (0.4 + 0.6 * light.cloud[i])) as Tint;
    for (const [open, wide, long] of [[-0.42, 0.1, 1.5], [0.42, 0.1, 1.5], [0, 0.32, 1.1]]) {
      let before: Base | null = null;
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        // Les deux côtés partent de l'étrave, le milieu part de l'arrière.
        const back = pose.size * (open ? -0.3 + long * t : 0.42 + long * t);
        const aside = pose.size * (open ? Math.sign(open) * 0.1 + open * t : 0);
        const place = ride.track.placeAt(ride.distance - back);
        const spot = shifted(place, Math.cos(heading) * aside, -Math.sin(heading) * aside);
        const base = this.space.at(spot.lon, spot.lat, 0);
        if (before) {
          const strength = (at: number) => (open ? 0.75 : 0.6) * (1 - at) ** 1.4 * ride.alpha * base.front;
          const width = (at: number) => (pose.size / this.perPixel) * wide * (0.5 + at);
          this.ribbon(before, base, tint, strength(t - 1 / 8), tint, strength(t), width(t - 1 / 8), width(t), 1, 0);
        }
        before = base;
      }
    }
  }

  // -------------------------------------------------------------------------
  // Nuages et feux
  // -------------------------------------------------------------------------

  private clouds(ride: Ride, light: SceneLight, { clouds, rain }: { clouds: number; rain: number }) {
    const { perPixel } = this;
    const heading = ride.heading * RAD;
    const span = FIELD.ahead + FIELD.behind;
    const cover = clamp01(Math.max(clouds, rain));
    const lift = this.rides.liftOf(ride, ride.track.top * 0.34, perPixel);
    const seen: { away: number; values: number[] }[] = [];
    for (let i = 0; i < CLOUDS; i++) {
      const rank = i / CLOUDS;
      const strength = smooth(rank - 0.04, rank + 0.1, 0.1 + 0.95 * cover);
      if (strength <= 0) continue;
      const spin = noise(i + 0.5);
      const ahead = FIELD.ahead - ((((noise(i) * span + this.flow * (0.85 + 0.3 * spin)) % span) + span) % span);
      const aside = (noise(i + 100) * 2 - 1) * FIELD.side;
      const spot = shifted(ride, (Math.sin(heading) * ahead + Math.cos(heading) * aside) * perPixel, (Math.cos(heading) * ahead - Math.sin(heading) * aside) * perPixel);
      const base = this.space.at(spot.lon, spot.lat, lift * (0.75 + 0.5 * spin));
      const ends = smooth(0, 200, FIELD.ahead - ahead) * smooth(0, 160, ahead + FIELD.behind);
      const alpha = strength * ends * this.fade(base) * (0.5 + 0.42 * cover) * ride.alpha * smooth(0.28, 0.5, base.away);
      if (alpha <= 0.01) continue;
      const wide = (74 + 130 * noise(i + 200) * (0.55 + 0.75 * cover)) / Math.max(0.35, base.away);
      seen.push({ away: base.away, values: [base.axes[12], base.axes[13], base.axes[14], base.axes[15], wide, wide * 0.5, (spin - 0.5) * 0.3, i % 3, ...light.cloud, alpha] });
    }
    // Du plus loin au plus proche.
    for (const { values } of seen.sort((a, b) => b.away - a.away)) this.sprites.push(...values);
  }

  private lamps(ride: Ride, light: SceneLight, clock: number) {
    if (light.lit <= 0.02) return;
    const { kind } = ride.traveller;
    const pose = this.pose(ride);
    if (pose.base.front <= 0) return;
    const scene = ride.traveller.id === this.rides.sceneId;
    // Phares d'atterrissage : seulement près du sol, et tant qu'il roule ou vole.
    const near = kind === 'plane' && ride.moving ? 1 - smooth(0.1, 0.35, ride.track.top > 0 ? ride.metres / ride.track.top : 0) : 0;
    const beat = this.calm ? 0.6 : Math.max(0, 1 - ((clock % 1500) / 1500) * 5);
    for (const { at, color, size, blink, low } of LAMPS[kind]) {
      const strength = light.lit * ride.alpha * pose.base.front * (blink ? beat : 1) * (low ? near : 1);
      if (strength <= 0.01) continue;
      const p = pointOf(pose, [at[0] + 0.05 * dot(pose.base.eye, pose.ahead), at[1] + 0.05 * dot(pose.base.eye, pose.right), at[2] + 0.05 * dot(pose.base.eye, pose.up)]);
      const wide = (pose.size / this.perPixel / Math.max(0.3, pose.base.away)) * size * (0.55 + 0.45 * light.lit);
      this.sprites.push(...p, wide, wide, 0, GLOW, ...this.lights[color], strength);
    }
    // Les phares éclairent la route devant.
    if (kind === 'plane' || kind === 'boat' || !scene) return;
    const heading = ride.heading * RAD;
    const wide = pose.size / this.perPixel;
    const beam = 0.46 * light.lit ** 2 * ride.alpha;
    const end = kind === 'train' ? 2.2 : 1.8;
    for (const side of kind === 'train' ? [0] : [-1, 1]) {
      // La lumière naît au pied du véhicule, s'élargit et se perd.
      const steps = [[0.5, 0.06, 0], [0.72, 0.2, 1], [1.15, 0.38, 0.6], [end, 0.72, 0]].map(([far, open, strength]) => {
        const aside = side * (0.13 + far * 0.05) * pose.size;
        const spot = shifted(ride, Math.sin(heading) * far * pose.size + Math.cos(heading) * aside, Math.cos(heading) * far * pose.size - Math.sin(heading) * aside);
        return { base: this.space.at(spot.lon, spot.lat, this.floor(spot.lon, spot.lat)), open, strength };
      });
      for (let i = 1; i < steps.length; i++) {
        const [a, b] = [steps[i - 1], steps[i]];
        this.ribbon(a.base, b.base, this.lights.front, beam * a.strength, this.lights.front, beam * b.strength, wide * a.open, wide * b.open, 1, 0);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Dessin
  // -------------------------------------------------------------------------

  private useProgram(program: Program): Program {
    this.gl!.useProgram(program.program);
    return program;
  }

  private drawSprites() {
    const { gl, sprites } = this;
    if (!gl || !sprites.size) return;
    const { at } = this.useProgram(this.programs!.sprite);
    gl.uniform2f(at('u_screen'), this.size.width, this.size.height);
    gl.uniform1i(at('u_puffs'), 0);
    this.loadPuffs();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.puffs);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.vaos!.sprite);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers!.sprites);
    gl.bufferData(gl.ARRAY_BUFFER, sprites.used, gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sprites.count);
    sprites.clear();
  }

  /** `glowing` : de la lumière, qui s'ajoute à ce qui est derrière. */
  private drawRibbons(glowing: boolean) {
    const { gl, ribbons } = this;
    if (!gl || !ribbons.size) return;
    const { at } = this.useProgram(this.programs!.ribbon);
    gl.uniform2f(at('u_screen'), this.size.width, this.size.height);
    gl.blendFunc(gl.ONE, glowing ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.vaos!.ribbon);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers!.ribbons);
    gl.bufferData(gl.ARRAY_BUFFER, ribbons.used, gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ribbons.count);
    ribbons.clear();
  }

  /** Range tous les véhicules d'une sorte, puis les dessine. */
  private drawKinds(stamp: (ride: Ride, pose: Pose, back: boolean, alpha: number) => void) {
    const { gl, rides, stamps } = this;
    if (!gl) return;
    const kinds = new Set(rides.list.map((ride) => ride.traveller.kind));
    for (const kind of kinds) {
      const model = this.model(kind);
      if (!model) continue;
      const { at } = this.programs!.ride;
      gl.uniform1f(at('u_reach'), model.reach);
      const plate = this.plates.get(kind);
      gl.uniform4fv(at('u_plateAt'), plate ? PLATES[kind].at : [0, 0, 0, 0]);
      gl.uniform1i(at('u_plate'), 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, plate?.texture ?? null);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, model.image);
      gl.bindVertexArray(model.vao);
      for (const part of Object.keys(model.parts)) {
        for (const fine of [true, false]) {
          stamps.clear();
          for (const ride of rides.list) {
            if (ride.traveller.kind !== kind || (ride.size / this.perPixel >= FINE_FROM) !== fine) continue;
            const { small } = ride.traveller;
            for (const [rank, car] of (ride.cars.length ? ride.cars : ALONE).entries()) {
              if ((car?.part ?? 'body') !== part) continue;
              const pose = this.pose(ride, car);
              if (pose.base.front <= 0) continue;
              if (kind === 'train' && small) for (const turned of SMALL_TRAIN) stamp(ride, half(pose, turned), turned, 1);
              else stamp(ride, pose, car?.turned ?? false, rank ? ride.whole : 1);
            }
          }
          if (!stamps.size) continue;
          gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers!.stamps);
          gl.bufferData(gl.ARRAY_BUFFER, stamps.used, gl.DYNAMIC_DRAW);
          const [first, count] = model.parts[part][fine ? 'fine' : 'rough'];
          gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, first * 2, stamps.count);
        }
      }
    }
  }

  private drawRides(toLamp: Vec3, light: SceneLight) {
    const { gl } = this;
    if (!gl) return;
    gl.depthMask(true);
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const { at } = this.useProgram(this.programs!.ride);
    gl.uniform1i(at('u_image'), 0);
    gl.uniform4f(at('u_shadow'), 0, 0, 0, 0);
    gl.uniform3fv(at('u_sun'), light.sun);
    gl.uniform3fv(at('u_sky'), light.sky);
    gl.uniform3fv(at('u_ground'), light.ground);
    gl.uniform2f(at('u_lit'), light.lit, light.lit);
    this.drawKinds((ride, pose, back, alpha) => {
      const { base, ahead, right, up, size } = pose;
      const wide = size * widthOf(ride);
      this.stamps.push(...column(base, ahead, size), ...column(base, right, wide), ...column(base, up, wide), ...base.axes.subarray(12, 16));
      this.stamps.push(dot(toLamp, ahead), dot(toLamp, right), dot(toLamp, up), back ? 1 : 0);
      this.stamps.push(dot(base.eye, ahead), dot(base.eye, right), dot(base.eye, up), ride.alpha * base.front * alpha);
      // Sur le radar, ce sont les vrais trains et avions de compagnies : jamais notre nom dessus.
      this.stamps.push(...(ride.paint ?? UNPAINTED), ride.paint ? 1 : ride.traveller.small ? -1 : 0);
    });
  }

  /** L'ombre : le véhicule écrasé au sol, à l'opposé de la lumière. Chaque point de l'image ne s'assombrit qu'une fois. */
  private drawShadows(lamp: { azimuth: number; height: number }, light: SceneLight) {
    const { gl } = this;
    if (!gl) return;
    const slant = Math.min(1.7, 1 / Math.tan(Math.max(16, lamp.height) * RAD));
    const cast: Vec3 = [-Math.sin(lamp.azimuth * RAD) * slant, -Math.cos(lamp.azimuth * RAD) * slant, 0];
    gl.enable(gl.STENCIL_TEST);
    gl.stencilMask(255);
    gl.clearStencil(0);
    gl.clear(gl.STENCIL_BUFFER_BIT);
    gl.stencilFunc(gl.EQUAL, 0, 255);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const { at } = this.useProgram(this.programs!.ride);
    gl.uniform4f(at('u_shadow'), 0.02, 0.05, 0.13, 0.36 * (1 - 0.55 * light.cover) * (1 - 0.35 * light.lit));
    this.drawKinds((ride, pose, _back, alpha) => {
      const flying = ride.track.top > 0;
      if (ride.traveller.small && flying) return;
      const { ahead, right, up, size } = pose;
      const wide = size * widthOf(ride);
      const far = Math.min(1.1, slant) * ride.lift;
      const spot = shifted(ride, -Math.sin(lamp.azimuth * RAD) * far, -Math.cos(lamp.azimuth * RAD) * far);
      const ground = flying ? this.space.at(spot.lon, spot.lat, this.floor(spot.lon, spot.lat)) : pose.ground;
      // En vol, seulement la silhouette vue du dessus ; au sol, l'ombre s'allonge avec le soleil.
      const lean = flying ? 0.25 : 1;
      const squash = (v: Vec3): Vec3 => [v[0] + cast[0] * v[2] * lean, v[1] + cast[1] * v[2] * lean, 0];
      this.stamps.push(...column(ground, squash(ahead), size), ...column(ground, squash(right), wide), ...column(ground, squash(up), wide), ...ground.axes.subarray(12, 16));
      // Plus il vole haut, plus son ombre est pâle.
      this.stamps.push(0, 0, 1, 0, 0, 0, 1, ride.alpha * alpha * ground.front * (flying || ride.traveller.small ? 0.62 : 1), 0, 0, 0, 0);
    });
    gl.disable(gl.STENCIL_TEST);
  }

  /** `pass` : 0 = le ciel là où il n'y a rien, 1 = l'air entre nous et le sol. */
  private air(pass: 0 | 1, ride: Ride, light: SceneLight, sun: { azimuth: number; height: number }, weather: { clouds: number; fog: number; rain: number; snow: number }) {
    const { gl, space } = this;
    if (!gl) return;
    const rays = space.rays();
    const way = space.outward(towards(sun), ride.lon, ride.lat);
    const above = aboveClouds(ride);
    const { at } = this.useProgram(this.programs!.air);
    gl.uniform1i(at('u_pass'), pass);
    gl.uniform1f(at('u_round'), rays.round ? 1 : 0);
    gl.uniform3fv(at('u_eye'), rays.eye);
    gl.uniform1f(at('u_reach'), rays.reach);
    const scale = 1 / Math.hypot(...rays.middle);
    for (const [name, ray] of [['u_middle', rays.middle], ['u_right', rays.right], ['u_top', rays.up]] as const) gl.uniform3f(at(name), ray[0] * scale, ray[1] * scale, ray[2] * scale);
    gl.uniform3fv(at('u_sunWay'), unit(way));
    gl.uniform1f(at('u_sunHeight'), sun.height);
    gl.uniform3fv(at('u_zenith'), light.zenith);
    gl.uniform3fv(at('u_halfway'), light.middle);
    gl.uniform3fv(at('u_horizon'), light.horizon);
    gl.uniform3fv(at('u_glow'), light.glow);
    // Vu d'en haut, un ciel couvert est une mer de nuages qui cache le sol.
    const sea = smooth(0.55, 1, Math.max(weather.clouds, weather.rain)) * above * 0.5;
    const veil = sea > light.veiled ? light.cloud : light.veil;
    gl.uniform4f(at('u_veil'), veil[0], veil[1], veil[2], Math.max(sea, light.veiled));
    gl.uniform1f(at('u_stars'), light.stars);
    gl.uniform2f(at('u_air'), clamp01(weather.fog + weather.snow * 0.45 + weather.rain * 0.3) * (1 - above), light.cover);
    gl.uniform1f(at('u_pixel'), 1 / this.size.height);
    if (pass) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
    gl.bindVertexArray(this.vaos!.full);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private fall({ rain, snow, storm }: { rain: number; snow: number; storm: number }, above: number, light: SceneLight, clock: number) {
    const { gl } = this;
    const [wet, white] = [rain, snow].map((v) => (v > 0.03 ? clamp01(0.25 + v) * (1 - above) : 0));
    const since = clock % STORM.every;
    const flash = !this.calm && storm > 0.2 && since < STORM.length ? 0.32 * storm * (1 - since / STORM.length) ** 2 : 0;
    if (!gl || (wet <= 0 && white <= 0 && flash <= 0)) return;
    const { at } = this.useProgram(this.programs!.fall);
    gl.uniform2f(at('u_fall'), wet, white);
    gl.uniform2f(at('u_size'), this.size.width, this.size.height);
    gl.uniform1f(at('u_time'), this.calm ? 0 : (clock / 1000) % 600);
    const lit = (hex: string) => rgb(hex).map((v, i) => v * (0.45 + 0.55 * light.cloud[i])) as Tint;
    gl.uniform3fv(at('u_rain'), lit(roughSky.rain));
    gl.uniform3fv(at('u_snow'), lit(roughSky.snow));
    gl.uniform1f(at('u_flash'), flash);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.vaos!.full);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

/** Une direction du ciel : est, nord, haut. */
function towards({ azimuth, height }: { azimuth: number; height: number }): Vec3 {
  const flat = Math.cos(height * RAD);
  return [Math.sin(azimuth * RAD) * flat, Math.cos(azimuth * RAD) * flat, Math.sin(height * RAD)];
}

/** Un lieu déplacé de quelques mètres vers l'est et le nord. */
function shifted({ lon, lat }: { lon: number; lat: number }, east: number, north: number): { lon: number; lat: number } {
  const degree = EARTH_AROUND / 360;
  return { lon: lon + east / (degree * Math.max(0.05, Math.cos(lat * RAD))), lat: Math.max(-89.9, Math.min(89.9, lat + north / degree)) };
}

/** Une direction du véhicule, longue de `size` mètres, telle que la carte graphique l'attend. */
function column({ axes }: Base, [east, north, up]: Vec3, size: number): number[] {
  return [0, 1, 2, 3].map((i) => (axes[i] * east + axes[4 + i] * north + axes[8 + i] * up) * size);
}

/** Le même repère, dessiné devant tous les autres véhicules, sans bouger à l'écran. */
function closer(base: Base): Base {
  const axes = new Float64Array(base.axes);
  for (let i = 0; i < 4; i++) axes[i * 4 + 2] -= 0.02 * axes[i * 4 + 3];
  return { ...base, axes };
}

/** Une des deux motrices d'un petit train : dos à dos, de part et d'autre de sa place. */
function half(pose: Pose, turned: boolean): Pose {
  const way = turned ? -1 : 1;
  const facing = (v: Vec3): Vec3 => [v[0] * way, v[1] * way, v[2] * way];
  const moved = (base: Base): Base => {
    const axes = new Float64Array(base.axes);
    for (const [i, v] of column(base, pose.ahead, pose.size * 0.49 * way).entries()) axes[12 + i] += v;
    return { ...base, axes };
  };
  return { ...pose, base: moved(pose.base), ground: moved(pose.ground), ahead: facing(pose.ahead), right: facing(pose.right) };
}

/** Combien de fois on l'élargit : un train en miniature ne serait qu'un trait. */
function widthOf({ traveller }: Ride): number {
  return traveller.small && traveller.kind === 'train' ? SMALL_TRAIN_WIDE : 1;
}

/** Un point du modèle (avant, droite, haut), à l'écran. */
function pointOf({ base, ahead, right, up, size }: Pose, [f, r, u]: Vec3): number[] {
  const way: Vec3 = [ahead[0] * f + right[0] * r + up[0] * u, ahead[1] * f + right[1] * r + up[1] * u, ahead[2] * f + right[2] * r + up[2] * u];
  const move = column(base, way, size);
  return move.map((v, i) => v + base.axes[12 + i]);
}

/** Toujours le même hasard pour un même nombre (0 à 1). */
function noise(i: number): number {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}
