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
