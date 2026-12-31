import { nameMesh, splitName } from '../letters/mesh';
import { bounce, placeName } from '../letters/layer';
import { GLYPHS } from '../letters/glyphs';
import { buildCity, heightGuesser, unitsPerMetre, type Footprint, type TileRef } from './build';
import { inFrance } from './france';
import { BOX, SIDES, STRIDE, UNITS } from './mesh';
import { regionStyle } from './region';
import { area2, clip, contains, inset, ownership, reversed, tangled, tidy, type Ring } from './shapes';
import { Mask, plantTrees, GREEN, TREE_STRIDE } from './trees';

const tile: TileRef = { z: 15, x: 16331, y: 11800 };
const scale = unitsPerMetre(tile);
const square = (x: number, y: number, side: number): Ring => [x, y, x + side, y, x + side, y + side, x, y + side];
const house = (x: number, y: number, metres: number, more: Partial<Footprint> = {}): Footprint => ({ rings: [square(x, y, metres * scale)], height: 9, bottom: 0, kind: 'home', withRoof: false, ...more });
const piece = (footprints: Footprint[], level: 'near' | 'far' = 'near', steeples: [number, number][] = []) =>
  buildCity({ tile, level, footprints, steeples, margins: [Infinity, Infinity, Infinity, Infinity], mask: null });
/** Le point le plus haut du dessin, en mètres. */
function highest({ vertices }: { vertices: ArrayBuffer }): number {
  const view = new DataView(vertices);
  let top = 0;
  for (let at = 0; at < vertices.byteLength; at += STRIDE) top = Math.max(top, view.getUint16(at + 4, true) / 10);
  return top;
}

describe('contours', () => {
  it('aire, sens et intérieur', () => {
    const ring = square(0, 0, 10);
    expect(area2(ring) / 2).toBe(100);
    expect(area2(reversed(ring)) / 2).toBe(-100);
    expect(contains(ring, 5, 5)).toBe(true);
    expect(contains(ring, 15, 5)).toBe(false);
  });

  it('enlève les points inutiles, rétrécit, coupe au bord de la tuile', () => {
    expect(tidy([0, 0, 5, 0, 10, 0, 10, 10, 0, 10], 0.1)).toHaveLength(8);
    expect(Math.abs(area2(inset(square(0, 0, 10), 2)!) / 2)).toBeCloseTo(36, 5);
    expect(Math.abs(area2(clip(square(-5, -5, 10), 0, 0, 100, 100)) / 2)).toBeCloseTo(25, 5);
  });

  it('reconnaît un contour qui se croise', () => {
    expect(tangled([square(0, 0, 10)])).toBe(false);
    expect(tangled([[0, 0, 10, 10, 10, 0, 0, 10]])).toBe(true);
  });

  it('un immeuble à cheval sur deux tuiles n’est dessiné qu’une fois', () => {
    // Même immeuble vu des deux tuiles voisines, avec le même débord.
    const left = ownership(UNITS - 40, UNITS + 100, UNITS, 500, 500);
    const right = ownership(-40, 100, UNITS, 500, 500);
    expect([left, right].filter((owner) => owner === 'mine')).toHaveLength(1);
  });
});

describe('ville', () => {
  it('dessine chaque immeuble, avec ses murs et son toit', () => {
    const city = piece([house(1000, 1000, 12), house(3000, 3000, 20)]);
    expect(city.buildings).toBe(2);
    expect(city.indices.length).toBeGreaterThan(60);
    expect(Math.max(...city.indices)).toBeLessThan(city.vertices.byteLength / STRIDE);
    // 9 m de murs, puis le toit.
    expect(highest(city)).toBeGreaterThan(9);
    expect(highest(city)).toBeLessThan(20);
  });

  it('de loin, le même quartier est plus léger', () => {
    const many = Array.from({ length: 60 }, (_, i) => house(400 + (i % 8) * 900, 400 + Math.floor(i / 8) * 900, 14));
    expect(piece(many, 'far').indices.length).toBeLessThan(piece(many).indices.length * 0.6);
  });

  it.each(['near', 'far'] as const)('range les immeubles par cases, chacune avec sa vraie place (%s)', (level) => {
    const many = Array.from({ length: 60 }, (_, i) => house(300 + (i % 8) * 1000, 300 + Math.floor(i / 8) * 1000, 24));
    const { cells, boxes, indices, vertices } = piece(many, level);
    // Vu de près, une case de plus : les clochers.
    expect(boxes).toHaveLength((SIDES[level] ** 2 + (level === 'near' ? 1 : 0)) * BOX);
    expect(cells[0]).toBe(0);
    expect(cells[cells.length - 1]).toBe(indices.length);
    const view = new DataView(vertices);
    for (let cell = 0; cell < cells.length - 1; cell++) {
      for (let i = cells[cell]; i < cells[cell + 1]; i++) {
        const [x, y, z] = [view.getInt16(indices[i] * STRIDE, true), view.getInt16(indices[i] * STRIDE + 2, true), view.getUint16(indices[i] * STRIDE + 4, true)];
        const [left, top, right, bottom, peak] = boxes.subarray(cell * BOX);
        if (x < left || x > right || y < top || y > bottom || z > peak) throw new Error(`immeuble hors de sa case ${cell}`);
      }
    }
  });

  it('une église : la nef garde une taille de nef, le clocher monte jusqu’à la hauteur mesurée', () => {
    const cathedral = house(2000, 2000, 60, { kind: 'church', height: 142 });
    const nave = highest(piece([cathedral]));
    const whole = highest(piece([cathedral], 'near', [[2000 + 10 * scale, 2000 + 10 * scale]]));
    expect(nave).toBeLessThan(60);
    expect(whole).toBeCloseTo(142, 0);
  });

  it('hauteur inconnue : celle des voisins, jamais zéro', () => {
    const known = Array.from({ length: 12 }, (_, i) => house(1000 + i * 60, 1000, 10, { height: 18 }));
    const unknown = house(1100, 1200, 10, { height: null });
    const guess = heightGuesser([...known, unknown], scale)(unknown, 100, 7);
    expect(guess).toBeGreaterThan(14);
    expect(guess).toBeLessThan(23);
    expect(heightGuesser([unknown], scale)(unknown, 100, 7)).toBeGreaterThan(3);
  });

  it('la France a les hauteurs de l’IGN, pas ses voisins', () => {
    for (const [lon, lat] of [[-0.58, 44.84], [7.75, 48.58], [8.74, 41.92], [2.35, 48.86]]) expect(inFrance(lon, lat)).toBe(true);
    for (const [lon, lat] of [[-3.7, 40.42], [6.14, 46.2], [4.35, 50.85], [25.72, 66.5]]) expect(inFrance(lon, lat)).toBe(false);
  });

  it('chaque région a ses toits', () => {
    expect(regionStyle(-1.68, 48.11).slate).toBeGreaterThan(regionStyle(5.37, 43.3).slate);
  });

  it('plante des arbres dans les parcs seulement', () => {
    const mask = new Mask();
    expect(plantTrees(mask, scale, 1, regionStyle(2, 48))).toHaveLength(0);
    mask.fill([square(1000, 1000, 3000)], GREEN.park);
    const trees = plantTrees(mask, scale, 1, regionStyle(2, 48));
    expect(trees.length / TREE_STRIDE).toBeGreaterThan(5);
  });
});

describe('nom de la ville en lettres géantes', () => {
  it('écrit les accents et coupe un nom trop long en deux lignes', () => {
    for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZÉÈÀÇÔ’-') expect(GLYPHS[letter]).toBeDefined();
    expect(splitName('Bordeaux')).toHaveLength(1);
    expect(splitName('Saint-Germain-en-Laye').length).toBeGreaterThan(1);
    expect(nameMesh('Orléans').letters).toHaveLength(7);
  });

  it('un nom dans un alphabet inconnu n’affiche rien plutôt que des carrés', () => {
    expect(nameMesh('東京').letters).toHaveLength(0);
  });

  it('les lettres tiennent dans l’écran et se posent', () => {
    const camera = { lon: 0, lat: 45, zoom: 15.3, pitch: 64, bearing: 0 };
    const at = placeName(camera, { width: 390, height: 844, fov: 0.64 }, nameMesh('Bordeaux'));
    expect(at.ahead).toBeGreaterThan(0);
    expect(at.height).toBeGreaterThan(0);
    expect(bounce(0)).toBe(0);
    expect(bounce(1)).toBeCloseTo(1, 5);
  });
});
