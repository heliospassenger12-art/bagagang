/**
 * Le « style » de la Terre : ce que MapLibre dessine lui-même (sol, eau, routes, relief, noms).
 * Les immeubles, les arbres et les nuages sont dessinés à part (`city/`, `clouds.ts`).
 *
 * Sources, toutes libres et sans clé :
 * - la « peau » du globe : fabriquée une fois pour toutes par `docs/globe/terre/` (photo NASA + fonds
 *   marins), servie par notre propre site ;
 * - rues, parcs, eau, noms : OpenStreetMap, servis par OpenFreeMap ;
 * - relief : Mapterhorn ;
 * - photos du ciel : NASA (loin), Sentinel-2 2016 par EOX (moyen), IGN en France (près).
 */
import type { ExpressionSpecification, LayerSpecification, SourceSpecification, StyleSpecification } from 'maplibre-gl';

import { earthColors, type EarthPalette } from '@/ui/earthColors';

import type { EarthLook, EarthTheme } from './protocol';

export const FONT = 'BagaGang';
/** Au-dessus de ce zoom, la peau du globe a entièrement laissé la place à la carte dessinée. */
export const SKIN_FADE = [4.4, 6.6] as const;

/** Où l'IGN a des photos du ciel : la France métropolitaine (ouest, sud, est, nord). */
export const IGN_BOUNDS = [-5.3, 41.2, 9.7, 51.2] as const;

export interface StyleSettings {
  theme: EarthTheme;
  look: EarthLook;
  labels: boolean;
  /** Adresse du dossier du moteur (textures, police), sans barre à la fin. */
  assets: string;
}

type Zoomed = readonly (readonly [number, number | string])[];

/** Valeur qui change avec le zoom. */
function byZoom(stops: Zoomed, base = 1): ExpressionSpecification {
  const out: unknown[] = ['interpolate', base === 1 ? ['linear'] : ['exponential', base], ['zoom']];
  for (const [zoom, value] of stops) out.push(zoom, value);
  return out as ExpressionSpecification;
}

/** Noms en français quand OpenStreetMap les connaît, sinon en lettres latines, sinon tels quels. */
const NAME: ExpressionSpecification = ['coalesce', ['get', 'name:fr'], ['get', 'name:latin'], ['get', 'name']];

const isClass = (...names: string[]): ExpressionSpecification => ['match', ['get', 'class'], names, true, false];
const notTunnel: ExpressionSpecification = ['!=', ['coalesce', ['get', 'brunnel'], ''], 'tunnel'];
const isLine: ExpressionSpecification = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
const all = (...tests: ExpressionSpecification[]): ExpressionSpecification => ['all', ...tests] as ExpressionSpecification;

const HEIGHTS: SourceSpecification = {
  type: 'raster-dem',
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  tileSize: 512,
  encoding: 'terrarium',
  maxzoom: 12,
};

/** Une carte libre de l'IGN, en images. */
const ignRaster = (layer: string, minzoom: number, maxzoom: number): SourceSpecification => ({
  type: 'raster',
  tiles: [`https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layer}&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}`],
  tileSize: 256,
  minzoom,
  maxzoom,
});

export function earthSources({ theme, look, assets }: StyleSettings): Record<string, SourceSpecification> {
  const sources: Record<string, SourceSpecification> = {
    skin: { type: 'raster', tiles: [`${assets}/globe/${theme}/{z}/{x}/{y}.webp`], tileSize: 256, minzoom: 0, maxzoom: 4 },
    // `maxzoom` écrit ici : la carte ne demande jamais un morceau plus précis (≈ 1 km), quoi que réponde le serveur.
    streets: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', maxzoom: 14 },
    // Deux fois la même source : une pour l'ombre des montagnes, une pour leur vrai relief.
    hills: HEIGHTS,
    slopes: HEIGHTS,
  };
  if (look === 'photo') {
    sources.nasa = {
      type: 'raster',
      tiles: ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'],
      tileSize: 256,
      maxzoom: 8,
    };
    sources.sentinel = {
      type: 'raster',
      tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
      tileSize: 256,
      minzoom: 6,
      maxzoom: 14,
    };
    sources.ign = {
      type: 'raster',
      tiles: [
        'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}',
      ],
      tileSize: 256,
      minzoom: 11,
      maxzoom: 19,
      // Seulement la France métropolitaine : ailleurs, il n'y a pas de photo.
      bounds: [...IGN_BOUNDS],
    };
  }
  if (look === 'topo' || look === 'snow') {
    sources.plan = ignRaster('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 0, 18);
    if (look === 'snow') {
      sources.steep = ignRaster('GEOGRAPHICALGRIDSYSTEMS.SLOPES.MOUNTAIN', 9, 16);
      sources.winter = ignRaster('TRACES.RANDO.HIVERNALE', 9, 16);
    }
  }
  return sources;
}

/** Une route : son bord, puis sa chaussée. */
function road(
  id: string,
  classes: string[],
  minzoom: number,
  width: Zoomed,
  colors: { fill: string; casing: string; casingWidth: Zoomed },
  extra: { dash?: number[]; casingBlur?: Zoomed; casingOpacity?: Zoomed } = {},
): LayerSpecification[] {
  const filter = all(isLine, isClass(...classes), notTunnel);
  const layout = { 'line-cap': 'round', 'line-join': 'round' } as const;
  return [
    {
      id: `${id}-casing`,
      type: 'line',
      source: 'streets',
      'source-layer': 'transportation',
      minzoom,
      filter,
      layout,
      paint: {
        'line-color': colors.casing,
        'line-width': byZoom(colors.casingWidth, 1.5),
        ...(extra.casingBlur ? { 'line-blur': byZoom(extra.casingBlur) } : {}),
        ...(extra.casingOpacity ? { 'line-opacity': byZoom(extra.casingOpacity) } : {}),
      },
    },
    {
      id,
      type: 'line',
      source: 'streets',
      'source-layer': 'transportation',
      minzoom,
      filter,
      layout,
      paint: {
        'line-color': colors.fill,
        'line-width': byZoom(width, 1.5),
        ...(extra.dash ? { 'line-dasharray': extra.dash } : {}),
      },
    },
  ];
}

function drawnLayers(c: EarthPalette, theme: EarthTheme): LayerSpecification[] {
  const night = theme === 'night';
  const appear = (from: number, to: number, opacity = 1) => byZoom([[from, 0], [to, opacity]]);
  const land = (id: string, layer: string, filter: ExpressionSpecification, color: string, opacity: ExpressionSpecification | number, minzoom = 0): LayerSpecification => ({
    id,
    type: 'fill',
    source: 'streets',
    'source-layer': layer,
    minzoom,
    filter,
    paint: { 'fill-color': color, 'fill-opacity': opacity },
  });
  return [
    { id: 'ground', type: 'background', paint: { 'background-color': c.ground } },
    {
      id: 'skin',
      type: 'raster',
      source: 'skin',
      maxzoom: SKIN_FADE[1] + 2.4,
      paint: { 'raster-opacity': byZoom([[SKIN_FADE[0], 1], [SKIN_FADE[1], 0.55], [SKIN_FADE[1] + 2.2, 0]]), 'raster-fade-duration': 250 },
    },
    land('farmland', 'landcover', isClass('farmland'), c.farmland, appear(7, 9, 0.7), 7),
    land('residential', 'landuse', isClass('residential', 'suburb', 'quarter', 'neighbourhood'), c.residential, appear(7, 9.5), 7),
    land('commercial', 'landuse', isClass('commercial', 'retail'), c.commercial, appear(10, 12), 10),
    land('industrial', 'landuse', isClass('industrial', 'garages', 'dam', 'quarry', 'railway'), c.industrial, appear(9, 11), 9),
    land('care', 'landuse', isClass('hospital'), c.care, appear(11, 13), 11),
    land('school', 'landuse', isClass('school', 'university', 'kindergarten', 'college', 'library'), c.school, appear(11, 13), 11),
    land('wood', 'landcover', isClass('wood'), c.wood, byZoom([[6, 0], [8, 0.55], [12, 0.85]]), 6),
    land('grass', 'landcover', isClass('grass'), c.grass, byZoom([[7, 0], [9, 0.55], [12, 0.9]]), 7),
    land('wetland', 'landcover', isClass('wetland'), c.wetland, appear(8, 10, 0.8), 8),
    land('rock', 'landcover', isClass('rock'), c.rock, appear(8, 10, 0.7), 8),
    land('sand', 'landcover', isClass('sand'), c.sand, appear(6, 8, 0.9), 6),
    land('ice', 'landcover', isClass('ice'), c.ice, appear(SKIN_FADE[0], SKIN_FADE[1]), 4),
    land('park', 'park', ['match', ['geometry-type'], ['MultiPolygon', 'Polygon'], true, false], c.park, byZoom([[7, 0], [9, 0.28], [14, 0.4]]), 7),
    land('cemetery', 'landuse', isClass('cemetery'), c.cemetery, appear(11, 13), 11),
    land('pitch', 'landuse', isClass('pitch', 'track', 'stadium', 'playground', 'zoo', 'theme_park'), c.pitch, appear(12, 14, 0.9), 12),
    {
      id: 'relief',
      type: 'hillshade',
      source: 'hills',
      minzoom: 4,
      paint: {
        'hillshade-method': 'igor',
        'hillshade-exaggeration': byZoom([[4, 0], [6, night ? 0.5 : 0.42], [11, night ? 0.42 : 0.34], [14, 0.22], [16, 0.1]]),
        'hillshade-shadow-color': c.hillShadow,
        'hillshade-highlight-color': c.hillLight,
        'hillshade-illumination-direction': 315,
      },
    },
    {
      id: 'water-shore',
      type: 'line',
      source: 'streets',
      'source-layer': 'water',
      minzoom: 5,
      filter: notTunnel,
      layout: { 'line-join': 'round' },
      paint: { 'line-color': c.shore, 'line-width': byZoom([[5, 1], [10, 2.5], [14, 5], [18, 12]]), 'line-blur': byZoom([[5, 0.5], [14, 2.5], [18, 5]]), 'line-opacity': appear(5, 7, night ? 0.55 : 0.9) },
    },
    {
      id: 'water',
      type: 'fill',
      source: 'streets',
      'source-layer': 'water',
      minzoom: SKIN_FADE[0],
      filter: notTunnel,
      paint: { 'fill-color': byZoom([[5, c.waterDeep], [10, c.water]]), 'fill-opacity': byZoom([[SKIN_FADE[0], 0], [SKIN_FADE[1] + 0.6, 1]]) },
    },
    {
      id: 'river',
      type: 'line',
      source: 'streets',
      'source-layer': 'waterway',
      minzoom: 6,
      filter: notTunnel,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': c.water, 'line-width': byZoom([[6, 0.5], [10, 1.4], [14, 3], [18, 14]], 1.4), 'line-opacity': appear(6, 7) },
    },
    { id: 'pier', type: 'fill', source: 'streets', 'source-layer': 'transportation', minzoom: 13, filter: ['match', ['geometry-type'], ['MultiPolygon', 'Polygon'], true, false], paint: { 'fill-color': c.pedestrian, 'fill-opacity': appear(13, 14) } },
    {
      id: 'runway',
      type: 'line',
      source: 'streets',
      'source-layer': 'aeroway',
      minzoom: 10,
      filter: isLine,
      paint: { 'line-color': c.runway, 'line-width': byZoom([[10, 1], [13, 7], [17, 50]], 1.6) },
    },
    ...road('path', ['path', 'track'], 14, [[14, 0.8], [16, 2], [19, 7]], { fill: c.path, casing: c.ground, casingWidth: [[14, 1.4], [16, 3], [19, 9]] }),
    ...road('street-service', ['service'], 14.5, [[14.5, 0.6], [16, 2.6], [19, 13]], { fill: c.road, casing: c.roadCasing, casingWidth: [[14.5, 1.2], [16, 3.8], [19, 15.5]] }),
    ...road('pedestrian', ['pedestrian'], 13.5, [[13.5, 0.8], [16, 4], [19, 20]], { fill: c.pedestrian, casing: c.roadCasing, casingWidth: [[13.5, 1.2], [16, 5], [19, 22]] }),
    ...road('street', ['minor', 'residential', 'unclassified', 'busway', 'raceway'], 12, [[12, 0.4], [14, 2], [16, 6.5], [19, 32]], { fill: c.road, casing: c.roadCasing, casingWidth: [[12, 0.9], [14, 3], [16, 8.5], [19, 36]] }),
    ...road('avenue', ['secondary', 'tertiary'], 8.5, [[8.5, 0.5], [12, 1.8], [14, 4], [16, 9.5], [19, 44]], { fill: c.road, casing: night ? c.roadMajor : c.roadCasing, casingWidth: [[8.5, 1], [12, 2.8], [14, 5.6], [16, 12], [19, 48]] }),
    ...road(
      'boulevard',
      ['primary', 'trunk'],
      6,
      [[6, 0.5], [10, 1.6], [12, 2.6], [14, 5], [16, 12], [19, 54]],
      { fill: c.roadMajor, casing: c.roadMajorCasing, casingWidth: night ? [[6, 1.4], [10, 4], [14, 9], [16, 18], [19, 66]] : [[6, 1], [10, 2.6], [12, 4], [14, 7], [16, 15], [19, 59]] },
      night ? { casingBlur: [[6, 1.5], [14, 6], [19, 16]], casingOpacity: [[6, 0.4], [12, 0.5], [16, 0.36]] } : {},
    ),
    ...road(
      'motorway',
      ['motorway'],
      5,
      [[5, 0.6], [8, 1.4], [12, 3.2], [14, 6], [16, 14], [19, 60]],
      { fill: c.motorway, casing: c.motorwayCasing, casingWidth: [[5, 1.2], [8, 2.6], [12, 5], [14, 8.4], [16, 17.5], [19, 66]] },
      night ? { casingBlur: [[5, 1], [14, 3]], casingOpacity: [[5, 0.6], [14, 0.7]] } : {},
    ),
    {
      id: 'rail',
      type: 'line',
      source: 'streets',
      'source-layer': 'transportation',
      minzoom: 9,
      filter: all(isLine, isClass('rail', 'transit'), notTunnel, ['!', ['has', 'service']]),
      paint: { 'line-color': c.rail, 'line-width': byZoom([[9, 0.5], [13, 1.2], [16, 3.4], [19, 10]], 1.4) },
    },
    {
      id: 'rail-ties',
      type: 'line',
      source: 'streets',
      'source-layer': 'transportation',
      minzoom: 14,
      filter: all(isLine, isClass('rail', 'transit'), notTunnel, ['!', ['has', 'service']]),
      paint: { 'line-color': c.railTie, 'line-width': byZoom([[14, 0.8], [16, 1.8], [19, 6]], 1.4), 'line-dasharray': [2, 2] },
    },
    {
      id: 'region',
      type: 'line',
      source: 'streets',
      'source-layer': 'boundary',
      minzoom: 5,
      maxzoom: 12,
      filter: all(['>=', ['get', 'admin_level'], 3], ['<=', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]),
      paint: { 'line-color': c.region, 'line-width': byZoom([[5, 0.6], [10, 1.4]]), 'line-dasharray': [3, 2], 'line-opacity': 0.7 },
    },
    {
      id: 'border',
      type: 'line',
      source: 'streets',
      'source-layer': 'boundary',
      minzoom: 2,
      filter: all(['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': night ? c.border : byZoom([[3, '#FFFFFF'], [6, c.border]]), 'line-width': byZoom([[2, 0.5], [5, 1.2], [10, 2.6]]), 'line-opacity': byZoom([[2, 0], [3, 0.55], [6, 0.75]]) },
    },
  ];
}

function photoLayers(c: EarthPalette): LayerSpecification[] {
  return [
    { id: 'ground', type: 'background', paint: { 'background-color': c.waterDeep } },
    { id: 'nasa', type: 'raster', source: 'nasa', maxzoom: 11, paint: { 'raster-saturation': 0.2, 'raster-brightness-min': 0.05, 'raster-contrast': 0.05 } },
    { id: 'sentinel', type: 'raster', source: 'sentinel', minzoom: 6, paint: { 'raster-opacity': byZoom([[7, 0], [8.5, 1]]), 'raster-saturation': 0.1, 'raster-brightness-min': 0.03 } },
    { id: 'ign', type: 'raster', source: 'ign', minzoom: 11, paint: { 'raster-opacity': byZoom([[11.2, 0], [12, 1]]) } },
    {
      id: 'border',
      type: 'line',
      source: 'streets',
      'source-layer': 'boundary',
      minzoom: 2,
      filter: all(['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]),
      paint: { 'line-color': '#FFFFFF', 'line-width': byZoom([[2, 0.5], [5, 1.1], [10, 2.2]]), 'line-opacity': byZoom([[2, 0], [3, 0.5], [6, 0.7]]) },
    },
  ];
}

/** La carte de l'IGN porte déjà ses noms. */
function topoLayers(c: EarthPalette, snow: boolean): LayerSpecification[] {
  return [
    { id: 'ground', type: 'background', paint: { 'background-color': c.waterDeep } },
    { id: 'plan', type: 'raster', source: 'plan' },
    ...(snow
      ? ([
          { id: 'steep', type: 'raster', source: 'steep', minzoom: 9, paint: { 'raster-opacity': 0.55 } },
          { id: 'winter', type: 'raster', source: 'winter', minzoom: 9 },
        ] satisfies LayerSpecification[])
      : []),
  ];
}

/** Les noms : au-dessus de tout le reste. */
function labelLayers(c: EarthPalette, look: EarthLook): LayerSpecification[] {
  const photo = look === 'photo';
  const ink = photo ? '#FFFFFF' : c.label;
  const halo = photo ? 'rgba(8,24,32,0.75)' : c.labelHalo;
  const soft = photo ? '#EAF3F5' : c.labelSoft;
  const text = (size: Zoomed, extra: Record<string, unknown> = {}) => ({ 'text-field': NAME, 'text-font': [FONT], 'text-size': byZoom(size), 'text-max-width': 8, 'text-padding': 4, ...extra });
  return [
    {
      id: 'name-street',
      type: 'symbol',
      source: 'streets',
      'source-layer': 'transportation_name',
      minzoom: 14.6,
      filter: all(isLine, ['any', isClass('primary', 'secondary', 'trunk'), all(['>=', ['zoom'], 16], isClass('tertiary', 'pedestrian')), all(['>=', ['zoom'], 17], isClass('minor'))]),
      layout: { ...text([[14, 10], [17, 13.5], [19, 16]], { 'symbol-placement': 'line', 'text-rotation-alignment': 'map', 'text-pitch-alignment': 'viewport', 'text-max-angle': 32, 'symbol-spacing': 420, 'text-padding': 14 }) },
      paint: { 'text-color': soft, 'text-halo-color': halo, 'text-halo-width': 1.4 },
    },
    {
      id: 'name-water',
      type: 'symbol',
      source: 'streets',
      'source-layer': 'water_name',
      minzoom: 2,
      // Au-delà, ce ne sont plus que des bassins et des fontaines.
      maxzoom: 13,
      filter: ['match', ['geometry-type'], ['Point', 'MultiPoint'], true, false],
      layout: { ...text([[2, 11], [6, 14], [14, 14]], { 'text-letter-spacing': 0.12, 'text-max-width': 7 }) },
      paint: { 'text-color': photo ? '#BFEFF3' : c.labelWater, 'text-halo-color': photo ? halo : c.labelWaterHalo, 'text-halo-width': photo ? 1.2 : 0.8, 'text-opacity': 0.92 },
    },
    {
      id: 'name-river',
      type: 'symbol',
      source: 'streets',
      'source-layer': 'waterway',
      minzoom: 10,
      filter: all(isLine, isClass('river', 'canal')),
      layout: { ...text([[10, 11], [16, 15]], { 'symbol-placement': 'line', 'text-letter-spacing': 0.14, 'symbol-spacing': 500, 'text-max-angle': 30 }) },
      paint: { 'text-color': photo ? '#BFEFF3' : c.labelWater, 'text-halo-color': photo ? halo : c.labelWaterHalo, 'text-halo-width': photo ? 1.2 : 0.8 },
    },
    {
      id: 'name-peak',
      type: 'symbol',
      source: 'streets',
      'source-layer': 'mountain_peak',
      minzoom: 9.5,
      filter: ['<=', ['get', 'rank'], 3],
      layout: { ...text([[9, 10], [14, 13]], { 'text-field': ['concat', '▲ ', NAME] }) },
      paint: { 'text-color': soft, 'text-halo-color': halo, 'text-halo-width': 1.4 },
    },
    {
      id: 'name-quarter',
      type: 'symbol',
      source: 'streets',
      'source-layer': 'place',
      minzoom: 12.5,
      maxzoom: 16.5,
      filter: isClass('suburb', 'quarter', 'neighbourhood', 'isolated_dwelling', 'hamlet', 'island'),
      layout: { ...text([[12, 11], [16, 14]], { 'text-letter-spacing': 0.06 }) },
      paint: { 'text-color': soft, 'text-halo-color': halo, 'text-halo-width': 1.6 },
    },
    {
      id: 'name-village',
      type: 'symbol',
      source: 'streets',
      'source-layer': 'place',
      minzoom: 9.5,
      maxzoom: 15,
      filter: isClass('village', 'town'),
      layout: { ...text([[9, 11], [14, 16]], { 'symbol-sort-key': ['get', 'rank'] }) },
      paint: { 'text-color': ink, 'text-halo-color': halo, 'text-halo-width': 1.6 },
    },
    {
      id: 'name-city',
      type: 'symbol',
      source: 'streets',
      'source-layer': 'place',
      minzoom: 4,
      maxzoom: 14.5,
      filter: isClass('city'),
      layout: { ...text([[4, 11.5], [8, 16], [13, 24]], { 'symbol-sort-key': ['get', 'rank'] }) },
      paint: { 'text-color': ink, 'text-halo-color': halo, 'text-halo-width': 1.8 },
    },
    {
      id: 'name-country',
      type: 'symbol',
      source: 'streets',
      'source-layer': 'place',
      minzoom: 1.8,
      maxzoom: 7.5,
      filter: isClass('country'),
      layout: { ...text([[2, 11], [4, 15], [7, 24]], { 'symbol-sort-key': ['get', 'rank'], 'text-letter-spacing': 0.04, 'text-max-width': 6 }) },
      paint: { 'text-color': '#FFFFFF', 'text-halo-color': 'rgba(9,38,52,0.72)', 'text-halo-width': 1.5, 'text-opacity': byZoom([[1.8, 0], [2.6, 0.95]]) },
    },
  ];
}

export function earthStyle(settings: StyleSettings): StyleSpecification {
  const c = earthColors[settings.theme];
  const { look } = settings;
  const topo = look === 'topo' || look === 'snow';
  const ground = look === 'photo' ? photoLayers(c) : topo ? topoLayers(c, look === 'snow') : drawnLayers(c, settings.theme);
  return {
    version: 8,
    projection: { type: ['interpolate', ['linear'], ['zoom'], 10, 'vertical-perspective', 12, 'mercator'] },
    sources: earthSources(settings),
    layers: [...ground, ...(settings.labels && !topo ? labelLayers(c, look) : [])],
    sky: {
      'sky-color': c.sky,
      'horizon-color': c.horizon,
      'fog-color': c.haze,
      'sky-horizon-blend': 0.7,
      'horizon-fog-blend': 0.7,
      'fog-ground-blend': 0.55,
      'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 4, 0.8, 7, 0],
    },
    'font-faces': { [FONT]: [{ url: `${settings.assets}/fonts/fredoka.ttf`, 'unicode-range': ['U+0020-024F', 'U+1E00-1EFF', 'U+2010-2027', 'U+20A0-20BF'] }] },
  } as StyleSpecification;
}
