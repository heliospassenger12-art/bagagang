/** Une scène entière dans une toile : le véhicule, son décor, le ciel, la météo, l'objectif et la ronde de la caméra. */
import { clamp01, smooth } from '../gl';
import type { VehicleKind } from '../travellers/models';
import { Canvas, readDepths, ShadowCanvas, type Depths, type GL, type Values } from './gfx';
import { Fall } from './fall';
import { Land } from './land';
import { Lens } from './lens';
import { CINEMA_LEVELS, CinemaGovernor, sizeOf, type CinemaLevel } from './levels';
import { lookOf, type Look } from './look';
import { add, flat, heading, lookAt, mix, multiply, RAD, type Mat4, type Vec3 } from './math';
import { LIMITS, openingView, Orbit } from './orbit';
import type { CinemaOptions } from './protocol';
import { Puffs } from './puffs';
import { BODIES, Ride, type Pose } from './ride';
import { Sea } from './sea';
import type { Shot, Textures } from './shot';
import { eyeMatrix, Sky, type CloudShape } from './sky';
import { makeTextures } from './textures';

/** Vitesse du décor (mètres par seconde) : celle que l'œil trouve juste, pas celle du compteur. */
const PACES: Record<VehicleKind, number> = { plane: 95, train: 38, coach: 19, car: 17, boat: 8 };
const FOV = 50 * RAD;
/** Part de la demi-image laissée en plus au-dessus du véhicule. */
const SKY_ROOM = 0.2;
/** Durée de la plongée, en secondes. */
const ARRIVE = 2.4;
/** En mode calme, l'image se pose après quelques passes puis ne bouge plus. */
const CALM_FRAMES = 26;

/** Mélange deux humeurs du ciel, nombre à nombre : changer de temps ne se fait jamais d'un coup. */
function blend<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number') return mix(a, b as number, t) as T;
  if (Array.isArray(a)) return a.map((value, i) => blend(value, (b as unknown[])[i], t)) as T;
  return Object.fromEntries(Object.entries(a as object).map(([name, value]) => [name, blend(value, (b as Record<string, unknown>)[name], t)])) as T;
}

export class Stage {
  readonly orbit: Orbit;
  private readonly gl: GL;
  private readonly depths: Depths;
  private readonly textures: Textures;
  private readonly ride: Ride;
  private readonly puffs: Puffs;
  private readonly lens: Lens;
  private readonly fall: Fall;
  private readonly sea: Sea | null;
  private readonly land: Land | null;
  private shadows: ShadowCanvas;
  private sky: Sky;
  private image: Canvas | null = null;
  private mood: Look;
  private wanted: Look;
  private above: number;
  private speed: number;
  private way = 0;
  private wind = 0;
  private time = 0;
  private frame = 0;
  private quiet = 0;
  private shown = 0;
  /** La plongée : on arrive de plus loin et de plus haut (0 à 1). */
  private arrived = 0;
  private yaw = 0;
  private readonly governor: CinemaGovernor;
  private ready = false;

  constructor(private readonly canvas: HTMLCanvasElement, private options: CinemaOptions, private readonly assets: { folder: string; version: string }, level: number) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    const { scene, calm } = options;
    this.governor = new CinemaGovernor(level);
    this.depths = readDepths(gl);
    this.textures = makeTextures(gl);
    this.wanted = lookOf(scene);
    this.mood = this.wanted;
    this.above = scene.above;
    this.speed = scene.moving && !calm ? PACES[scene.vehicle] : 0;
    this.sky = new Sky(gl, this.depths, this.textures, this.level, scene.vehicle === 'plane');
    this.ride = new Ride(gl, scene.vehicle, this.textures.detail);
    this.puffs = new Puffs(gl, this.textures.detail);
    this.lens = new Lens(gl, this.depths);
    this.fall = new Fall(gl);
    this.sea = scene.vehicle === 'boat' ? new Sea(gl, this.textures) : null;
    this.land = scene.vehicle === 'boat' || scene.vehicle === 'plane' ? null : new Land(gl, this.textures, scene.vehicle);
    this.shadows = new ShadowCanvas(gl, this.level.shadows, 2);
    this.orbit = new Orbit(openingView(scene.vehicle, scene.sun, scene.sunSide), LIMITS[scene.vehicle], calm);
    // On entre au milieu du paysage, jamais au même endroit que le point de départ des calculs.
    this.way = 1290;
  }

  async load() {
    await this.ride.load(this.assets.folder, this.assets.version, this.options.name);
    this.ready = true;
  }

  get level(): CinemaLevel {
    return CINEMA_LEVELS[this.governor.level];
  }

  get levelNumber(): number {
    return this.governor.level;
  }

  get lost(): boolean {
    return this.gl.isContextLost();
  }

  set(options: CinemaOptions) {
    const before = this.options;
    this.options = options;
    this.orbit.calm = options.calm;
    if (JSON.stringify(before.scene) !== JSON.stringify(options.scene)) {
      this.wanted = lookOf(options.scene);
      if (options.calm) this.settleMood();
    }
    this.quiet = 0;
  }

  /** Tout de suite au bon ciel, sans passer par les couleurs d'entre-deux. */
  settleMood() {
    this.mood = this.wanted;
    this.above = this.options.scene.above;
    this.sky.forget();
    this.quiet = 0;
  }

  /** Quelque chose est à redessiner. */
  get busy(): boolean {
    if (!this.ready || this.options.paused) return false;
    return !this.options.calm || this.orbit.moving || this.quiet < CALM_FRAMES;
  }

  resize() {
    const { canvas, gl } = this;
    const box = canvas.getBoundingClientRect();
    const { width, height } = sizeOf(box.width, box.height, window.devicePixelRatio || 1, this.level);
    if (this.image?.width === width && this.image.height === height) return;
    canvas.width = width;
    canvas.height = height;
    this.image?.destroy();
    this.image = new Canvas(gl, this.depths, width, height, { depth: true, samples: Math.min(this.depths.samples, this.level.samples) });
    this.sky.resize(Math.ceil(width * this.level.clouds), Math.ceil(height * this.level.clouds));
    this.lens.resize(width, height);
    this.land?.resize(this.depths, width, height);
    this.sea?.resize(this.depths, width, height);
    this.quiet = 0;
  }

  /** Une marche plus bas : l'image, les nuages et les ombres sont refaits plus légers. */
  private lighten() {
    this.sky.destroy();
    this.shadows.destroy();
    this.sky = new Sky(this.gl, this.depths, this.textures, this.level, this.options.scene.vehicle === 'plane');
    this.shadows = new ShadowCanvas(this.gl, this.level.shadows, 2);
    this.image?.destroy();
    this.image = null;
    this.resize();
  }

  private poses(at: Vec3, yaw: number): Pose[] {
    const { vehicle } = this.options.scene;
    const t = this.time;
    const one = { part: 'body', turned: false };
    if (vehicle === 'plane') {
      const rough = 1 + this.mood.fall[0] * 1.6 + (1 - this.above) * 0.6;
      return [{ ...one, at: [at[0], at[1] + (Math.sin(t * 0.7) * 0.32 + Math.sin(t * 1.9) * 0.07 * rough) * 1.4, at[2]], yaw, pitch: (1.6 + Math.sin(t * 0.52 + 1) * 0.5 * rough) * RAD, roll: (Math.sin(t * 0.31) * 3.4 + Math.sin(t * 1.3) * 0.45 * rough) * RAD }];
    }
    if (this.sea) return [{ ...one, ...this.sea.afloat(at, yaw, t) }];
    return this.land!.poses(this.way, t, this.speed);
  }

  private clouds(eye: Vec3, at: Vec3): CloudShape {
    const { mood } = this;
    const meet = Math.hypot(eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]);
    if (this.options.scene.vehicle === 'plane') {
      // Dans la couche, les sommets montent au-dessus de l'avion ; au-dessus, il la survole.
      const deep = 1 - this.above;
      return { sea: true, slab: [mix(-1050, -620, deep), mix(-310, -40, deep), mix(0.62, 1, mood.cover), 0.05 * mood.thick], puff: [1050, 1, mix(270, 380, deep)], reach: 15000, meet, shade: this.ride.size * mood.shadow };
    }
    return { sea: false, slab: [1150, 3900, mood.cover, 0.0042 * mood.thick], puff: [5200, 1, 0], reach: 34000, meet: 1e6, shade: 0 };
  }

  /** `now` en millisecondes. Rend faux si rien n'a été dessiné. */
  draw(now: number, last: number): boolean {
    const { gl, options, ride, orbit } = this;
    if (!this.image || !this.busy) return false;
    const { calm, scene } = options;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    if (orbit.moving && calm) this.quiet = 0;
    orbit.step(dt);
    const run = calm ? 0 : dt;
    this.frame++;
    this.quiet++;
    this.time += run;
    this.speed = mix(this.speed, scene.moving && !calm ? PACES[scene.vehicle] : 0, 1 - Math.exp(-run * 0.6));
    this.way += this.speed * run;
    this.wind += run;
    if (this.mood !== this.wanted) {
      const t = calm ? 1 : 1 - Math.exp(-dt * 1.7);
      this.mood = t > 0.98 ? this.wanted : blend(this.mood, this.wanted, t);
      this.above = mix(this.above, scene.above, t);
    }
    const { mood } = this;

    // --- Où est le véhicule, où est l'œil ---------------------------------------
    const body = BODIES[scene.vehicle];
    const spot = this.land?.spot(this.way) ?? { at: [0, 0, 0] as Vec3, yaw: 0, shift: 0 };
    const at: Vec3 = [...spot.at];
    // La caméra suit les virages avec un peu de retard.
    const lag = Math.abs(spot.yaw - this.yaw) > 1 || this.frame === 1 || run === 0 ? 1 : 1 - Math.exp(-dt * 1.6);
    this.yaw = mix(this.yaw, spot.yaw, lag);
    const wide = this.image.width / this.image.height;
    const tall = Math.tan(FOV / 2);
    const open = Math.min(tall * wide, tall * (1 - options.bottom) * 0.82);
    this.arrived = calm ? 1 : Math.min(1, this.arrived + dt / ARRIVE);
    const dive = Math.pow(1 - this.arrived, 3);
    const away = ((body.size * body.span) / 2 / open) * orbit.zoom * (1 + dive * 1.5);
    const target: Vec3 = [at[0], at[1] + body.size * body.middle, at[2]];
    if (this.land) target[0] -= Math.cos(spot.yaw) * body.size * this.land.back;
    if (this.land) target[2] -= Math.sin(spot.yaw) * body.size * this.land.back;
    let place = add(target, heading(orbit.yaw - dive * 26 + this.yaw / RAD, orbit.pitch + dive * (this.sky.sea ? 14 : 20)), away);
    if (!calm && scene.moving) {
      // Une caméra tenue à la main, à peine.
      const k = body.size * 0.0016;
      place = add(place, [Math.sin(this.time * 1.7) * k, Math.sin(this.time * 2.3 + 1) * k, Math.sin(this.time * 1.9 + 2) * k]);
    }
    const floor = this.land?.heightAt(place[0], place[2]) ?? (this.sea ? 0 : -Infinity);
    place[1] = Math.max(place[1], floor + body.size * 0.11);
    const eye = lookAt(place, target);
    // Le véhicule un peu sous le milieu : la place est au ciel. La fiche du bas le remonte.
    const lift = options.bottom - SKY_ROOM;
    const look = eyeMatrix(eye.view, FOV, wide, Math.max(0.1, away * 0.06), 60000, lift);

    ride.setPoses(this.poses(at, spot.yaw));

    // --- Les ombres ---------------------------------------------------------------
    const lightWay: Vec3 = mood.light[1] < 0.12 && !this.ride.kind.startsWith('p') ? heading(Math.atan2(mood.light[2], mood.light[0]) / RAD, 7) : mood.light;
    const shade = (half: number, center: Vec3): Mat4 => multiply(flat(half, 1, half * 14), lookAt(add(center, lightWay, half * 7), center, Math.abs(lightWay[1]) > 0.98 ? [1, 0, 0] : [0, 1, 0]).view);
    const near = shade(body.size * (scene.vehicle === 'train' ? 1.7 : 0.82), target);
    const wider = shade(this.land ? Math.max(46, body.size * 3.4) : body.size * 2, target);
    if (mood.shadow > 0.02) {
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(2.2, 4);
      this.shadows.open();
      this.shadows.tile(0);
      ride.drawShadow(near);
      this.shadows.tile(1);
      ride.drawShadow(wider);
      this.land?.drawShadow(wider, eye, at, body.size, this.time, this.level);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }

    // --- Ce que tout le monde partage -----------------------------------------------
    const half = tall * wide;
    const flash = calm ? 0 : mood.storm * this.flash();
    const common: Values = {
      u_ahead: add(eye.ahead, eye.up, -lift * tall),
      u_side: [eye.right[0] * half, eye.right[1] * half, eye.right[2] * half],
      u_over: [eye.up[0] * tall, eye.up[1] * tall, eye.up[2] * tall],
      u_deep: 0,
      u_eye: eye.at,
      u_zenith: mood.zenith,
      u_middle: mood.middle,
      u_horizon: mood.horizon,
      u_glow: mood.glow,
      u_sunWay: mood.sunWay,
      u_air: mood.air,
      u_disc: mood.disc,
      u_moonWay: mood.moonWay,
      u_moon: mood.moon,
      u_light: mood.light,
      u_lightColor: mood.lightColor,
      u_deepColor: mood.deep,
      u_highColor: mood.high,
      u_flash: flash,
      u_haze: mood.haze,
      u_time: this.time,
      u_veil: [mood.veil, this.wind * 0.0009, 0.3],
      u_pixel: (2 * tall) / this.image.height,
      u_floor: [...(this.land ? this.land.floor(mood) : mood.floor), scene.vehicle === 'plane' ? 0 : 1],
      u_shadows: this.shadows.picture,
      u_shade0: near,
      u_shade1: wider,
      u_shadow: mood.shadow > 0.02 ? mood.shadow : 0,
      u_snowColor: [0.86, 0.9, 0.96],
    };
    const shot: Shot = { eye, look, mood, level: this.level, common, time: this.time, dt: run, frame: this.frame, way: this.way, speed: this.speed, at, yaw: spot.yaw, size: body.size, width: this.image.width, height: this.image.height };

    const drift: Vec3 = this.land ? [spot.shift + this.wind * 9, 0, this.wind * 4] : [this.way * (this.sea ? 1 : 1) + this.wind * 6, -this.wind * (this.sea ? 0 : 1.1), this.wind * 5];
    const keep = calm ? Math.min(0.94, 1 - 1 / (this.quiet + 1)) : 0.88;
    this.sky.prepare(shot, this.clouds(eye.at, target), drift, keep);
    common.u_around = this.sky.reflections;

    // --- Le dessin --------------------------------------------------------------------
    if (this.level.mirror) {
      this.sea?.reflect(shot, ride);
      this.land?.reflect(shot, ride);
    }
    this.image.open();
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.sky.drawBack(shot);
    gl.depthFunc(gl.LEQUAL);
    this.land?.draw(shot, ride);
    ride.draw(shot);
    this.sea?.draw(shot);
    if (scene.vehicle === 'plane') this.sky.drawFront(shot);
    this.breath(shot);
    ride.shine(shot, this.puffs);
    this.puffs.draw(shot);
    const flow = this.land ? { fast: 0, way: 0 } : { fast: this.speed, way: this.way };
    const ground = scene.vehicle === 'plane' ? null : this.land ? this.land.wetPlace(shot) : { at: [0, 0.1, 0] as Vec3, along: body.size * 2.4, across: body.size * 2.4 };
    this.fall.draw(shot, flow, ground, this.land?.light(shot, ride) ?? null);
    this.image.close();
    this.shown = Math.min(1, this.shown + (calm ? 1 : dt * 1.8));
    this.lens.finish(shot, this.image.picture, this.canvas, smooth(0, 1, this.shown));
    if (!calm && this.governor.frame(now)) this.lighten();
    return true;
  }

  /** Orage : une lueur douce au fond des nuages, de loin en loin. Jamais de clignotement. */
  private flash(): number {
    const t = this.time % 11;
    return 0.8 * smooth(0, 0.35, t) * (1 - smooth(0.35, 1.7, t)) + 0.5 * smooth(6.1, 6.6, t) * (1 - smooth(6.6, 8, t));
  }

  /** Traînées de l'avion, fumée du bateau, embruns et poudreuse soulevés par les roues. */
  private breath(shot: Shot) {
    const { ride, puffs } = this;
    const { mood, size, time, speed } = shot;
    if (ride.kind !== 'plane') {
      this.sea?.breath(shot, ride, puffs);
      this.land?.breath(shot, ride, puffs);
      return;
    }
    const lit = add(mood.high, mood.lightColor, 0.42);
    const force = clamp01(speed / 60) * 0.32 * mix(0.35, 1, this.above);
    for (const side of [-1, 1]) {
      const from = ride.spot([-0.03, side * 0.205, -0.075]);
      for (let i = 0; i < 60; i++) {
        const k = (i + ((time * 2.6) % 1)) / 60;
        const back = 0.10 + Math.pow(k, 1.5) * 13;
        const wave = Math.sin(back * 0.8 + side) * 0.05 * k;
        puffs.add({
          at: [from[0] - back * size, from[1] + (wave + 0.01) * size, from[2] + (wave * 0.8 + side * k * 0.05) * size],
          size: (0.009 + 0.12 * Math.pow(k, 1.1)) * size,
          color: lit,
          alpha: force * smooth(0, 0.05, k) * (1 - k) ** 1.1,
          seed: (Math.floor(time * 2.6) - i) * 0.137 + side,
          along: [1, 0, 0],
          stretch: 3 + 9 * (1 - k),
        });
      }
    }
  }

  destroy() {
    this.image?.destroy();
    this.shadows.destroy();
    this.sky.destroy();
    this.ride.destroy();
    this.puffs.destroy();
    this.lens.destroy();
    this.fall.destroy();
    this.sea?.destroy();
    this.land?.destroy();
    this.gl.deleteTexture(this.textures.noise.texture);
    this.gl.deleteTexture(this.textures.detail.texture);
    // Safari garde longtemps la mémoire d'une toile oubliée : on la lui rend.
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
