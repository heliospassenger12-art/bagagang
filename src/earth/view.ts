/** Une carte ouverte : la carte MapLibre, nos dessins par-dessus, les épingles, et les mouvements. */
import { Map as MapLibreMap, setWorkerUrl, type GeoJSONSource, type LayerSpecification, type MapMouseEvent, type StyleSpecification } from 'maplibre-gl';

import { earthColors } from '@/ui/earthColors';

import { CityLayer } from './city/layer';
import { CloudLayer } from './clouds';
import { creditLine, Credits } from './credits';
import { afterSeconds, assetUrl, installStyle, make } from './dom';
import type { FullCamera } from './flight';
import { frameFor, worldZoom, type Frame } from './framing';
import { HazeLayer } from './haze';
import { HoleMender } from './holes';
import { LetterLayer } from './letters/layer';
import { fovFor, Motion, naturalPitch, OWN, pitchLimit } from './motion';
import { circleFeatures, lineFeatures, overlayLayers, PIN_BLOCKS, pinBlocks, pinDots, pinFeatures, STOP_PILL, STOP_ZOOM, stopFeatures, stopNames, stopPill } from './overlay';
import { PinBoard } from './pins';
import { Projector } from './projector';
import { WORLD, type EarthCamera, type EarthCommand, type EarthEvent, type EarthFrame, type EarthLook, type EarthOptions } from './protocol';
import { Puffs } from './puffs';
import { Governor, LEVELS, type Quality } from './quality';
import { paintStars } from './stars';
import { earthStyle, FONT, IGN_BOUNDS } from './style';
import { TraceLayer } from './trace';
import { TravellerLayer } from './travellers/layer';
import { NameBoard } from './travellers/names';
import { bodyOf, Rides, shotOf } from './travellers/rides';
import { Fleet, latOf, lonOf } from './vehicles/fleet';
import { TrafficLayer } from './vehicles/layer';
import { PlateLayer } from './vehicles/plates';
import { VehicleTag } from './vehicles/tag';

/** Vrai seulement dans la version d'essai (`node scripts/earth/build.mjs <dossier>`), absente du site. */
declare const BENCH: boolean;

const EARTH_KM = 40075.017;
const MAX_PITCH = 76;
/** Finesse du relief, par tuile. MapLibre prend 128 et le dessine trois fois par image : quatre fois plus de points, sans différence visible (31/12). */
const GROUND_MESH = 64;
/** La carte naît à plat et ne devient un globe qu'avec son style : d'ici là, pas de limite de recul (celle du globe suit la latitude). */
const NO_MIN_ZOOM = -2;
/** Sans une seule tuile après ces secondes, on considère qu'il n'y a pas de réseau. */
const PATIENCE = 14;
/** L'iPhone rend d'habitude la carte graphique dès qu'on revient ; au-delà de ces secondes, il ne la rendra pas. */
const LOST_PATIENCE = 8;
/** On montre la carte dès qu'elle a de quoi remplir l'écran, sans attendre les derniers détails. */
const FIRST_LOOK = 900;
/** Appui long : durée, et ce que le doigt a le droit de bouger. */
const HOLD_MS = 520;
const HOLD_SLOP = 9;
/** Un arrêt répond au doigt jusqu'à cette distance. */
const STOP_TOUCH = 24;
/** Un vol dont la place change tout à la fin prend encore ce temps (ms) pour se poser. */
const GLIDE_END = 160;
/** Véhicules : un pas d'image fait au plus ce nombre de points, sans dépasser ces délais entre deux images (ms). */
const STEP_PX = 0.4;
const REDRAW = { fast: 33, slow: 240 };
/** Un voyageur répond au doigt jusqu'à cette distance de son véhicule. */
const RIDER_TOUCH = 34;
/** Autour d'un petit point, en pixels. */
const DOT_TOUCH = 16;
/** Un ciel vide : celui du voyageur raconté le remplace (`travellers/layer.ts`). */
const NO_SKY = { 'sky-color': 'rgba(0,0,0,0)', 'horizon-color': 'rgba(0,0,0,0)', 'fog-color': 'rgba(0,0,0,0)', 'atmosphere-blend': 0 } as const;
/** Image finie : tout doit être arrivé et immobile pendant `quiet` vérifications de suite ; au bout de `most`, on prend ce qu'il y a. */
const PICTURE = { every: 250, quiet: 5, most: 60 };

export interface ViewSetup {
  assets: string;
  version?: string;
  workers?: { map: string; city: string };
  camera: EarthCamera;
  frame?: EarthFrame;
  options: EarthOptions;
  /** Niveau de qualité de départ (0 = le plus beau). */
  level: number;
}

type OwnEvent = { own?: boolean; glide?: number; originalEvent?: unknown };
/** Ce que l'on vise ; ce qui n'est pas dit ne bouge pas. */
type Aim = { center?: [number, number]; zoom?: number; pitch?: number; bearing?: number };
type PictureOrder = Extract<EarthCommand, { type: 'snapshot' }>;

export class EarthView {
  private readonly root: HTMLDivElement;
  private readonly sky: HTMLCanvasElement;
  private readonly map: MapLibreMap;
  private readonly city: CityLayer;
  private readonly haze = new HazeLayer();
  private readonly clouds: CloudLayer;
  private readonly letters = new LetterLayer();
  private readonly trace = new TraceLayer();
  private readonly fleet = new Fleet();
  private readonly traffic = new TrafficLayer(this.fleet);
  private readonly plates: PlateLayer;
  private readonly tag: VehicleTag;
  private readonly rides = new Rides();
  private readonly travellers: TravellerLayer;
  private readonly names: NameBoard;
  private readonly projector: Projector;
  private readonly pins: PinBoard;
  private readonly puffs: Puffs;
  private readonly credits: Credits;
  private readonly motion: Motion;
  private readonly governor: Governor;
  private readonly holes: HoleMender;
  private options: EarthOptions;
  private style: StyleSpecification;
  private loaded = false;
  private shown = false;
  private alive = true;
  private tiles = 0;
  /** Où s'ouvrir : redit au globe dès qu'il est là, car la carte à plat ne peut pas viser le grand Nord de loin. */
  private opening: FullCamera | null;
  /** Inclinaison réglée à la main : on ne la corrige plus. */
  private leaning = false;
  private lastZoom = 0;
  private lastTell = 0;
  private byUser = false;
  private groundTimer = 0;
  private holdTimer = 0;
  private redrawTimer = 0;
  private pictureTimer = 0;
  /** L'appui long a déjà répondu : le toucher qui suit ne compte pas. */
  private held = false;
  /** Le glissement en cours, et le véhicule à suivre dès qu'il est fini. */
  private glide: { id: number; aim: () => Aim; until: number; landing: string | null } | null = null;
  private glides = 0;
  /** Arrête d'attendre la première tuile, puis la carte graphique reprise par le téléphone. */
  private stopWatch: () => void = () => undefined;
  private stopLost: () => void = () => undefined;
  private firstLook = 0;
  /** Habillage montré : de près, hors de France, il n'y a pas de photo assez fine, on montre le dessin. */
  private look: EarthLook;

  constructor(container: HTMLElement, private readonly setup: ViewSetup, private readonly onEvent: (event: EarthEvent) => void, private readonly onLost: () => void) {
    const { assets, version, workers, options } = setup;
    this.options = options;
    installStyle(assets, version);
    this.root = make('div', 'bge', container);
    this.sky = make('canvas', 'bge-sky', this.root);
    const stage = make('div', 'bge-map', this.root);
    const framed = setup.frame && frameFor(setup.frame.points, this.frameSize(), setup.frame.maxZoom, setup.frame.pitch);
    const start = this.full(framed || setup.camera, this.size());
    this.look = this.lookAt(start);
    this.opening = start;
    this.style = this.styleFor(options);
    setWorkerUrl(workers?.map ?? assetUrl(assets, 'map-worker.js', version));
    this.lastZoom = start.zoom;
    this.leaning = start.pitch > 5;
    // Il décide pendant qu'une image se dessine : changer là sa taille ou le relief la ferait planter. Juste après, donc.
    this.governor = new Governor((quality) => window.setTimeout(() => this.alive && this.applyQuality(quality)), setup.level);
    this.map = new MapLibreMap({
      container: stage,
      style: this.style,
      center: [start.lon, start.lat],
      zoom: start.zoom,
      pitch: start.pitch,
      bearing: start.bearing,
      minZoom: NO_MIN_ZOOM,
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
    this.holes = new HoleMender(map);
    map.setPadding(options.padding, OWN);
    map.setVerticalFieldOfView(fovFor(start.zoom, start.pitch), OWN);
    // Une carte figée laisse défiler la page sous le doigt.
    if (options.interactive && options.gestures !== 'shared') this.root.classList.add('bge-live');
    this.city = new CityLayer({
      startWorker: () => new Worker(workers?.city ?? assetUrl(assets, 'city-worker.js', version)),
      streets: () => (map.getSource('streets') as unknown as { tiles?: string[] } | undefined)?.tiles?.[0] ?? null,
    });
    this.clouds = new CloudLayer(`${assets}/globe/clouds.webp`);
    this.projector = new Projector((fov) => this.frame(fov));
    this.pins = new PinBoard(map.getCanvasContainer(), options, {
      projector: this.projector,
      ground: (lon, lat) => this.groundAt(lon, lat),
      onPin: (pin) => onEvent({ type: 'pin', id: pin.id }),
      onGroup: (pins, lead) => this.openGroup(pins.map((pin) => [pin.lon, pin.lat] as const), [lead.lon, lead.lat]),
    });
    this.tag = new VehicleTag(this.root);
    this.plates = new PlateLayer(this.fleet, {
      projector: this.projector,
      size: () => this.size(),
      onTag: (place) => (place ? this.tag.place(place, this.size()) : this.tag.hide()),
    });
    this.travellers = new TravellerLayer(this.rides, assets, version ? `?v=${version}` : '');
    this.names = new NameBoard(map.getCanvasContainer(), this.rides, this.projector, (id) => onEvent({ type: 'traveller', id }));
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
      target: (id) => {
        const mover = this.fleet.find(id);
        return mover ? { lon: lonOf(mover.x), lat: latOf(mover.y) } : null;
      },
      shot: (id, clock) => {
        const ride = this.rides.find(id);
        return ride ? shotOf(ride, this.rides.now(), clock) : null;
      },
    });
    this.applyTravellers(options);
    this.fleet.update(options.vehicles, performance.now());
    this.choose(options.vehicleId);
    this.applyQuality(this.governor.quality);
    this.trace.setLines(options.lines);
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
    else if (command.type === 'zoomBy') this.zoomBy(command.factor);
    else if (command.type === 'tilt') this.tilt(command.pitch);
    else if (command.type === 'fit') this.fit(command.points, command.maxZoom, command.ms, command.pitch);
    else if (command.type === 'follow') this.follow(command);
    else if (command.type === 'ride') this.ride(command.id);
    else if (command.type === 'snapshot') this.snapshot(command);
  }

  resize() {
    if (!this.alive) return;
    this.map.resize();
    this.makeRoom();
    this.paintSky();
  }

  destroy() {
    if (!this.alive) return;
    this.alive = false;
    this.stopWatch();
    this.stopLost();
    clearTimeout(this.firstLook);
    clearTimeout(this.groundTimer);
    clearTimeout(this.holdTimer);
    clearTimeout(this.redrawTimer);
    clearTimeout(this.pictureTimer);
    document.removeEventListener('visibilitychange', this.wake);
    window.removeEventListener('online', this.holes.now);
    this.holes.destroy();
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
    if (options.sceneId !== null) style.sky = NO_SKY;
    const at = style.layers.findIndex((layer) => layer.id.startsWith('name-'));
    style.sources['over-lines'] = { type: 'geojson', data: lineFeatures(options.lines) as never };
    style.sources['over-circles'] = { type: 'geojson', data: circleFeatures(options.circles) as never };
    style.sources['over-stops'] = { type: 'geojson', data: stopFeatures(options.stops) as never };
    style.layers.splice(at < 0 ? style.layers.length : at, 0, ...overlayLayers(options.theme));
    // Au-dessus des noms : la place des épingles est prise, le nom de la même ville ne s'écrit pas deux fois.
    style.sources['over-pins'] = { type: 'geojson', data: pinFeatures(options.pins) as never };
    style.layers.push(...pinBlocks(options.nearZoom), stopNames(options.theme, FONT));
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
    if (next.lines !== before.lines) {
      (map.getSource('over-lines') as GeoJSONSource | undefined)?.setData(lineFeatures(next.lines) as never);
      this.trace.setLines(next.lines);
    }
    if (next.circles !== before.circles) (map.getSource('over-circles') as GeoJSONSource | undefined)?.setData(circleFeatures(next.circles) as never);
    if (next.stops !== before.stops) (map.getSource('over-stops') as GeoJSONSource | undefined)?.setData(stopFeatures(next.stops) as never);
    if (next.vehicles !== before.vehicles) this.fleet.update(next.vehicles, performance.now(), next.calm);
    if (next.vehicleId !== before.vehicleId) this.choose(next.vehicleId);
    if (next.travellers !== before.travellers || next.clock !== before.clock || next.sceneId !== before.sceneId) this.applyTravellers(next);
    if (next.pins !== before.pins) (map.getSource('over-pins') as GeoJSONSource | undefined)?.setData(pinFeatures(next.pins) as never);
    if (JSON.stringify(next.padding) !== JSON.stringify(before.padding)) {
      // En plein vol, la nouvelle place se prend en glissant ; sinon tout de suite.
      if (!this.glide) map.setPadding(next.padding, OWN);
      this.makeRoom(whole);
    }
    if (next.minZoom !== before.minZoom) this.limitZoom();
    if (next.maxZoom !== before.maxZoom) map.setMaxZoom(next.maxZoom);
    if (next.decor !== before.decor || next.buildings !== before.buildings || next.look !== before.look || next.spin !== before.spin || next.calm !== before.calm) this.applyMoves();
    this.pins.update(next);
    this.credits.update(next);
    map.triggerRepaint();
  }

  private choose(id: string | null) {
    this.traffic.selectedId = this.plates.selectedId = id;
    if (id === null) this.tag.hide();
  }

  private applyTravellers({ travellers, clock, sceneId, theme, look, labels }: EarthOptions) {
    const { rides } = this;
    if (rides.sceneId !== sceneId && this.loaded) {
      const { sky } = sceneId === null ? earthStyle({ theme, look, labels, assets: '' }) : { sky: NO_SKY };
      if (sky) this.map.setSky(sky);
    }
    rides.clock = clock;
    rides.sceneId = sceneId;
    rides.update(travellers);
    this.haze.enabled = sceneId === null;
  }

  private lookAt({ lon, lat, zoom }: EarthCamera): EarthLook {
    if (this.options.look !== 'photo' || zoom < 14.1) return this.options.look;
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
    this.trace.setTheme(theme);
    this.traffic.setTheme(theme);
    this.plates.setTheme(theme);
    this.travellers.setTheme(theme);
    if (this.map.hasImage(STOP_PILL)) this.map.updateImage(STOP_PILL, stopPill(theme).data);
    this.paintSky();
  }

  private applyMoves() {
    const { spin, calm, buildings, decor } = this.options;
    this.motion.spin = spin;
    this.motion.calm = calm;
    this.letters.calm = calm;
    this.city.calm = calm;
    this.traffic.calm = calm;
    this.plates.calm = calm;
    this.travellers.calm = calm;
    // Sur les vraies photos, des immeubles dessinés seraient de trop.
    this.city.enabled = this.trace.enabled = buildings && this.look === 'drawn';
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
    for (const layer of [this.haze, this.city, this.trace, this.traffic, this.clouds]) if (!map.getLayer(layer.id)) map.addLayer(layer, names);
    for (const layer of pinDots(this.options.nearZoom)) {
      if (!map.getLayer(layer.id)) map.addLayer(layer);
      else map.moveLayer(layer.id);
    }
    for (const layer of [this.travellers, this.letters, this.projector, this.plates]) {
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

  private limitZoom() {
    if (this.loaded) this.map.setMinZoom(this.minZoom());
  }

  private wholeWorld(): boolean {
    return this.map.getZoom() < worldZoom(this.frameSize(), this.map.getCenter().lat) + 0.25;
  }

  /** La place a changé (une fiche s'ouvre, l'écran tourne) : on finit son vol dans la nouvelle place, et la Terre entière reste entière. */
  private makeRoom(whole = this.wholeWorld()) {
    const { map, glide } = this;
    if (glide) {
      // Le recul permis grandit tout de suite, mais ne se réduit qu'à l'arrivée : la carte ne saute pas en plein vol.
      if (this.loaded) map.setMinZoom(Math.min(map.getMinZoom(), this.minZoom()));
      this.slide(Math.max(GLIDE_END, glide.until - performance.now()));
      return;
    }
    this.limitZoom();
    if (whole && !this.motion.travelling) map.jumpTo({ zoom: worldZoom(this.frameSize(), map.getCenter().lat) }, OWN);
  }

  private full(camera: EarthCamera, size: { width: number; height: number }): FullCamera {
    const frame = { ...size, padding: this.options.padding };
    const zoom = camera.zoom === WORLD ? worldZoom(frame, camera.lat) : camera.zoom;
    return { lon: camera.lon, lat: camera.lat, zoom, pitch: Math.min(camera.pitch ?? 0, this.pitchLimit(zoom)), bearing: camera.bearing ?? 0 };
  }

  /** Autour des voyageurs, on se penche même vu de haut : on voit mieux les véhicules, et l'horizon de celui que l'on raconte. */
  private pitchLimit(zoom: number): number {
    const { sceneId, travellers } = this.options;
    if (sceneId !== null) return pitchLimit(zoom + 6);
    return travellers.some((traveller) => !traveller.small) ? Math.max(pitchLimit(zoom), Math.min(46, pitchLimit(zoom + 3.5))) : pitchLimit(zoom);
  }

  private fly({ camera, ms, voyage, name }: Omit<Extract<EarthCommand, { type: 'fly' }>, 'type'>, aim = () => this.full(camera, this.size())) {
    const to = aim();
    this.opening = this.glide = null;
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
      return;
    }
    this.glideTo(() => {
      const { lon, lat, zoom, pitch, bearing } = aim();
      return { center: [lon, lat], zoom, pitch, bearing };
    }, ms ?? 1200);
  }

  /** Suit un véhicule. S'il faut s'en approcher, on vole jusqu'à lui et le suivi commence à l'arrivée. */
  private follow({ id, zoom, pitch }: Extract<EarthCommand, { type: 'follow' }>) {
    const mover = id === null ? undefined : this.fleet.find(id);
    if (!mover || (zoom === undefined && pitch === undefined)) {
      this.glide = null;
      this.motion.follow(id);
      return;
    }
    const { map } = this;
    const to = this.full({ lon: lonOf(mover.x), lat: latOf(mover.y), zoom: zoom ?? map.getZoom(), pitch: pitch ?? map.getPitch(), bearing: map.getBearing() }, this.size());
    const spot = map.project([to.lon, to.lat]);
    const middle = map.project(map.getCenter());
    const screens = Math.hypot(spot.x - middle.x, spot.y - middle.y) / this.size().height;
    this.fly({ camera: to, ms: Math.min(1900, 700 + screens * 500) });
    if (this.glide) this.glide.landing = id;
    else this.motion.follow(id);
  }

  /** Accompagne un voyageur. Tant que la carte n'est pas montrée, elle s'ouvre directement sur lui. */
  private ride(id: string) {
    this.opening = this.glide = null;
    this.letters.hide();
    this.pins.hush(null);
    this.byUser = false;
    this.leaning = true;
    if (this.rides.find(id)) this.motion.ride(id, !this.shown);
    if (!this.loaded) this.opening = this.camera();
  }

  /**
   * Glisse vers un but. Il est recalculé si la place change en route : dans l'app, toucher une ligne fait partir la carte
   * ET ouvre sa fiche juste après, qui prend de la place en bas.
   */
  private glideTo(aim: () => Aim, ms: number) {
    this.glide = { id: ++this.glides, aim, until: performance.now() + ms, landing: null };
    this.slide(ms);
  }

  /** Le même `easeId` continue le mouvement au lieu de l'arrêter. */
  private slide(ms: number) {
    const { glide } = this;
    if (glide) this.map.easeTo({ ...glide.aim(), padding: this.options.padding, duration: ms, easeId: `vol-${glide.id}`, essential: true }, { glide: glide.id });
  }

  private ease(aim: () => Aim, ms: number) {
    this.opening = null;
    this.motion.stop();
    this.motion.touched = true;
    this.glideTo(aim, this.options.calm ? 0 : ms);
  }

  /** Deux appuis rapides comptent tous les deux : le second repart de l'arrivée prévue du premier. */
  private zoomBy(factor: number) {
    const { map, options, glide } = this;
    const zoom = (glide?.aim().zoom ?? map.getZoom()) + Math.log2(factor);
    const kept = Math.min(options.maxZoom, Math.max(map.getMinZoom(), zoom));
    this.ease(() => ({ ...glide?.aim(), zoom: kept }), 420);
  }

  private tilt(asked?: number) {
    const pitch = Math.min(asked ?? (this.map.getPitch() > 25 ? 0 : 62), this.pitchLimit(this.map.getZoom()));
    this.leaning = true;
    this.ease(() => ({ pitch }), 600);
  }

  private fit(points: readonly (readonly [number, number])[], maxZoom?: number, ms?: number, pitch?: number) {
    const camera = frameFor(points, this.frameSize(), maxZoom, pitch);
    if (camera) this.fly({ camera, ms }, () => this.full(frameFor(points, this.frameSize(), maxZoom, pitch) ?? camera, this.size()));
  }

  /** Toucher un groupe d'épingles rapproche toujours. */
  private openGroup(points: readonly (readonly [number, number])[], lead: readonly [number, number]) {
    const zoom = this.map.getZoom();
    this.ease(() => {
      const camera = frameFor(points, this.frameSize(), 17) ?? { lon: lead[0], lat: lead[1], zoom };
      return { center: [camera.lon, camera.lat], zoom: Math.min(this.options.maxZoom, Math.max(zoom + 1, camera.zoom)) };
    }, 700);
  }

  /** Corrige l'inclinaison pendant qu'on zoome du doigt : la ville se redresse, le globe reste droit. */
  private steer(zoom: number, pitch: number): { pitch?: number } {
    const change = Math.abs(zoom - this.lastZoom);
    this.lastZoom = zoom;
    let next = pitch;
    const scene = this.options.sceneId !== null;
    if (zoom < 9 && !scene) this.leaning = false;
    if (this.options.lean && !this.leaning && !scene && change > 0) next += (naturalPitch(zoom) - pitch) * Math.min(1, change * 1.6);
    next = Math.min(next, this.pitchLimit(zoom));
    return Math.abs(next - pitch) > 0.01 ? { pitch: next } : {};
  }

  // -------------------------------------------------------------------------
  // Vie de la carte
  // -------------------------------------------------------------------------

  private readonly wake = () => {
    this.motion.wake();
    if (document.hidden) return;
    // Les véhicules reprennent leur route au retour dans la page.
    this.map.triggerRepaint();
    this.holes.now();
  };

  private listen() {
    const { map, onEvent } = this;
    const touched = () => {
      if (this.glide) this.glide.landing = null;
      this.motion.stop();
      this.motion.touched = true;
      this.credits.close();
    };
    map.getCanvasContainer().addEventListener('pointerdown', touched, { capture: true, passive: true });
    map.getCanvasContainer().addEventListener('wheel', touched, { capture: true, passive: true });
    document.addEventListener('visibilitychange', this.wake);
    window.addEventListener('online', this.holes.now);
    if (this.options.interactive) this.listenHold(map.getCanvasContainer());
    map.on('style.load', () => {
      this.loaded = true;
      const { opening } = this;
      if (opening) map.jumpTo({ center: [opening.lon, opening.lat], zoom: opening.zoom, pitch: opening.pitch, bearing: opening.bearing }, OWN);
      this.opening = null;
      this.limitZoom();
      for (const [id, width, height] of PIN_BLOCKS) if (!map.hasImage(id)) map.addImage(id, { width, height, data: new Uint8Array(width * height * 4) });
      const pill = stopPill(this.options.theme);
      if (!map.hasImage(STOP_PILL)) map.addImage(STOP_PILL, pill.data, pill.options);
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
      const { glide } = this;
      if (!glide || (event as OwnEvent).glide !== glide.id) return;
      this.glide = null;
      this.limitZoom();
      if (glide.landing) this.motion.follow(glide.landing);
    });
    map.on('click', (event) => this.press(event));
    map.on('sourcedata', (event) => {
      if (!event.tile) return;
      if (!this.tiles++) this.firstLook = window.setTimeout(() => this.show(), FIRST_LOOK);
      if (event.sourceId !== 'slopes' || !map.getTerrain() || this.groundTimer) return;
      this.groundTimer = window.setTimeout(() => {
        this.groundTimer = 0;
        this.groundChanged();
      }, 350);
    });
    map.on('error', (event) => {
      if (/WebGL/i.test(String(event.error?.message))) onEvent({ type: 'failed', reason: 'webgl' });
      else this.holes.missed(event as { tile?: object; sourceId?: string });
    });
    map.on('webglcontextlost', () => {
      this.stopLost();
      if (this.alive) this.stopLost = afterSeconds(LOST_PATIENCE, () => onEvent({ type: 'failed', reason: 'webgl' }));
    });
    map.on('webglcontextrestored', () => {
      this.stopLost();
      this.onLost();
    });
    this.stopWatch = afterSeconds(PATIENCE, () => {
      if (!this.tiles) onEvent({ type: 'failed', reason: 'network' });
    });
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
    const rider = this.riderAt(point.x, point.y);
    if (rider) return this.onEvent({ type: 'traveller', id: rider });
    const vehicle = this.plates.hit(point.x, point.y);
    // Une plaque passe avant tout ; le nom écrit d'un arrêt, avant un véhicule qui est seulement à côté.
    const stop = vehicle?.onPlate ? null : (this.stopNamedAt(point.x, point.y) ?? (vehicle ? null : this.stopAt(point.x, point.y)));
    if (stop) return this.onEvent({ type: 'stop', id: stop });
    if (vehicle) return this.onEvent({ type: 'vehicle', id: vehicle.id });
    const dot = this.dotAt(point.x, point.y);
    if (dot) return this.onEvent({ type: 'pin', id: dot });
    this.onEvent({ type: 'press', lon: lngLat.lng, lat: lngLat.lat, zoom: this.map.getZoom() });
  }

  /** Le petit point que l'on touche : un doigt est plus gros que lui. */
  private dotAt(x: number, y: number): string | null {
    const layers = pinDots(this.options.nearZoom).flatMap(({ id }) => (this.map.getLayer(id) ? [id] : []));
    if (!layers.length || !this.options.pins.some(({ soft }) => soft)) return null;
    let best: { id: string; away: number } | null = null;
    const box: [[number, number], [number, number]] = [
      [x - DOT_TOUCH, y - DOT_TOUCH],
      [x + DOT_TOUCH, y + DOT_TOUCH],
    ];
    for (const { properties, geometry } of this.map.queryRenderedFeatures(box, { layers })) {
      if (geometry.type !== 'Point' || typeof properties.id !== 'string') continue;
      const spot = this.projector.project(geometry.coordinates[0], geometry.coordinates[1]);
      const away = spot ? Math.hypot(spot.x - x, spot.y - y) : Infinity;
      if (away < DOT_TOUCH && (!best || away < best.away)) best = { id: properties.id, away };
    }
    return best?.id ?? null;
  }

  /** Le voyageur dont on touche le véhicule. */
  private riderAt(x: number, y: number): string | null {
    let best: { id: string; away: number } | null = null;
    for (const ride of this.rides.list) {
      for (const { lon, lat } of bodyOf(ride)) {
        const spot = this.projector.project(lon, lat, ride.lift);
        const away = spot ? Math.hypot(spot.x - x, spot.y - y) : Infinity;
        if (away < RIDER_TOUCH && (!best || away < best.away)) best = { id: ride.traveller.id, away };
      }
    }
    return best?.id ?? null;
  }

  /** L'arrêt dont on touche le nom. */
  private stopNamedAt(x: number, y: number): string | null {
    if (!this.map.getLayer('stop-name')) return null;
    const id: unknown = this.map.queryRenderedFeatures([x, y], { layers: ['stop-name'] })[0]?.properties.id;
    return typeof id === 'string' ? id : null;
  }

  /** L'arrêt sous le doigt, parmi ceux que l'on voit. */
  private stopAt(x: number, y: number): string | null {
    const zoom = this.map.getZoom();
    let best: { id: string; away: number } | null = null;
    for (const { id, lon, lat, rank = 0 } of this.options.stops) {
      if (zoom < STOP_ZOOM[rank ? 0 : 1]) continue;
      const spot = this.projector.project(lon, lat, this.groundAt(lon, lat));
      if (!spot) continue;
      const away = Math.hypot(spot.x - x, spot.y - y) - rank * 3;
      if (away < STOP_TOUCH && (!best || away < best.away)) best = { id, away };
    }
    return best?.id ?? null;
  }

  /** À chaque image dessinée : tout ce qui est posé sur la carte suit. */
  private frame(fov: number) {
    const { map } = this;
    const { width, height } = this.size();
    const zoom = map.getZoom();
    this.projector.setView(width, height, fov, map.getCenter().lng);
    const moving = map.isMoving() || this.motion.running;
    this.pins.frame({ zoom, pitch: map.getPitch(), width, height, moving });
    if (this.rides.size || this.names.any) this.names.frame(width, height, this.perPixel(zoom));
    if (this.motion.travelling) this.puffs.frame(zoom, width, height, earthColors[this.options.theme].haze);
    else this.puffs.hide();
    // Suivre un bus se fait exprès au ralenti : ce n'est pas un téléphone qui peine.
    this.governor.frame(performance.now(), moving && !this.motion.pacing);
    this.keepMoving(zoom);
  }

  /** Les véhicules avancent sans qu'on y touche : l'image suivante attend qu'ils aient bougé assez pour que ça se voie. */
  private keepMoving(zoom: number) {
    if (this.redrawTimer) return;
    const { calm, vehicleId } = this.options;
    const beating = vehicleId !== null && !calm;
    const waits: number[] = [];
    const riders = this.rides.wait(calm);
    if (riders !== null) waits.push(riders);
    if (this.fleet.size && (this.fleet.moving || beating)) {
      const speed = this.fleet.topSpeed(performance.now()) / this.perPixel(zoom);
      waits.push(Math.max(REDRAW.fast, Math.min(beating ? 60 : REDRAW.slow, (1000 * STEP_PX) / Math.max(0.01, speed))));
    }
    if (!waits.length) return;
    this.redrawTimer = window.setTimeout(() => {
      this.redrawTimer = 0;
      if (this.alive && !document.hidden) this.map.triggerRepaint();
    }, Math.min(...waits));
  }

  /** Mètres dans un point de l'écran, au centre. */
  private perPixel(zoom: number): number {
    return (EARTH_KM * 1000 * Math.cos((this.map.getCenter().lat * Math.PI) / 180)) / (512 * 2 ** zoom);
  }

  private groundAt(lon: number, lat: number): number {
    return this.map.getTerrain() ? (this.map.queryTerrainElevation([lon, lat]) ?? 0) : 0;
  }

  /** Le relief a changé : immeubles, traits et véhicules se reposent dessus. */
  private groundChanged() {
    const ground = this.map.getTerrain() ? (lon: number, lat: number) => this.groundAt(lon, lat) : null;
    this.city.groundChanged();
    this.trace.setGround(ground);
    this.fleet.setGround(ground);
    this.travellers.ground = ground;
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
    if (map.terrain) map.terrain.meshSize = GROUND_MESH;
    this.groundChanged();
  }

  private snapshot(order: PictureOrder, checks = 0, quiet = 0) {
    const { map } = this;
    if (order.whole && quiet < PICTURE.quiet && checks < PICTURE.most) {
      const whole = this.shown && map.loaded() && !map.isMoving() && this.city.settled;
      this.pictureTimer = window.setTimeout(() => this.snapshot(order, checks + 1, whole ? quiet + 1 : 0), PICTURE.every);
      map.triggerRepaint();
      return;
    }
    map.once('render', () => {
      const spots = order.spots?.map(([lon, lat]) => {
        const spot = this.projector.project(lon, lat, this.groundAt(lon, lat));
        return spot && { x: spot.x, y: spot.y };
      });
      this.onEvent({ type: 'snapshot', key: order.key, data: this.picture(), spots, credit: creditLine(this.options.look === 'photo') });
    });
    map.triggerRepaint();
  }

  /** La carte telle qu'on la voit : le ciel derrière, la Terre devant. À appeler pendant qu'une image se dessine. */
  private picture(): string | null {
    const canvas = this.map.getCanvas();
    try {
      const sheet = document.createElement('canvas');
      sheet.width = canvas.width;
      sheet.height = canvas.height;
      const pen = sheet.getContext('2d')!;
      pen.fillStyle = earthColors[this.options.theme].space[1];
      pen.fillRect(0, 0, sheet.width, sheet.height);
      if (this.options.decor) pen.drawImage(this.sky, 0, 0, sheet.width, sheet.height);
      pen.drawImage(canvas, 0, 0);
      return sheet.toDataURL('image/jpeg', 0.9);
    } catch {
      // Image refusée par le navigateur : l'app se débrouille sans.
      return null;
    }
  }
}

/** Passe un calque d'une version à l'autre (jour / nuit) sans le recharger. */
function updateLayer(map: MapLibreMap, old: LayerSpecification, next: LayerSpecification) {
  const was = old as { paint?: Record<string, unknown>; layout?: Record<string, unknown>; filter?: unknown };
  const now = next as typeof was;
  if (JSON.stringify(was.filter) !== JSON.stringify(now.filter)) map.setFilter(next.id, (now.filter ?? null) as never);
  for (const [kind, set] of [['paint', 'setPaintProperty'], ['layout', 'setLayoutProperty']] as const) {
    const names = new Set([...Object.keys(was[kind] ?? {}), ...Object.keys(now[kind] ?? {})]);
    for (const name of names) {
      const value = now[kind]?.[name];
      if (JSON.stringify(value) !== JSON.stringify(was[kind]?.[name])) (map[set] as (id: string, name: string, value: unknown) => void).call(map, next.id, name, value);
    }
  }
}
