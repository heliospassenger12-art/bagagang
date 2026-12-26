/**
 * Couleurs de la Terre en 3D (« Le globe » et toutes les cartes), de jour et de nuit.
 *
 * Comme `globeColors`, ce sont des couleurs d'illustration : la mer couleur lagon, le sol sable,
 * les toits corail. Le moteur (`src/earth`) les lit ici ; aucun autre fichier n'en contient.
 */
export interface EarthPalette {
  /** Ciel derrière le globe, du haut vers le bas. */
  space: readonly [string, string, string];
  star: string;
  /** Halo d'atmosphère autour du globe. */
  halo: string;
  /** Ciel à l'horizon quand on se penche au-dessus d'une ville. */
  sky: string;
  horizon: string;
  haze: string;
  ground: string;
  wood: string;
  grass: string;
  park: string;
  parkLine: string;
  farmland: string;
  sand: string;
  ice: string;
  rock: string;
  wetland: string;
  residential: string;
  commercial: string;
  industrial: string;
  care: string;
  school: string;
  pitch: string;
  cemetery: string;
  water: string;
  waterDeep: string;
  shore: string;
  road: string;
  roadCasing: string;
  roadMajor: string;
  roadMajorCasing: string;
  motorway: string;
  motorwayCasing: string;
  path: string;
  pedestrian: string;
  rail: string;
  railTie: string;
  runway: string;
  border: string;
  region: string;
  hillShadow: string;
  hillLight: string;
  /** Immeubles vus de loin (avant les façades détaillées). */
  block: string;
  label: string;
  labelHalo: string;
  labelSoft: string;
  labelWater: string;
  labelWaterHalo: string;
  labelPark: string;
  /** Nom géant de la ville : bas et haut de la face, puis l'épaisseur. */
  letters: { low: string; high: string; side: string };
  /** Immeubles détaillés. */
  city: {
    /** Façades de pierre claire, puis des immeubles modernes. */
    walls: readonly string[];
    modern: readonly string[];
    /** Toits de tuiles, d'ardoise, puis toits plats. */
    tiles: readonly string[];
    slate: readonly string[];
    flat: readonly string[];
    stone: string;
    factory: string;
    window: string;
    windowLit: readonly string[];
    shop: string;
    /** Volets et stores des boutiques. */
    shutters: readonly string[];
    awnings: readonly string[];
    trees: readonly string[];
    trunk: string;
    shadow: string;
    /** Lumière du soleil (ou de la lune) et lumière du ciel. */
    sun: string;
    ambient: string;
  };
  /** Bus, trams et bateaux (leur caisse prend la couleur de la ligne). */
  vehicle: {
    glass: string;
    trim: string;
    dark: string;
    /** Phares et vitres allumées, feux arrière, girouette. */
    front: string;
    tail: string;
    sign: string;
  };
}

export const earthColors: Record<'day' | 'night', EarthPalette> = {
  day: {
    space: ['#071A33', '#0B2F4F', '#0F4A66'],
    star: '#FFFFFF',
    halo: '#8FE6F2',
    sky: '#6CC6E8',
    horizon: '#FFF0D2',
    haze: '#E9F3EC',
    ground: '#F3EAD6',
    wood: '#A5CE86',
    grass: '#C6E2A0',
    park: '#B4DC92',
    parkLine: '#8FC06E',
    farmland: '#EFE7C2',
    sand: '#F8E4B4',
    ice: '#F5FBFD',
    rock: '#DFD6C8',
    wetland: '#C3DEBB',
    residential: '#F0E5D2',
    commercial: '#F6E4CE',
    industrial: '#E9E2D8',
    care: '#F8E0D6',
    school: '#F7ECCB',
    pitch: '#9ED284',
    cemetery: '#BED8A6',
    water: '#45B7C3',
    waterDeep: '#2A9FB0',
    shore: '#A6E5DE',
    road: '#FFFFFF',
    roadCasing: '#E0D3BC',
    roadMajor: '#FFFDF7',
    roadMajorCasing: '#D9C7A6',
    motorway: '#FFD27A',
    motorwayCasing: '#EBA64E',
    path: '#E3CFA9',
    pedestrian: '#FBF5E8',
    rail: '#B9B0A3',
    railTie: '#EDE6DA',
    runway: '#DCD5C9',
    border: '#8C6E9E',
    region: '#B9A5B8',
    hillShadow: '#5B4A63',
    hillLight: '#FFF9E6',
    block: '#EAD9BF',
    label: '#17343D',
    labelHalo: '#FFFBF2',
    labelSoft: '#5C6A6B',
    labelWater: '#0A5D6B',
    labelWaterHalo: '#A9E4E2',
    labelPark: '#3E7A3A',
    letters: { low: '#FFC23F', high: '#FFE9AE', side: '#F2603F' },
    city: {
      walls: ['#FBEBCF', '#F8E1BC', '#FDF2E0', '#F4D6B2', '#F7CFB6', '#FAE3A8', '#F1DECB', '#FFF6E6'],
      modern: ['#F3F1EA', '#E5ECEC', '#DDE7EA', '#F5EEE2', '#E9E4DA'],
      tiles: ['#E2906C', '#DC8461', '#E9A585', '#D67B58', '#EDB497', '#DF8D69'],
      slate: ['#8796A3', '#7B8B99', '#94A2AD', '#6F8190'],
      flat: ['#E6DCCB', '#DDD3C3', '#ECE4D6', '#D6D2C9'],
      stone: '#F2E3C6',
      factory: '#E4E2DB',
      window: '#5E8794',
      windowLit: ['#FFE2A0', '#FFD27A'],
      shop: '#3F6A78',
      shutters: ['#5C999E', '#8CA3B3', '#9EB38F', '#CCB89E'],
      awnings: ['#F26B47', '#1A8C99', '#FAC754'],
      trees: ['#6DB257', '#7FC162', '#5FA550', '#93CB6C', '#569A52'],
      trunk: '#9A6B45',
      shadow: '#3B3553',
      sun: '#FFF3DA',
      ambient: '#DDE4F0',
    },
    vehicle: { glass: '#27434F', trim: '#FFF8EA', dark: '#2B3338', front: '#FFF1C4', tail: '#E2452F', sign: '#FFB43C' },
  },
  night: {
    space: ['#03060F', '#0A1026', '#1A1740'],
    star: '#FFFFFF',
    halo: '#3FC4D6',
    sky: '#0C1436',
    horizon: '#5B3A78',
    haze: '#4A3A7E',
    ground: '#151E33',
    wood: '#14303A',
    grass: '#183841',
    park: '#173A42',
    parkLine: '#24555A',
    farmland: '#172339',
    sand: '#262B40',
    ice: '#33456A',
    rock: '#1D2740',
    wetland: '#16323E',
    residential: '#172137',
    commercial: '#1B2340',
    industrial: '#1A2238',
    care: '#241F3C',
    school: '#1F2440',
    pitch: '#1D4A4A',
    cemetery: '#183639',
    water: '#0D4C5F',
    waterDeep: '#083646',
    shore: '#1E7F8C',
    road: '#36456B',
    roadCasing: '#1A2440',
    roadMajor: '#4B5A86',
    roadMajorCasing: '#FFB45E',
    motorway: '#FFC06B',
    motorwayCasing: '#8A4E2F',
    path: '#33415F',
    pedestrian: '#2A3553',
    rail: '#465479',
    railTie: '#1B2540',
    runway: '#2A3654',
    border: '#8E7BC4',
    region: '#4C4A78',
    hillShadow: '#050915',
    hillLight: '#5F79B0',
    block: '#28314F',
    label: '#F4F8FA',
    labelHalo: '#0A1226',
    labelSoft: '#A9B7D0',
    labelWater: '#7FD6DE',
    labelWaterHalo: '#083646',
    labelPark: '#7CC7A4',
    letters: { low: '#FFB84D', high: '#FFF1C9', side: '#E0466B' },
    city: {
      walls: ['#55568C', '#4C5085', '#5E5C94', '#594F80', '#655787', '#5B588E', '#4E5786', '#67639A'],
      modern: ['#4A5C93', '#43568D', '#52659C', '#455185', '#566499'],
      tiles: ['#7E4F78', '#754870', '#875880', '#6E446B', '#8D5F85', '#7A4C74'],
      slate: ['#45568A', '#3F5082', '#4D5E93', '#3B4B7B'],
      flat: ['#444F82', '#3F4A7B', '#4A568B', '#3D4777'],
      stone: '#6A6596',
      factory: '#2F3A5E',
      window: '#1C2444',
      windowLit: ['#FFD98A', '#FFB85C', '#FFE9B8'],
      shop: '#FFC978',
      shutters: ['#1C3157', '#2A3462', '#2F394F', '#3D3B57'],
      awnings: ['#7A3A45', '#17405A', '#7D6440'],
      trees: ['#2B7A70', '#338A7E', '#266D67', '#3D9A8C', '#22645F'],
      trunk: '#3A2F45',
      shadow: '#04060F',
      sun: '#A9BCFF',
      ambient: '#939CE0',
    },
    vehicle: { glass: '#2A335A', trim: '#8E93C6', dark: '#141A30', front: '#FFDF9A', tail: '#FF4A38', sign: '#FFB43C' },
  },
};

/** Le ciel et la lumière autour d'un voyageur en route, selon la hauteur du soleil (degrés). */
export interface SkyMood {
  height: number;
  /** Ciel au-dessus de nous, à l'horizon, et lueur du côté du soleil. */
  zenith: string;
  /** À mi-hauteur : la partie du ciel qu’on voit le plus. */
  middle: string;
  horizon: string;
  glow: string;
  /** Lumière reçue : du soleil (ou de la lune), du ciel, du sol. */
  sun: string;
  sky: string;
  ground: string;
  /** Voile posé sur la carte, et sa force (0 à 1). */
  veil: string;
  veiled: number;
  cloud: string;
  /** Vitres et phares allumés (0 à 1), étoiles (0 à 1). */
  lit: number;
  stars: number;
}

/** Du plein jour à la nuit : entre deux lignes, on mélange. */
export const skyMoods: readonly SkyMood[] = [
  { height: 28, zenith: '#1F7FD0', middle: '#6FC3EE', horizon: '#D6F3F8', glow: '#FFF6DC', sun: '#FFF3DC', sky: '#A9C9DD', ground: '#94897A', veil: '#FFFFFF', veiled: 0, cloud: '#FFFFFF', lit: 0, stars: 0 },
  { height: 13, zenith: '#2A82CC', middle: '#7FC4E8', horizon: '#E4F2EA', glow: '#FFE9B4', sun: '#FFEBC8', sky: '#A8C4DA', ground: '#98897A', veil: '#FFF3D6', veiled: 0.02, cloud: '#FFFDF8', lit: 0, stars: 0 },
  { height: 6, zenith: '#3E82C0', middle: '#A6C4D8', horizon: '#FFE3B4', glow: '#FFC76A', sun: '#FFD59A', sky: '#A6B6D0', ground: '#98806A', veil: '#FFB45E', veiled: 0.1, cloud: '#FFEBD2', lit: 0.12, stars: 0 },
  { height: 0.5, zenith: '#3B5AA0', middle: '#C98AA8', horizon: '#FFA56A', glow: '#FF7A45', sun: '#FFA469', sky: '#8C89B4', ground: '#80604F', veil: '#E8784E', veiled: 0.17, cloud: '#FFC2A4', lit: 0.6, stars: 0 },
  { height: -4, zenith: '#1F2F6B', middle: '#6E5AA4', horizon: '#E58A86', glow: '#F0607A', sun: '#B98AA8', sky: '#6D74AE', ground: '#4A4066', veil: '#5A3F7E', veiled: 0.24, cloud: '#C08CAC', lit: 1, stars: 0.3 },
  { height: -9, zenith: '#0B1843', middle: '#1F3272', horizon: '#4A60A6', glow: '#5A5FA6', sun: '#8FA4E0', sky: '#4F62A2', ground: '#27315A', veil: '#1A2358', veiled: 0.16, cloud: '#6F7FB4', lit: 1, stars: 0.85 },
  { height: -16, zenith: '#050D26', middle: '#101F4E', horizon: '#2A4585', glow: '#2E4585', sun: '#8198DA', sky: '#46589A', ground: '#1D274C', veil: '#0C1540', veiled: 0.1, cloud: '#5C6DA6', lit: 1, stars: 1 },
];

/** Ciel couvert, de jour puis de nuit ; pluie et neige. */
export const roughSky = { day: '#B9C6CE', night: '#2B3550', rain: '#DCEBF4', snow: '#FFFFFF' };

/** Feux d'un avion, d'un bateau et des phares ; traînée derrière lui. */
export const rideLights = { left: '#FF3B3B', right: '#36E27A', white: '#FFFFFF', front: '#FFE9B0', back: '#FF4530', trail: '#FFFFFF', foam: '#F4FCFF' };

/** Le ciel pour une hauteur du soleil donnée (degrés). */
export function skyMoodAt(height: number): SkyMood {
  const last = skyMoods.length - 1;
  if (height >= skyMoods[0].height) return skyMoods[0];
  if (height <= skyMoods[last].height) return skyMoods[last];
  const i = skyMoods.findIndex((mood) => mood.height <= height);
  const [day, dusk] = [skyMoods[i - 1], skyMoods[i]];
  const t = (day.height - height) / (day.height - dusk.height);
  const out: Record<string, string | number> = {};
  for (const [name, from] of Object.entries(day)) {
    const to = dusk[name as keyof SkyMood];
    out[name] = typeof from === 'number' ? from + ((to as number) - from) * t : mixHex(from, to as string, t);
  }
  return out as unknown as SkyMood;
}

/** Mélange deux couleurs `#rrggbb` ; `t` de 0 à 1. */
export function mixHex(from: string, to: string, t: number): string {
  const [a, b] = [from, to].map((hex) => parseInt(hex.slice(1), 16));
  const part = (shift: number) => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * t);
  return `#${((part(16) << 16) | (part(8) << 8) | part(0)).toString(16).padStart(6, '0')}`;
}
