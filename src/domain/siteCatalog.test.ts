/** Le catalogue livré avec le site : quelles cases lire, et quoi en garder. */
import { siteCell, siteEnough, sitePlaces, siteTiles, inSiteCatalog, readSiteIndex, readSiteTile, tileBox } from './siteCatalog';

const index = readSiteIndex({ at: '2026-12-28T08:00:00.000Z', cells: ['43.5_1.5', '43.5_2', '43_1.5', '43_2', '47_-2'], sorties: ['43.5_2', '43.5_1.5-1', '43.5_1.5-0', '47_-2-3'], table: ['43.5_2-00', '43.5_2-33'] })!;
const here = { latitude: 43.77, longitude: 2.15 };
const row = (id: number, kind: string, latitude: number, longitude = 2.15) => [`n${id}`, `Lieu ${id}`, kind, latitude, longitude];

describe('catalogue du site', () => {
  it('retrouve la case d’un point et le cadre d’une case coupée, à l’ouest de Greenwich aussi', () => {
    expect(siteCell(43.77, 2.15, 0.5)).toBe('43.5_2');
    expect(siteCell(47.2, -1.55, 0.5)).toBe('47_-2');
    expect(siteCell(-21.2, 55.4, 0.5)).toBe('-21.5_55');
    expect(tileBox('47_-2', 0.5)).toEqual({ south: 47, west: -2, size: 0.5 });
    expect(tileBox('47_-2-3', 0.5)).toEqual({ south: 47.25, west: -1.75, size: 0.25 });
    expect(tileBox('-21.5_55-01', 0.5)).toEqual({ south: -21.5, west: 55.125, size: 0.125 });
  });

  it('ne lit que les cases qui touchent le cercle', () => {
    expect(siteTiles(index, 'table', here, 3)).toEqual([]);
    expect(siteTiles(index, 'table', here, 17)).toEqual(['43.5_2-00']);
    expect(siteTiles(index, 'sorties', here, 30)).toEqual(['43.5_2', '43.5_1.5-1']);
  });

  it('dit quand un point n’est pas couvert', () => {
    expect(inSiteCatalog(index, here)).toBe(true);
    expect(inSiteCatalog(index, { latitude: 43.77, longitude: 2.45 })).toBe(false);
    expect(inSiteCatalog(index, { latitude: 41.9, longitude: 12.5 })).toBe(false);
  });

  it('range du plus proche au plus loin, sans doublon, sans neige si on ne l’a pas demandée', () => {
    const tile = readSiteTile({ fun: [row(1, 'pool', 43.85), row(2, 'bowling', 43.78), row(2, 'bowling', 43.78), row(3, 'pool', 43.99), row(4, 'skiShop', 43.77), row(5, 'inconnu', 43.77), 'abîmé'] })!;
    const names = (snow: boolean) => sitePlaces([tile, tile], 'fun', here, 30, snow).map((place) => place.name);
    // La piscine à plus de quinze kilomètres n'en est pas.
    expect(names(false)).toEqual(['Lieu 2', 'Lieu 1']);
    expect(names(true)).toContain('Lieu 4');
  });

  it('les plus grands stades d’abord : les petits terrains voisins ne prennent pas leur place', () => {
    const small = Array.from({ length: 70 }, (_, at) => row(at, 'stadium', 43.771));
    const big = ['q1', 'Grand Stade', 'stadium', 43.9, 2.15, 't', '', '', '', 'Q1', '', '', '', 'football', 40000];
    const found = sitePlaces([readSiteTile({ sport: [...small, big] })!], 'sport', here, 30);
    expect(found).toHaveLength(60);
    expect(found[0]).toMatchObject({ id: 'wikidata:Q1', name: 'Grand Stade' });
  });

  it('dans une grande ville, garde aussi les tables d’un régime ou d’une cuisine rares, un peu plus loin', () => {
    const near = Array.from({ length: 300 }, (_, at) => [...row(at, 'restaurant', 43.7701 + at / 1e6), 'P']);
    const far = [[...row(900, 'restaurant', 43.785), 'Z'], [...row(901, 'restaurant', 43.785), '+'], [...row(902, 'restaurant', 43.785), 'P'], row(903, 'restaurant', 43.785)];
    const found = sitePlaces([readSiteTile({ eat: [...near, ...far] })!], 'eat', here, 3).map((place) => place.name);
    expect(found).toHaveLength(252);
    expect(found.slice(-2)).toEqual(['Lieu 900', 'Lieu 901']);
  });

  it('une cuisine rare déjà dans la case lue compte jusqu’à 15 km, une table ordinaire non', () => {
    const tile = readSiteTile({ eat: [row(1, 'restaurant', 43.771), [...row(2, 'restaurant', 43.83), 'Z'], row(3, 'restaurant', 43.83), [...row(4, 'restaurant', 43.95), 'Z']] })!;
    expect(sitePlaces([tile], 'eat', here, 3).map((place) => place.name)).toEqual(['Lieu 1', 'Lieu 2']);
  });

  it('va plus loin tant qu’il manque des tables ou une famille de commerces', () => {
    const tile = readSiteTile({ eat: [row(1, 'restaurant', 43.78)], daily: [row(2, 'bakery', 43.78)] })!;
    expect(siteEnough('eat', sitePlaces([tile], 'eat', here, 3), here, 3)).toBe(false);
    expect(siteEnough('daily', sitePlaces([tile], 'daily', here, 3), here, 3)).toBe(false);
    // Quarante cuisines rares au loin ne valent pas quarante tables à côté.
    const far = readSiteTile({ eat: Array.from({ length: 60 }, (_, at) => [...row(at, 'restaurant', 43.82), 'ABCDEFGHIJ'[at % 10]!]) })!;
    expect(siteEnough('eat', sitePlaces([far], 'eat', here, 3), here, 3)).toBe(false);
  });

  it('le monde entier : partout couvert, en cases de quatre degrés, des deux côtés de la ligne de date', () => {
    const world = readSiteIndex({ at: '2026-12-21T00:00:00.000Z', world: true, sorties: ['32_136', '-20_176', '-20_-180-0', '-20_-180-1'], table: [] })!;
    expect(inSiteCatalog(world, { latitude: 35.01, longitude: 135.77 })).toBe(true);
    expect(siteTiles(world, 'sorties', { latitude: 35.01, longitude: 135.77 }, 30)).toEqual(['32_136']);
    expect(siteTiles(world, 'sorties', { latitude: -18.9, longitude: 179.9 }, 30)).toEqual(['-20_176', '-20_-180-0']);
  });

  it('refuse un index ou une case illisibles', () => {
    expect(readSiteIndex({ at: 'hier', cells: [], sorties: [], table: [] })).toBeNull();
    expect(readSiteIndex(null)).toBeNull();
    expect(readSiteTile([])).toBeNull();
  });
});
