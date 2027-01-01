/**
 * Le « langage » commun entre l'app et le moteur de la Terre en 3D.
 *
 * Le moteur (`src/earth/engine.ts`) tourne à part : dans la page sur le site, dans une vue web sur
 * le téléphone. L'app lui envoie des ordres (`EarthCommand`) et il répond par des nouvelles
 * (`EarthEvent`). Tout ce qui passe ici est du JSON : pas de fonction, pas d'objet compliqué.
 */

/** Jour (thème clair) ou nuit (thème sombre). */
export type EarthTheme = 'day' | 'night';
/** Terre dessinée aux couleurs de BagaGang, ou vraies photos prises du ciel. */
/** `topo` : la carte de l'IGN ; `snow` : la même, avec les pentes raides et les itinéraires d'hiver (sentiers, en France). */
export type EarthLook = 'drawn' | 'photo' | 'topo' | 'snow';

/** Zoom spécial : la Terre entière, juste à la taille de la place libre. */
export const WORLD = -1;

/** Où l'on regarde. `zoom` : `WORLD` = la Terre entière, 5 = un pays, 12 = une ville, 16 = une rue. */
export interface EarthCamera {
  lon: number;
  lat: number;
  zoom: number;
  /** Inclinaison en degrés (0 = vu du dessus). */
  pitch?: number;
  /** Direction du haut de l'écran en degrés (0 = nord). */
  bearing?: number;
}

/** Cadrer des points plutôt que viser un endroit : la carte s'ouvre avec tout à l'écran. */
export interface EarthFrame {
  points: readonly (readonly [number, number])[];
  maxZoom?: number;
  pitch?: number;
}

/** Place prise par les boutons et les fiches autour de la carte, en pixels. */
export interface EarthPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface EarthPin {
  id: string;
  lon: number;
  lat: number;
  /** Couleur de l'épingle (`#rrggbb`). */
  color: string;
  /** Nom d'icône (Ionicons) ou texte court (numéro d'étape, nombre de lieux). */
  icon?: string;
  text?: string;
  label?: string;
  /** Pastille en creux : fond clair, bord et numéro de couleur (arrivée d'un trajet). */
  hollow?: boolean;
  /** Les plus importantes gagnent quand la place manque. */
  weight?: number;
  /** `far` : vue de loin seulement ; `near` : de près seulement ; `always` : toujours affichée. */
  range?: 'far' | 'near' | 'always';
  /** Sous une épingle plus importante, elle attend que l'on s'approche au lieu d'être comptée (le globe : il y en a partout). */
  soft?: boolean;
}

/** Un trait posé sur la Terre : trajet, étapes d'un road trip, ligne de bus. */
export interface EarthLine {
  id: string;
  points: readonly (readonly [number, number])[];
  color: string;
  width?: number;
  dashed?: boolean;
  /** Trait qui suit la courbe de la Terre (avion). */
  arc?: boolean;
  /** Halo lumineux autour du trait (lignes de bus et de tram). */
  glow?: boolean;
}

export interface EarthCircle {
  lon: number;
  lat: number;
  radiusKm: number;
  color: string;
}

/** Un bus, un tram… posé sur la carte. */
export interface EarthVehicle {
  id: string;
  lon: number;
  lat: number;
  /** Direction en degrés (0 = nord) ; absente si le réseau ne la donne pas. */
  heading?: number | null;
  kind: 'bus' | 'tram' | 'metro' | 'train' | 'boat';
  /** Nom court de la ligne (« A », « 27 »). */
  line: string;
  color: string;
  textColor: string;
  /** 1 = position fraîche ; plus bas = position ancienne, le véhicule pâlit. */
  freshness?: number;
  /**
   * Le chemin qui mène à cette position, le long des rues ou des rails. Le véhicule y avance depuis l'endroit où il est
   * dessiné, en `ms` millisecondes ; sans chemin, il va tout droit. Jamais plus loin que `lon`, `lat`.
   */
  path?: readonly (readonly [number, number])[] | null;
  ms?: number;
  /** Étiquette du véhicule choisi : sa destination, puis son état (« en direct », en vert si `live`). */
  label?: string;
  note?: string;
  live?: boolean;
}

/**
 * Quelqu'un en route, dessiné par le véhicule qu'il a pris (jamais par son téléphone). Le moteur calcule où il en est
 * d'après l'heure : il attend au premier point et s'arrête au dernier.
 */
export interface EarthTraveller {
  id: string;
  kind: 'plane' | 'train' | 'coach' | 'car' | 'boat';
  /** Son chemin daté : longitude, latitude, hauteur au-dessus du sol (mètres), instant (ms). */
  track: readonly (readonly [lon: number, lat: number, metres: number, at: number])[];
  color: string;
  /** Prénom écrit à côté de lui. */
  label?: string;
  /** Le temps qu'il fait le long du trajet, heure par heure. */
  weather?: readonly EarthSky[];
  /** Radar : dessiné en petit, penché vers nous, sans son chemin. */
  small?: boolean;
  /** Radar : celui que l'on a touché ; plus grand, devant les autres, avec son chemin. */
  picked?: boolean;
  /** Couleur de sa carrosserie ; sans elle, celle du modèle. */
  paint?: string;
}

/** Le temps qu'il fait à un instant ; chaque part va de 0 à 1. */
export interface EarthSky {
  at: number;
  clouds: number;
  rain: number;
  snow: number;
  fog: number;
  storm: number;
}

/** L'heure que joue la carte (aperçu accéléré) : `from` à l'instant `at`, puis `speed` fois plus vite. */
export interface EarthClock {
  from: number;
  at: number;
  speed: number;
}

/** Un arrêt : petit point blanc sur la carte, son nom de près. */
export interface EarthStop {
  id: string;
  lon: number;
  lat: number;
  name: string;
  color?: string;
  /** 0 : visible de tout près ; 1 : arrêt de la ligne montrée ; 2 : nom écrit d'abord (terminus, arrêt choisi). */
  rank?: 0 | 1 | 2;
}

/** Réglages de la carte : tout ce qui n'est pas donné garde sa valeur. */
export interface EarthOptions {
  theme: EarthTheme;
  look: EarthLook;
  padding: EarthPadding;
  pins: readonly EarthPin[];
  /** Distance (pixels) sous laquelle deux épingles se regroupent ; 0 = jamais. */
  clusterRadius: number;
  /** Zoom à partir duquel les épingles `near` remplacent les `far`. */
  nearZoom: number;
  selectedId: string | null;
  lines: readonly EarthLine[];
  circles: readonly EarthCircle[];
  vehicles: readonly EarthVehicle[];
  /** Véhicule choisi : halo au sol et étiquette. */
  vehicleId: string | null;
  stops: readonly EarthStop[];
  travellers: readonly EarthTraveller[];
  /** Voyageur raconté : le ciel, la lumière et la météo sont les siens, et la carte peut se pencher de haut. */
  sceneId: string | null;
  /** `null` : l'heure qu'il est. */
  clock: EarthClock | null;
  /** La Terre tourne toute seule tant que personne n'y touche. */
  spin: boolean;
  /** Faux : image fixe, aucun geste. */
  interactive: boolean;
  /** `shared` : petite carte dans une page qui défile (un doigt fait défiler, deux doigts bougent la carte). */
  gestures: 'full' | 'shared';
  /** La ville se redresse toute seule quand on s'approche. */
  lean: boolean;
  /** Montagnes et collines en vrai relief quand on se penche. */
  relief: boolean;
  /** Moins de mouvements (réglage du téléphone). */
  calm: boolean;
  /** Nuages, étoiles… : seulement pour le grand globe. */
  decor: boolean;
  /** Immeubles en relief. */
  buildings: boolean;
  /** Noms des villes et des rues. */
  labels: boolean;
  minZoom: number;
  maxZoom: number;
  /** Crédits des cartes, toujours lisibles. */
  credits: boolean;
  words: EarthWords;
}

/** Les textes que le moteur écrit lui-même, donnés par l'app (`t()`). */
export interface EarthWords {
  /** Groupe d'épingles, pour VoiceOver : `{count}` et `{name}` sont remplacés. */
  cluster: string;
  /** Bouton des crédits, pour VoiceOver. */
  credits: string;
  /** Nom de la carte, pour VoiceOver. */
  map: string;
  /** Aide d'une petite carte : « Deux doigts pour bouger la carte ». */
  twoFingers: string;
  /** Couleur d'un groupe de lieux de genres différents. */
  mixedColor: string;
}

export type EarthCommand =
  | { type: 'set'; options: Partial<EarthOptions> }
  /** `voyage` : on remonte dans l'espace, on traverse les nuages et on arrive ; `name` s'affiche en grand. */
  | { type: 'fly'; camera: EarthCamera; ms?: number; voyage?: boolean; name?: string }
  | { type: 'zoomBy'; factor: number }
  /** Bascule entre vu du dessus et vu de biais. */
  | { type: 'tilt'; pitch?: number }
  | ({ type: 'fit'; ms?: number } & EarthFrame)
  /** Suit un véhicule (`null` : ne suit plus). Avec `zoom` ou `pitch`, la carte vole d'abord jusqu'à lui. */
  | { type: 'follow'; id: string | null; zoom?: number; pitch?: number }
  /** Accompagne un voyageur comme au cinéma : la carte va le chercher, le suit et tourne lentement autour de lui. */
  | { type: 'ride'; id: string }
  /**
   * Demande une image de la carte (réponse : `snapshot`), sans les épingles. `whole` : une image finie, on attend que tout
   * soit arrivé. `spots` : des points dont on veut savoir où ils tombent sur l'image.
   */
  | { type: 'snapshot'; key: string; whole?: boolean; spots?: readonly (readonly [number, number])[] };

export type EarthFailure = 'webgl' | 'script' | 'network';

export type EarthEvent =
  | { type: 'ready' }
  | { type: 'failed'; reason: EarthFailure }
  /** `settled` : le mouvement est fini. `spanKm` : largeur de ce qu'on voit. */
  | { type: 'camera'; camera: Required<EarthCamera>; spanKm: number; settled: boolean; byUser: boolean }
  | { type: 'pin'; id: string }
  | { type: 'vehicle'; id: string }
  | { type: 'stop'; id: string }
  | { type: 'traveller'; id: string }
  | { type: 'press'; lon: number; lat: number; zoom: number }
  /** Appui long sur la carte. */
  | { type: 'hold'; lon: number; lat: number }
  /** L'arrivée d'un vol. */
  | { type: 'arrived' }
  | { type: 'snapshot'; key: string; data: string | null; spots?: readonly (EarthSpot | null)[]; credit?: string };

/** Un point sur l'image, en pixels de la carte ; `null` : derrière la Terre. */
export interface EarthSpot {
  x: number;
  y: number;
}

export const DEFAULT_OPTIONS: EarthOptions = {
  theme: 'day',
  look: 'drawn',
  padding: { top: 0, right: 0, bottom: 0, left: 0 },
  pins: [],
  clusterRadius: 44,
  nearZoom: 10.5,
  selectedId: null,
  lines: [],
  circles: [],
  vehicles: [],
  vehicleId: null,
  stops: [],
  travellers: [],
  sceneId: null,
  clock: null,
  spin: false,
  interactive: true,
  gestures: 'full',
  lean: true,
  relief: true,
  calm: false,
  decor: false,
  buildings: true,
  labels: true,
  minZoom: WORLD,
  maxZoom: 18.5,
  credits: true,
  words: { cluster: '{count} · {name}', credits: '©', map: '', twoFingers: '', mixedColor: '#3D5A6C' },
};
