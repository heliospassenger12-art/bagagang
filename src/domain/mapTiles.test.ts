import { fromWorld, MAX_MAP_ZOOM, MAX_TILE_ZOOM, panned, pointAt, screenOf, toWorld, visibleTiles, zoomedAt, zoomForDelta } from './mapTiles';

const STRASBOURG = { latitude: 48.5817, longitude: 7.75056 };
const near = (a: { latitude: number; longitude: number } | null, b: typeof STRASBOURG, digits = 4) => {
  expect(a?.latitude).toBeCloseTo(b.latitude, digits);
  expect(a?.longitude).toBeCloseTo(b.longitude, digits);
};

it('un point projeté revient au même endroit', () => {
  near(fromWorld(toWorld(STRASBOURG, 16), 16), STRASBOURG);
  expect(toWorld({ latitude: 0, longitude: 0 }, 0)).toEqual({ x: 128, y: 128 });
});

it('le carreau de Strasbourg est le bon (numérotation d’OpenStreetMap)', () => {
  const tiles = visibleTiles({ center: STRASBOURG, zoom: 10 }, 10, 10);
  expect(tiles.map((tile) => `${tile.z}/${tile.x}/${tile.y}`)).toContain('10/534/353');
});

it('les carreaux couvrent toute la carte', () => {
  const tiles = visibleTiles({ center: STRASBOURG, zoom: 13.4 }, 340, 320);
  expect(Math.min(...tiles.map((tile) => tile.left))).toBeLessThanOrEqual(0);
  expect(Math.max(...tiles.map((tile) => tile.left + tile.size))).toBeGreaterThanOrEqual(340);
  expect(Math.max(...tiles.map((tile) => tile.top + tile.size))).toBeGreaterThanOrEqual(320);
});

it('confidentialité : au plus près, jamais de carreau plus précis que 16, et par groupes entiers de 2 × 2', () => {
  for (const zoom of [16, 17, MAX_MAP_ZOOM]) {
    const tiles = visibleTiles({ center: STRASBOURG, zoom }, 340, 320);
    expect(tiles.every((tile) => tile.z === MAX_TILE_ZOOM)).toBe(true);
    const keys = new Set(tiles.map((tile) => `${tile.x}/${tile.y}`));
    for (const tile of tiles) {
      const x = tile.x - (tile.x % 2);
      const y = tile.y - (tile.y % 2);
      for (const key of [`${x}/${y}`, `${x + 1}/${y}`, `${x}/${y + 1}`, `${x + 1}/${y + 1}`]) expect(keys.has(key)).toBe(true);
    }
    expect(tiles.length).toBeLessThanOrEqual(16);
  }
});

it('toucher la carte donne le point dessiné à cet endroit', () => {
  const view = { center: STRASBOURG, zoom: 15 };
  const touched = pointAt(view, 340, 320, 80, 250);
  const back = screenOf(view, 340, 320, touched!);
  expect(back.left).toBeCloseTo(80, 0);
  expect(back.top).toBeCloseTo(250, 0);
});

it('zoomer garde l’endroit sous le doigt ; glisser déplace la carte', () => {
  const view = { center: STRASBOURG, zoom: 13 };
  near(pointAt(zoomedAt(view, 340, 320, 15, 60, 60), 340, 320, 60, 60), pointAt(view, 340, 320, 60, 60)!);
  near(pointAt(panned(view, 30, -20), 340, 320, 200, 140), pointAt(view, 340, 320, 170, 160)!);
  expect(zoomedAt(view, 340, 320, 40).zoom).toBe(MAX_MAP_ZOOM);
});

it('zoom de départ : une ville entière, puis un quartier', () => {
  expect(zoomForDelta(0.08, 340)).toBeGreaterThan(12);
  expect(zoomForDelta(0.012, 340)).toBeGreaterThan(zoomForDelta(0.08, 340));
});
