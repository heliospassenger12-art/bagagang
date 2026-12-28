import { familiesOf, inFamily, FAMILIES, isExploreKey, kindsIn, placesInFamily, searchRanked, snowyFor } from './families';
import { isCompanionOnly } from './companions';
import { DAILY_KINDS, rankPlaces, type Place, type PlaceKind } from './places';

const place = (name: string, kind: PlaceKind, more: Partial<Place> = {}): Place => ({
  id: `${kind}-${name}`, city: '', name, kind, themes: [], latitude: 45.9, longitude: 6.12, durationMin: null, price: null, escaleStars: null, source: 'osm', ...more,
} as Place);
const ranked = (places: Place[]) => rankPlaces(places, { profiles: [], anchor: null, radiusKm: 30 });

const KINDS: PlaceKind[] = [
  'monument', 'museum', 'church', 'park', 'viewpoint', 'market', 'restaurant', 'pizzeria', 'streetFood', 'gelateria', 'cafe', 'bar', 'neighborhood', 'experience', 'shopping', 'beach',
  'waterSport', 'swimming', 'harbor', 'themePark', 'waterPark', 'zoo', 'aquarium', 'bowling', 'miniGolf', 'escapeGame', 'arcade', 'cinema', 'theatre', 'opera', 'golf', 'spa', 'themedShop',
  'gym', 'iceRink', 'skiShop', 'skiSchool', 'sledRun', 'sleighRide', 'nordicSki', 'snowshoe', 'skiTour', 'iceSkating', 'snowPark', 'zipLine', 'paragliding', 'skydiving', 'bungee',
  'viaFerrata', 'adventurePark', 'climbing', 'karting', 'indoorPlay', 'pool', 'library', 'artsCentre', 'horseRiding', 'winery', 'farmShop', 'guide', 'travelAgency',
];

describe('familles d’Explorer', () => {
  it('chaque genre de lieu proposé a sa famille', () => {
    expect(KINDS.filter((kind) => !isCompanionOnly(kind) && !FAMILIES.some((key) => inFamily(key, place('x', kind))))).toEqual([]);
    expect(DAILY_KINDS.filter((kind) => FAMILIES.some((key) => inFamily(key, place('x', kind))))).toEqual([]);
  });

  it('montre seulement les familles qui ont un lieu, la plus utile devant', () => {
    const list = ranked([place('Musée', 'museum'), place('Chez Lou', 'restaurant'), place('Le lac', 'beach'), place('Patinoire', 'iceRink')]);
    expect(familiesOf(list, 'city', 'none')).toEqual(['see', 'eat', 'nature', 'fun', 'relax']);
    expect(familiesOf(list, 'beach', 'none')[0]).toBe('nature');
    expect(familiesOf(list, 'ski', 'first')[0]).toBe('snow');
    expect(familiesOf(list, 'city', 'some')).toEqual(['see', 'eat', 'nature', 'snow', 'fun', 'relax']);
  });

  it('ne parle de neige qu’au ski, ou l’hiver là où il y en a', () => {
    const pistes = ranked(['a', 'b', 'c', 'd', 'e'].map((name) => place(name, 'sledRun')));
    expect(snowyFor('city', false, '2026-12-30', pistes)).toBe('some');
    expect(snowyFor('city', false, '2027-07-14', pistes)).toBe('none');
    expect(snowyFor('city', false, '2026-12-30', ranked([place('Patinoire', 'iceRink')]))).toBe('none');
    expect(snowyFor('city', true, '2027-07-14', [])).toBe('first');
    expect(snowyFor('ski', false, '2027-02-01', [])).toBe('first');
  });

  it('cherche dans le nom et le genre, sans accent, le début du nom devant', () => {
    const list = ranked([place('Café du Château', 'cafe'), place('Château d’Annecy', 'monument'), place('Palais de l’Isle', 'monument')]);
    const words = (one: Place) => (one.kind === 'monument' ? 'Monument' : 'Café');
    expect(searchRanked(list, 'chateau', words).map((entry) => entry.place.name)).toEqual(['Château d’Annecy', 'Café du Château']);
    expect(searchRanked(list, 'monument', words)).toHaveLength(2);
    expect(searchRanked(list, 'atea', words)).toEqual([]);
    expect(searchRanked(list, '  ', words)).toEqual([]);
  });

  it('trie une famille par genre, seulement s’il y en a plusieurs', () => {
    const list = ranked([place('A', 'museum'), place('B', 'museum'), place('C', 'church')]);
    expect(kindsIn(list, (one) => one.kind)).toEqual([{ label: 'museum', count: 2 }, { label: 'church', count: 1 }]);
    expect(kindsIn(list.slice(0, 1), (one) => one.kind)).toEqual([]);
  });

  it('« Se détendre » : salles de sport et bibliothèques derrière les spas, sauf pour qui aime le sport', () => {
    const near = { latitude: 45.9, longitude: 6.12 };
    const list = [place('Salle', 'gym', { themes: ['fitness'] }), place('Bibliothèque', 'library', { latitude: 45.91 }), place('Hammam', 'spa', { latitude: 45.95 })];
    const names = (themes: Place['themes']) =>
      placesInFamily('relax', rankPlaces(list, { profiles: [{ userId: 'u1', themes, wishes: [], shared: true }], anchor: near, radiusKm: 30 })).map((entry) => entry.place.name);
    expect(names([])).toEqual(['Hammam', 'Salle', 'Bibliothèque']);
    expect(names(['fitness'])).toEqual(['Salle', 'Hammam', 'Bibliothèque']);
  });

  it('ne reconnaît que ses adresses', () => {
    expect(['see', 'snow', 'events', 'gang', 'all', 'baby'].every(isExploreKey)).toBe(true);
    expect(isExploreKey('agenda')).toBe(false);
    expect(isExploreKey(undefined)).toBe(false);
  });
});
