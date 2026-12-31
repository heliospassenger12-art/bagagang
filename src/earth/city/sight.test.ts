import { boxSeen, sightOf } from './sight';

const EARTH = 40075016.686;
const METRE = 1 / EARTH;

/** Une caméra droit au-dessus de `(wx, wy)`, à `height` mètres du niveau de la mer, qui voit à 30° de chaque côté. */
function above(wx: number, wy: number, height: number): number[] {
  const wide = 1 / Math.tan(Math.PI / 6);
  const eye = height * METRE;
  // Colonne par colonne, comme la carte : la profondeur est la distance qui sépare du sol visé.
  return [wide, 0, 0, 0, 0, wide, 0, 0, 0, 0, -1, -1, -wide * wx, -wide * wy, eye, eye];
}

describe('ce que la caméra voit de la ville', () => {
  const n = 2 ** 15;
  const tile = { z: 15, x: 17012, y: 11726 };
  const [wx, wy] = [(tile.x + 0.5) / n, (tile.y + 0.5) / n];

  it('voit un morceau en montagne, là où il est vraiment', () => {
    const camera = above(wx, wy, 2900);
    expect(sightOf(camera, tile, [2050, 2150], wx, wy, METRE)! * EARTH).toBeCloseTo(800, 0);
    // Un peu à l'écart : le sol à 2 100 m est hors de l'image, alors qu'au niveau de la mer il y serait.
    const beside = { ...tile, x: tile.x + 1 };
    expect(sightOf(camera, beside, [2050, 2150], wx, wy, METRE)).toBeNull();
    expect(sightOf(camera, beside, [0, 0], wx, wy, METRE)).not.toBeNull();
  });

  it('voit une station que l’on croirait derrière la caméra au niveau de la mer', () => {
    // La caméra regarde vers le haut depuis 1 900 m : tout ce qui est plus bas est derrière elle.
    const up = above(wx, wy, 1900).map((value, i) => ([10, 11, 14, 15].includes(i) ? -value : value));
    expect(sightOf(up, tile, [2050, 2150], wx, wy, METRE)).not.toBeNull();
    expect(sightOf(up, tile, [0, 0], wx, wy, METRE)).toBeNull();
  });

  it('une case hors de l’image n’est pas dessinée, sauf si son ombre y entre', () => {
    const camera = above(0, 0, 100);
    // Ici, les mesures de la case sont déjà celles de la carte, en mètres.
    const metres = camera.map((value, i) => (i < 12 ? value * METRE : value));
    const tower = [80, -5, 90, 5, 500];
    expect(boxSeen(metres, [-5, -5, 5, 5, 300], 0, [0, 0])).toBe(true);
    expect(boxSeen(metres, tower, 0, [0, 0])).toBe(false);
    expect(boxSeen(metres, tower, 0, [0, 0], [-1, 0])).toBe(true);
    // Une case vide.
    expect(boxSeen(metres, [32767, 32767, -32768, -32768, 0], 0, [0, 0])).toBe(false);
  });

  it('ne change rien à plat, et écarte ce qui est loin sur le côté', () => {
    const camera = above(wx, wy, 800);
    expect(sightOf(camera, tile, [0, 0], wx, wy, METRE)! * EARTH).toBeCloseTo(800, 0);
    expect(sightOf(camera, { ...tile, y: tile.y + 4 }, [0, 0], wx, wy, METRE)).toBeNull();
  });
});
