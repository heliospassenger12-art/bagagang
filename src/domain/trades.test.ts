/** Les boutiques et les activités d'une station : ce que la carte écrit, et rien de plus. */
import { placesFromOverpass } from './places';
import { decodeCatalogPlace, encodeCatalogPlace } from './tripCatalog';
import { tradeOf } from './trades';

const node = (id: number, tags: Record<string, string>) => ({ type: 'node', id, lat: 44.69, lon: 6.32, tags });
const read = (...tags: Record<string, string>[]) => placesFromOverpass({ elements: tags.map((one, index) => node(index + 1, one)) }, 'resort');

describe('métiers d’une station', () => {
  it('reconnaît les boutiques et les activités du village', () => {
    expect(tradeOf({ shop: 'sports' })).toBe('sportshop');
    expect(tradeOf({ shop: 'bakery' })).toBe('bakery');
    expect(tradeOf({ shop: 'gift' })).toBe('gifts');
    expect(tradeOf({ amenity: 'pharmacy' })).toBe('pharmacy');
    expect(tradeOf({ amenity: 'bench' })).toBeNull();
    expect(tradeOf({ shop: 'vacant' })).toBeNull();
  });

  it('une boutique est une boutique, avec son site ; un restaurant reste dans « Bien manger »', () => {
    const [shop, table] = [read({ shop: 'bakery', name: 'Chez Lou', 'contact:website': 'http://chez-lou.test' }), read({ amenity: 'restaurant', name: 'La Table' })];
    expect(shop).toMatchObject([{ kind: 'localShop', topKind: 'bakery', website: 'https://chez-lou.test/' }]);
    expect(table).toEqual([]);
  });

  it('sans nom : une laverie se garde, une boutique de vêtements non, un lieu privé jamais', () => {
    expect(read({ shop: 'laundry' })).toHaveLength(1);
    expect(read({ shop: 'clothes' })).toEqual([]);
    expect(read({ leisure: 'swimming_pool', access: 'private' })).toEqual([]);
  });

  it('le métier et le menu se gardent dans la ligne du catalogue', () => {
    const [shop] = read({ shop: 'ski', name: 'Ski Set' }, { shop: 'gift', name: 'Souvenirs' }).slice(-1);
    const back = decodeCatalogPlace(encodeCatalogPlace({ ...shop!, menu: 'https://menu.test/carte' }));
    expect(back).toMatchObject({ kind: 'localShop', topKind: 'gifts', menu: 'https://menu.test/carte' });
    expect(decodeCatalogPlace(['n1', 'X', 'localShop', 44, 6, '', '', '', '', '', '', '', '', '', 0, '', 'martien', 'http://x y'])).not.toHaveProperty('topKind');
  });

  it('lit la page du menu d’un restaurant', () => {
    const [place] = placesFromOverpass({ elements: [node(1, { amenity: 'restaurant', name: 'Chez Zoé', 'website:menu': 'https://zoe.test/menu' })] });
    expect(place).toMatchObject({ menu: 'https://zoe.test/menu' });
  });
});
