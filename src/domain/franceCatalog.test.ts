/** Le catalogue de toute la France : quelles cases lire, et quoi en garder. */
import { franceCell, franceEnough, francePlaces, franceTiles, inFranceCatalog, readFranceIndex, readFranceTile, tileBox } from './franceCatalog';

const index = readFranceIndex({ at: '2026-12-28T08:00:00.000Z', cells: ['43.5_1.5', '43.5_2', '43_1.5', '43_2', '47_-2'], sorties: ['43.5_2', '43.5_1.5-1', '43.5_1.5-0', '47_-2-3'], table: ['43.5_2-00', '43.5_2-33'] })!;
const here = { latitude: 43.77, longitude: 2.15 };
const row = (id: number, kind: string, latitude: number, longitude = 2.15) => [`n${id}`, `Lieu ${id}`, kind, latitude, longitude];

describe('catalogue de la France', () => {
  it('retrouve la case d’un point et le cadre d’une case coupée, à l’ouest de Greenwich aussi', () => {
    expect(franceCell(43.77, 2.15)).toBe('43.5_2');
    expect(franceCell(47.2, -1.55)).toBe('47_-2');
    expect(franceCell(-21.2, 55.4)).toBe('-21.5_55');
    expect(tileBox('47_-2')).toEqual({ south: 47, west: -2, size: 0.5 });
    expect(tileBox('47_-2-3')).toEqual({ south: 47.25, west: -1.75, size: 0.25 });
    expect(tileBox('-21.5_55-01')).toEqual({ south: -21.5, west: 55.125, size: 0.125 });
  });

  it('ne lit que les cases qui touchent le cercle', () => {
    expect(franceTiles(index, 'table', here, 3)).toEqual([]);
    expect(franceTiles(index, 'table', here, 17)).toEqual(['43.5_2-00']);
    expect(franceTiles(index, 'sorties', here, 30)).toEqual(['43.5_2', '43.5_1.5-1']);
  });

  it('dit quand un point n’est pas couvert', () => {
    expect(inFranceCatalog(index, here)).toBe(true);
    expect(inFranceCatalog(index, { latitude: 43.77, longitude: 2.45 })).toBe(false);
    expect(inFranceCatalog(index, { latitude: 41.9, longitude: 12.5 })).toBe(false);
  });

  it('range du plus proche au plus loin, sans doublon, sans neige si on ne l’a pas demandée', () => {
    const tile = readFranceTile({ fun: [row(1, 'pool', 43.85), row(2, 'bowling', 43.78), row(2, 'bowling', 43.78), row(3, 'pool', 43.99), row(4, 'skiShop', 43.77), row(5, 'inconnu', 43.77), 'abîmé'] })!;
    const names = (snow: boolean) => francePlaces([tile, tile], 'fun', here, 30, snow).map((place) => place.name);
    // La piscine à plus de quinze kilomètres n'en est pas.
    expect(names(false)).toEqual(['Lieu 2', 'Lieu 1']);
    expect(names(true)).toContain('Lieu 4');
  });

  it('va plus loin tant qu’il manque des tables ou une famille de commerces', () => {
    const tile = readFranceTile({ eat: [row(1, 'restaurant', 43.78)], daily: [row(2, 'bakery', 43.78)] })!;
    expect(franceEnough('eat', francePlaces([tile], 'eat', here, 3))).toBe(false);
    expect(franceEnough('daily', francePlaces([tile], 'daily', here, 3))).toBe(false);
  });

  it('refuse un index ou une case illisibles', () => {
    expect(readFranceIndex({ at: 'hier', cells: [], sorties: [], table: [] })).toBeNull();
    expect(readFranceIndex(null)).toBeNull();
    expect(readFranceTile([])).toBeNull();
  });
});
