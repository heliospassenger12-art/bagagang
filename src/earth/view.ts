/** Une carte ouverte : la carte MapLibre, nos dessins par-dessus, les épingles, et les mouvements. */
import { Map as MapLibreMap, setWorkerUrl, type GeoJSONSource, type LayerSpecification, type MapMouseEvent, type StyleSpecification } from 'maplibre-gl';

import { earthColors } from '@/ui/earthColors';

import { CityLayer } from './city/layer';
import { CloudLayer } from './clouds';
import { Credits } from './credits';
import { assetUrl, installStyle, make } from './dom';
import type { FullCamera } from './flight';
import { frameFor, worldZoom, type Frame } from './framing';
import { HazeLayer } from './haze';
import { LetterLayer } from './letters/layer';
import { fovFor, Motion, naturalPitch, OWN, pitchLimit } from './motion';
import { circleFeatures, lineFeatures, OVERLAY_LAYERS, PIN_BLOCKS, pinBlocks, pinFeatures } from './overlay';
import { PinBoard } from './pins';
import { Projector } from './projector';
import { WORLD, type EarthCamera, type EarthCommand, type EarthEvent, type EarthFrame, type EarthLook, type EarthOptions } from './protocol';
import { Puffs } from './puffs';
import { Governor, LEVELS, type Quality } from './quality';
import { paintStars } from './stars';
import { earthStyle, IGN_BOUNDS } from './style';

/** Vrai seulement dans la version d'essai (`node scripts/earth/build.mjs <dossier>`), absente du site. */
declare const BENCH: boolean;

const EARTH_KM = 40075.017;
const MAX_PITCH = 76;
/** Sans une seule tuile après ce délai, on considère qu'il n'y a pas de réseau. */
const PATIENCE = 14000;
/** On montre la carte dès qu'elle a de quoi remplir l'écran, sans attendre les derniers détails. */
const FIRST_LOOK = 900;
/** Appui long : durée, et ce que le doigt a le droit de bouger. */
const HOLD_MS = 520;
const HOLD_SLOP = 9;

export interface ViewSetup {
  assets: string;
  version?: string;
  camera: EarthCamera;
  frame?: EarthFrame;
  options: EarthOptions;
  /** Niveau de qualité de départ (0 = le plus beau). */
  level: number;
}

type OwnEvent = { own?: boolean; originalEvent?: unknown };

export class EarthView {
  private readonly root: HTMLDivElement;
  private readonly sky: HTMLCanvasElement;
  private readonly map: MapLibreMap;
  private readonly city: CityLayer;
  private readonly haze = new HazeLayer();
  private readonly clouds: CloudLayer;
  private readonly letters = new LetterLayer();
  private readonly projector: Projector;
  private readonly pins: PinBoard;
  private readonly puffs: Puffs;
  private readonly credits: Credits;
  private readonly motion: Motion;
  private readonly governor: Governor;
  private options: EarthOptions;
  private style: StyleSpecification;
  private loaded = false;
  private shown = false;
  private alive = true;
  private tiles = 0;
  /** Inclinaison réglée à la main : on ne la corrige plus. */
  private leaning = false;
  private lastZoom = 0;
  private lastTell = 0;
  private byUser = false;
  private groundTimer = 0;
  private holdTimer = 0;
  /** L'appui long a déjà répondu : le toucher qui suit ne compte pas. */
  private held = false;
  private watch = 0;
  private firstLook = 0;
  /** Habillage montré : de près, hors de France, il n'y a pas de photo assez fine, on montre le dessin. */
  private look: EarthLook;

  constructor(container: HTMLElement, private readonly setup: ViewSetup, private readonly onEvent: (event: EarthEvent) => void, private readonly onLost: () => void) {
    const { assets, version, options } = setup;
    this.options = options;
    installStyle(assets, version);
    this.root = make('div', 'bge', container);
    this.sky = make('canvas', 'bge-sky', this.root);
    const stage = make('div', 'bge-map', this.root);
    const framed = setup.frame && frameFor(setup.frame.points, this.frameSize(), setup.frame.maxZoom, setup.frame.pitch);
    const start = this.full(framed || setup.camera, this.size());
    this.look = this.lookAt(start);
    this.style = this.styleFor(options);
    setWorkerUrl(assetUrl(assets, 'map-worker.js', version));
    this.lastZoom = start.zoom;
    this.leaning = start.pitch > 5;
    this.governor = new Governor((quality) => this.applyQuality(quality), setup.level);
    this.map = new MapLibreMap({
      container: stage,
      style: this.style,
      center: [start.lon, start.lat],
      zoom: start.zoom,
      pitch: start.pitch,
      bearing: start.bearing,
      minZoom: this.minZoom(),
      maxZoom: options.maxZoom,
      maxPitch: MAX_PITCH,
      attributionControl: false,
      interactive: options.interactive,
      cooperativeGestures: options.interactive && options.gestures === 'shared',
      locale: { 'CooperativeGesturesHandler.MobileHelpText': options.words.twoFingers, 'CooperativeGesturesHandler.WindowsHelpText': options.words.twoFingers, 'CooperativeGesturesHandler.MacHelpText': options.words.twoFingers, 'Map.Title': options.words.map },
      pixelRatio: this.ratio(),
      canvasContextAttributes: { antialias: true, powerPreference: 'high-performance' },
      clickTolerance: 7,
      fadeDuration: 200,
      refreshExpiredTiles: false,
      validateStyle: false,
      transformRequest: (url) => ({ url: url.replace('/fonts/BagaGang/', '/fonts/Noto%20Sans%20Bold/') }),
      transformCameraUpdate: (next) => this.steer(next.zoom, next.pitch),
    });
    const { map } = this;
    map.setPadding(options.padding, OWN);
    map.setVerticalFieldOfView(fovFor(start.zoom, start.pitch), OWN);
    if (options.gestures !== 'shared') this.root.classList.add('bge-live');
    this.city = new CityLayer({
      startWorker: () => new Worker(assetUrl(assets, 'city-worker.js', version)),
      streets: () => (map.getSource('streets') as unknown as { tiles?: string[] } | undefined)?.tiles?.[0] ?? null,
    });
    this.clouds = new CloudLayer(`${assets}/globe/clouds.webp`);
    this.projector = new Projector((fov) => this.frame(fov));
    this.pins = new PinBoard(map.getCanvasContainer(), options, {
      projector: this.projector,
      ground: (lon, lat) => (map.getTerrain() ? (map.queryTerrainElevation([lon, lat]) ?? 0) : 0),
      onPin: (pin) => onEvent({ type: 'pin', id: pin.id }),
      onGroup: (pins, lead) => this.openGroup(pins.map((pin) => [pin.lon, pin.lat] as const), [lead.lon, lead.lat]),
    });
    this.puffs = new Puffs(this.root, assets);
    this.credits = new Credits(this.root, options);
    this.motion = new Motion(map, {
      onName: (name, camera) => this.showName(name, camera),
      onArrived: () => {
        onEvent({ type: 'arrived' });
        this.shapeGround();
        this.checkLook();
        this.tell(true);
      },
      target: (id) => this.options.vehicles.find((vehicle) => vehicle.id === id) ?? null,
    });
    this.applyQuality(this.governor.quality);
    this.applyTheme();
    this.applyMoves();
    this.listen();
    if (BENCH) Object.assign(window, { terre: { map, city: this.city, motion: this.motion, view: this } });
  }

  get level(): number {
    return this.governor.level;
  }

  camera(): FullCamera {
    return this.motion.camera();
  }

  send(command: EarthCommand, options: EarthOptions) {
    if (command.type === 'set') this.update(options);
    else if (command.type === 'fly') this.fly(command);
    else if (command.type === 'zoomBy') this.ease({ zoom: this.map.getZoom() + Math.log2(command.factor) }, 420);
    else if (command.type === 'tilt') this.tilt(command.pitch);
    else if (command.type === 'fit') this.fit(command.points, command.maxZoom, command.ms, command.pitch);
    else if (command.type === 'follow') this.motion.follow(command.id);
    else if (command.type === 'snapshot') this.snapshot(command.key);
  }

  resize() {
    if (!this.alive) return;
    this.map.resize();
    this.fitWorld();
    this.paintSky();
  }

  destroy() {
    if (!this.alive) return;
    this.alive = false;
    clearTimeout(this.watch);
    clearTimeout(this.firstLook);
    clearTimeout(this.groundTimer);
    clearTimeout(this.holdTimer);
    document.removeEventListener('visibilitychange', this.wake);
    this.motion.destroy();
    this.pins.destroy();
    this.city.destroy();
    this.map.remove();
    this.root.remove();
  }

  // -------------------------------------------------------------------------
  // Réglages
  // -------------------------------------------------------------------------

  private styleFor(options: EarthOptions): StyleSpecification {
    const style = earthStyle({ theme: options.theme, look: this.look, labels: options.labels, assets: this.setup.assets });
    const at = style.layers.findIndex((layer) => layer.id.startsWith('name-'));
    style.sources['over-lines'] = { type: 'geojson', data: lineFeatures(options.lines) as never };
    style.sources['over-circles'] = { type: 'geojson', data: circleFeatures(options.circles) as never };
    style.layers.splice(at < 0 ? style.layers.length : at, 0, ...OVERLAY_LAYERS);
    // Au-dessus des noms : la place des épingles est prise, le nom de la même ville ne s'écrit pas deux fois.
    style.sources['over-pins'] = { type: 'geojson', data: pinFeatures(options.pins) as never };
    style.layers.push(...pinBlocks(options.nearZoom));
    return style;
  }

  private update(next: EarthOptions) {
    const { map, options: before } = this;
    const whole = this.wholeWorld();
    this.options = next;
    const look = this.lookAt(this.camera());
    if (next.theme !== before.theme || look !== this.look || next.labels !== before.labels) {
      this.look = look;
      this.restyle(this.styleFor(next));
    }
    if (next.theme !== before.theme) this.applyTheme();
    if (next.lines !== before.lines) (map.getSource('over-lines') as GeoJSONSource | undefined)?.setData(lineFeatures(next.lines) as never);
    if (next.circles !== before.circles) (map.getSource('over-circles') as GeoJSONSource | undefined)?.setData(circleFeatures(next.circles) as never);
    if (next.pins !== before.pins) (map.getSource('over-pins') as GeoJSONSource | undefined)?.setData(pinFeatures(next.pins) as never);
    if (JSON.stringify(next.padding) !== JSON.stringify(before.padding)) {
      map.setPadding(next.padding, OWN);
      this.fitWorld(whole);
    }
    if (next.minZoom !== before.minZoom) map.setMinZoom(this.minZoom());
    if (next.maxZoom !== before.maxZoom) map.setMaxZoom(next.maxZoom);
    if (next.decor !== before.decor || next.buildings !== before.buildings || next.look !== before.look || next.spin !== before.spin || next.calm !== before.calm) this.applyMoves();
    this.pins.update(next);
    this.credits.update(next);
    map.triggerRepaint();
  }

  private lookAt({ lon, lat, zoom }: EarthCamera): EarthLook {
    if (this.options.look === 'drawn' || zoom < 14.1) return this.options.look;
    const [west, south, east, north] = IGN_BOUNDS;
    return lon > west && lon < east && lat > south && lat < north ? 'photo' : 'drawn';
  }

  /** Après un mouvement : photo ou dessin, selon l'endroit et la hauteur. */
  private checkLook() {
    const look = this.lookAt(this.camera());
    if (look === this.look) return;
    this.look = look;
    this.restyle(this.styleFor(this.options));
    this.applyMoves();
  }

  private applyTheme() {
    const { theme } = this.options;
    this.city.setTheme(theme);
    this.haze.setTheme(theme);
    this.clouds.setTheme(theme);
    this.letters.setTheme(theme);
    this.paintSky();
  }

  private applyMoves() {
    const { spin, calm, buildings, decor } = this.options;
    this.motion.spin = spin;
    this.motion.calm = calm;
    this.letters.calm = calm;
    this.city.calm = calm;
    // Sur les vraies photos, des immeubles dessinés seraient de trop.
    this.city.enabled = buildings && this.look === 'drawn';
    this.clouds.drift = !calm;
    this.clouds.enabled = decor;
    this.paintSky();
    this.motion.wake();
  }

  private applyQuality(quality: Quality) {
    if (!this.map) return;
    this.city.quality = quality;
    this.map.setPixelRatio(this.ratio());
    this.shapeGround();
  }

  private ratio(): number {
    return Math.min(window.devicePixelRatio || 1, LEVELS[this.governor.level].ratio);
  }

  private paintSky() {
    const { width, height } = this.size();
    const { decor, theme } = this.options;
    this.sky.style.background = earthColors[theme].space[1];
    if (decor) paintStars(this.sky, theme, width, height);
  }

  /** Change l'habillage (jour / nuit, photo) sans recharger la carte. */
  private restyle(next: StyleSpecification) {
    const { map, style } = this;
    const before = new Map(style.layers.map((layer) => [layer.id, layer]));
    const after = new Set(next.layers.map((layer) => layer.id));
    for (const id of before.keys()) if (!after.has(id)) map.removeLayer(id);
    for (const [id, source] of Object.entries(next.sources)) {
      if (!map.getSource(id)) map.addSource(id, source);
      else if (source.type === 'raster' && source.tiles && JSON.stringify(source) !== JSON.stringify(style.sources[id])) {
        (map.getSource(id) as unknown as { setTiles(tiles: string[]): void }).setTiles(source.tiles);
      }
    }
    for (const id of Object.keys(style.sources)) if (!next.sources[id]) map.removeSource(id);
    this.style = next;
    let below: string | undefined;
    for (const layer of [...next.layers].reverse()) {
      const old = before.get(layer.id);
      if (!old) map.addLayer(layer, below);
      else updateLayer(map, old, layer);
      below = layer.id;
    }
    if (next.sky) map.setSky(next.sky);
    this.decorate();
  }

  /** Pose nos dessins : sous les noms de rues, sauf les lettres géantes. */
  private decorate() {
    const { map } = this;
    const names = this.style.layers.find((layer) => layer.id.startsWith('name-'))?.id;
    for (const layer of [this.haze, this.city, this.clouds]) if (!map.getLayer(layer.id)) map.addLayer(layer, names);
    for (const layer of [this.letters, this.projector]) {
      if (!map.getLayer(layer.id)) map.addLayer(layer);
      // Un habillage changé ajoute ses noms à la fin : nos dessins repassent devant.
      else map.moveLayer(layer.id);
    }
  }

  // -------------------------------------------------------------------------
  // Caméra
  // -------------------------------------------------------------------------

  private size(): { width: number; height: number } {
    return { width: this.root.clientWidth || 320, height: this.root.clientHeight || 320 };
  }

  private frameSize(): Frame {
    return { ...this.size(), padding: this.options.padding };
  }

  private minZoom(): number {
    const { minZoom } = this.options;
    return minZoom === WORLD ? worldZoom(this.frameSize(), 0) - 0.12 : minZoom;
  }

  private wholeWorld(): boolean {
    return this.map.getZoom() < worldZoom(this.frameSize(), this.map.getCenter().lat) + 0.25;
  }

  /** La place a changé : la Terre entière reste entière. */
  private fitWorld(whole = this.wholeWorld()) {
    this.map.setMinZoom(this.minZoom());
    if (whole && !this.motion.travelling) this.map.jumpTo({ zoom: worldZoom(this.frameSize(), this.map.getCenter().lat) }, OWN);
  }

  private full(camera: EarthCamera, size: { width: number; height: number }): FullCamera {
    const frame = { ...size, padding: this.options.padding };
    const zoom = camera.zoom === WORLD ? worldZoom(frame, camera.lat) : camera.zoom;
    return { lon: camera.lon, lat: camera.lat, zoom, pitch: Math.min(camera.pitch ?? 0, pitchLimit(zoom)), bearing: camera.bearing ?? 0 };
  }

  private fly({ camera, ms, voyage, name }: Extract<EarthCommand, { type: 'fly' }>) {
    const to = this.full(camera, this.size());
    this.letters.hide();
    this.pins.hush(null);
    this.byUser = false;
    this.leaning = to.pitch > 5;
    if (to.zoom > 13) this.city.prepare(to.lon, to.lat);
    if (voyage) {
      if (this.options.decor) this.puffs.load();
      this.motion.voyage(to, name ?? null, ms);
      return;
    }
    this.motion.stop();
    if (ms === 0 || this.options.calm) {
      this.motion.place(to);
      this.tell(true);
    } else this.map.easeTo({ center: [to.lon, to.lat], zoom: to.zoom, pitch: to.pitch, bearing: to.bearing, duration: ms ?? 1200, essential: true });
  }

  private ease(camera: { center?: [number, number]; zoom?: number; pitch?: number; bearing?: number }, ms: number) {
    this.motion.stop();
    this.motion.touched = true;
    this.map.easeTo({ ...camera, duration: this.options.calm ? 0 : ms, essential: true });
  }

  private tilt(pitch?: number) {
    const now = this.map.getPitch();
    this.leaning = true;
    this.ease({ pitch: Math.min(pitch ?? (now > 25 ? 0 : 62), pitchLimit(this.map.getZoom())) }, 600);
  }

  private fit(points: readonly (readonly [number, number])[], maxZoom?: number, ms?: number, pitch?: number) {
    const camera = frameFor(points, this.frameSize(), maxZoom, pitch);
    if (camera) this.fly({ type: 'fly', camera, ms });
  }

  /** Toucher un groupe d'épingles rapproche toujours. */
  private openGroup(points: readonly (readonly [number, number])[], lead: readonly [number, number]) {
    const zoom = this.map.getZoom();
    const camera = frameFor(points, this.frameSize(), 17) ?? { lon: lead[0], lat: lead[1], zoom };
    this.ease({ center: [camera.lon, camera.lat], zoom: Math.min(this.options.maxZoom, Math.max(zoom + 1, camera.zoom)) }, 700);
  }

  /** Corrige l'inclinaison pendant qu'on zoome du doigt : la ville se redresse, le globe reste droit. */
  private steer(zoom: number, pitch: number): { pitch?: number } {
    const change = Math.abs(zoom - this.lastZoom);
    this.lastZoom = zoom;
    let next = pitch;
    if (zoom < 9) this.leaning = false;
    if (this.options.lean && !this.leaning && change > 0) next += (naturalPitch(zoom) - pitch) * Math.min(1, change * 1.6);
    next = Math.min(next, pitchLimit(zoom));
    return Math.abs(next - pitch) > 0.01 ? { pitch: next } : {};
  }

  // -------------------------------------------------------------------------
  // Vie de la carte
  // -------------------------------------------------------------------------

  private readonly wake = () => this.motion.wake();

  private listen() {
    const { map, onEvent } = this;
    const touched = () => {
      this.motion.stop();
      this.motion.touched = true;
      this.credits.close();
    };
    map.getCanvasContainer().addEventListener('pointerdown', touched, { capture: true, passive: true });
    map.getCanvasContainer().addEventListener('wheel', touched, { capture: true, passive: true });
    document.addEventListener('visibilitychange', this.wake);
    if (this.options.interactive) this.listenHold(map.getCanvasContainer());
    map.on('style.load', () => {
      this.loaded = true;
      for (const [id, width, height] of PIN_BLOCKS) if (!map.hasImage(id)) map.addImage(id, { width, height, data: new Uint8Array(width * height * 4) });
      this.decorate();
      this.shapeGround();
      this.applyMoves();
    });
    map.on('load', () => this.show());
    map.on('pitchstart', (event) => {
      if ((event as OwnEvent).originalEvent) this.leaning = true;
    });
    map.on('movestart', (event) => {
      if (!(event as OwnEvent).own) this.byUser = !!(event as OwnEvent).originalEvent;
    });
    map.on('move', (event) => {
      if ((event as OwnEvent).own) return;
      map.setVerticalFieldOfView(fovFor(map.getZoom(), map.getPitch()), OWN);
      this.tell(false);
    });
    map.on('moveend', (event) => {
      if ((event as OwnEvent).own) return;
      this.shapeGround();
      this.checkLook();
      this.tell(true);
    });
    map.on('click', (event) => this.press(event));
    map.on('sourcedata', (event) => {
      if (!event.tile) return;
      if (!this.tiles++) this.firstLook = window.setTimeout(() => this.show(), FIRST_LOOK);
      if (event.sourceId !== 'slopes' || !map.getTerrain() || this.groundTimer) return;
      this.groundTimer = window.setTimeout(() => {
        this.groundTimer = 0;
        this.city.groundChanged();
      }, 350);
    });
    map.on('error', (event) => {
      if (/WebGL/i.test(String(event.error?.message))) onEvent({ type: 'failed', reason: 'webgl' });
    });
    map.on('webglcontextrestored', () => this.onLost());
    this.watch = window.setTimeout(() => {
      if (!this.tiles) onEvent({ type: 'failed', reason: 'network' });
    }, PATIENCE);
  }

  /** Un doigt posé sans bouger : « ici ». */
  private listenHold(box: HTMLElement) {
    let from: { x: number; y: number } | null = null;
    const drop = () => {
      from = null;
      clearTimeout(this.holdTimer);
    };
    box.addEventListener('pointerdown', (event) => {
      drop();
      this.held = false;
      if (!event.isPrimary || event.button > 0 || (event.target as Element).closest('button')) return;
      from = { x: event.clientX, y: event.clientY };
      this.holdTimer = window.setTimeout(() => {
        if (!from || !this.alive) return;
        const edge = box.getBoundingClientRect();
        const { lng, lat } = this.map.unproject([from.x - edge.left, from.y - edge.top]);
        this.held = true;
        this.onEvent({ type: 'hold', lon: lng, lat });
      }, HOLD_MS);
    }, { passive: true });
    box.addEventListener('pointermove', (event) => {
      if (from && Math.hypot(event.clientX - from.x, event.clientY - from.y) > HOLD_SLOP) drop();
    }, { passive: true });
    for (const name of ['pointerup', 'pointercancel', 'pointerleave'] as const) box.addEventListener(name, drop, { passive: true });
  }

  /** La carte a de quoi être montrée. */
  private show() {
    if (this.shown || !this.alive) return;
    this.shown = true;
    this.root.classList.add('bge-on');
    this.onEvent({ type: 'ready' });
    this.tell(true);
    this.motion.wake();
  }

  private press({ point, lngLat }: MapMouseEvent) {
    if (this.held) return;
    // Un véhicule sous le doigt ?
    let best: { id: string; away: number } | null = null;
    for (const { id, lon, lat } of this.options.vehicles) {
      const spot = this.projector.project(lon, lat);
      if (!spot) continue;
      const away = Math.hypot(spot.x - point.x, spot.y - 14 - point.y);
      if (away < 30 && (!best || away < best.away)) best = { id, away };
    }
    if (best) this.onEvent({ type: 'vehicle', id: best.id });
    else this.onEvent({ type: 'press', lon: lngLat.lng, lat: lngLat.lat, zoom: this.map.getZoom() });
  }

  /** À chaque image dessinée : tout ce qui est posé sur la carte suit. */
  private frame(fov: number) {
    const { map } = this;
    const { width, height } = this.size();
    const zoom = map.getZoom();
    this.projector.setView(width, height, fov, map.getCenter().lng);
    const moving = map.isMoving() || this.motion.running;
    this.pins.frame({ zoom, pitch: map.getPitch(), width, height, moving });
    if (this.motion.travelling) this.puffs.frame(zoom, width, height, earthColors[this.options.theme].haze);
    else this.puffs.hide();
    this.governor.frame(performance.now(), moving);
  }

  private tell(settled: boolean) {
    const now = performance.now();
    if (!settled && now - this.lastTell < 140) return;
    this.lastTell = now;
    const camera = this.camera();
    const spanKm = (EARTH_KM * Math.cos((camera.lat * Math.PI) / 180) * this.size().width) / (512 * 2 ** camera.zoom);
    this.onEvent({ type: 'camera', camera, spanKm, settled, byUser: this.byUser });
  }

  private showName(name: string, camera: FullCamera) {
    const { width, height } = this.size();
    this.pins.hush(name);
    this.letters.show(name, camera, { width, height, fov: (fovFor(camera.zoom, camera.pitch) * Math.PI) / 180 });
  }

  /** Allume le vrai relief quand on se penche au-dessus d'un paysage. */
  private shapeGround() {
    const { map } = this;
    if (!this.loaded || !map.getSource('slopes')) return;
    const on = !!map.getTerrain();
    const wanted = LEVELS[this.governor.level].terrain && this.options.relief && map.getZoom() > (on ? 7.6 : 8.4) && map.getPitch() > (on ? 12 : 20);
    if (wanted === on) return;
    map.setTerrain(wanted ? { source: 'slopes', exaggeration: 1.2 } : null);
    this.city.groundChanged();
  }

  private snapshot(key: string) {
    const { map } = this;
    map.once('render', () => {
      let data: string | null = null;
      try {
        data = map.getCanvas().toDataURL('image/jpeg', 0.9);
      } catch {
        // Image refusée par le navigateur : l'app se débrouille sans.
      }
      this.onEvent({ type: 'snapshot', key, data });
    });
    map.triggerRepaint();
  }
}

/** Passe un calque d'une version à l'autre (jour / nuit) sans le recharger. */
function updateLayer(map: MapLibreMap, old: LayerSpecification, next: LayerSpecification) {
  const was = old as { paint?: Record<string, unknown>; layout?: Record<string, unknown> };
  const now = next as typeof was;
  for (const [kind, set] of [['paint', 'setPaintProperty'], ['layout', 'setLayoutProperty']] as const) {
    const names = new Set([...Object.keys(was[kind] ?? {}), ...Object.keys(now[kind] ?? {})]);
    for (const name of names) {
      const value = now[kind]?.[name];
      if (JSON.stringify(value) !== JSON.stringify(was[kind]?.[name])) (map[set] as (id: string, name: string, value: unknown) => void).call(map, next.id, name, value);
    }
  }
}
