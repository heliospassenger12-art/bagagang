import { sanitizeWorldPlaces, viewOfPlace } from './worldPlaces';

const row = (more: object) => ({ id: 1, name: 'Bordeaux', latitude: 44.84, longitude: -0.58, feature_code: 'PPLA', admin1: 'Nouvelle-Aquitaine', country: 'France', ...more });

describe('endroits du monde', () => {
  it('garde le nom, le point et de quoi reconnaître la ville', () => {
    expect(sanitizeWorldPlaces({ results: [row({})] })).toEqual([
      { id: 'world:1', name: 'Bordeaux', detail: 'Nouvelle-Aquitaine, France', lon: -0.58, lat: 44.84, kind: 'city' },
    ]);
  });

  it('un pays s’écrit seul et se regarde de haut', () => {
    const [italy] = sanitizeWorldPlaces({ results: [row({ name: 'Italie', country: 'Italie', admin1: undefined, feature_code: 'PCLI' })] });
    expect(italy).toMatchObject({ name: 'Italie', detail: '', kind: 'country' });
    expect(viewOfPlace('country').zoom).toBeLessThan(viewOfPlace('city').zoom);
  });

  it('écarte ce qui est incomplet, inconnu ou en double', () => {
    const results = [row({}), row({ id: 2 }), row({ id: 3, name: '' }), row({ id: 4, latitude: 'x' }), row({ id: 5, feature_code: 'BLDG' }), null, row({ id: 6, name: 'Lyon' })];
    expect(sanitizeWorldPlaces({ results }).map((place) => place.name)).toEqual(['Bordeaux', 'Lyon']);
    expect(sanitizeWorldPlaces(null)).toEqual([]);
    expect(sanitizeWorldPlaces({ results: 'non' })).toEqual([]);
  });

  it('la ville de l’app passe avant ses homonymes', () => {
    const results = [
      row({ id: 1, name: 'Brest', admin1: 'Brest', country: 'Biélorussie', country_code: 'BY' }),
      row({ id: 2, name: 'Brest', admin1: 'Bretagne', country_code: 'FR' }),
      row({ id: 3, name: 'Brest', admin1: 'Une autre région', country_code: 'FR' }),
    ];
    const isOurs = (name: string, country: string) => name === 'Brest' && country === 'FR';
    expect(sanitizeWorldPlaces({ results }, 6, isOurs).map(({ id }) => id)).toEqual(['world:2', 'world:1', 'world:3']);
    expect(sanitizeWorldPlaces({ results }, 1, isOurs).map(({ detail }) => detail)).toEqual(['Bretagne, France']);
    expect(sanitizeWorldPlaces({ results }).map(({ id }) => id)).toEqual(['world:1', 'world:2', 'world:3']);
  });

  it('s’arrête au nombre demandé', () => {
    const results = Array.from({ length: 9 }, (_, i) => row({ id: i, name: `Ville ${i}` }));
    expect(sanitizeWorldPlaces({ results }, 4)).toHaveLength(4);
  });
});
