import { rankPlaces, type Place, type PlaceKind } from './places';
import { placesAround, type AroundPlace } from './aroundPlaces';
import { shelvesOf } from './shelves';
import { readSights, sightsNear, tilesAround } from './sights';

const annecy = { latitude: 45.899, longitude: 6.129 };
const photo = ['Lac.jpg', '5a', 'Quelqu’un', 'CC BY-SA 4.0', 960, 640];
const sights = readSights([
  ['lake', 'Q1', 'Lac d’Annecy', 45.86, 6.17, 30, photo],
  ['castle', 'Q2', 'Château d’Annecy', 45.898, 6.126, 9, photo],
  ['castle', 'Q3', 'Château de Menthon', 45.858, 6.195, 7, photo],
  ['museum', 'Q4', 'Palais de l’Isle', 45.8988, 6.1275, 8, photo],
  ['mountain', 'Q5', 'La Tournette', 45.827, 6.288, 11, photo],
  ['zoo', 'Q6', 'Zoo loin', 46.9, 6.1, 90, photo],
  ['castle', 'Q2', 'Doublon', 45.898, 6.126, 9, photo],
  ['inconnu', 'Q7', 'Rien', 45.9, 6.1, 9, photo],
  ['castle', 'Q8', 'Sans photo', 45.9, 6.1, 9, null],
]);
const osm = (id: string, kind: PlaceKind): Place => ({ ...sights[0].place, id, name: id, kind, topKind: undefined, themes: [], fame: undefined, escaleStars: null, source: 'osm', wikidata: null });

describe('lieux autour d’une ville et rayons', () => {
  it('lit les cases qu’il faut, même au bord et au méridien 180', () => {
    expect(tilesAround(annecy)).toEqual(['45_5', '45_6', '46_5', '46_6']);
    expect(tilesAround({ latitude: 45.5, longitude: 6.5 }, 10)).toEqual(['45_6']);
    expect(tilesAround({ latitude: -17.5, longitude: 179.95 }, 20)).toContain('-18_-180');
  });

  it('garde les lieux proches, sans doublon ni ligne abîmée', () => {
    expect(sights).toHaveLength(7);
    expect(sightsNear(sights, annecy).map((place) => place.name)).toEqual(['Lac d’Annecy', 'Château d’Annecy', 'Château de Menthon', 'Palais de l’Isle', 'La Tournette']);
  });

  it('l’île où l’on dort n’est pas une visite ; vue d’en face, si', () => {
    const names = (reach: Record<string, number>) => sightsNear(sights, annecy, reach).map((place) => place.name);
    expect(names({ Q1: 25 })).not.toContain('Lac d’Annecy');
    expect(names({ Q1: 0.5 })).toContain('Lac d’Annecy');
    expect(names({ Q1: 25 })).toHaveLength(names({}).length - 1);
  });

  it('une autre ville n’est jamais une activité', () => {
    const near = { ...sights[0].place, latitude: 46.2, longitude: 6.15 };
    const all: AroundPlace[] = [
      { place: { ...near, id: 'top-Q71', name: 'Genève', topKind: 'city' }, areas: ['CH:Genève'], photo: 0 },
      { place: { ...near, id: 'top-Q9', name: 'Jet d’eau', topKind: 'garden' }, areas: ['CH:Genève'], photo: 0 },
    ];
    expect(placesAround(all, null, annecy).places.map((place) => place.name)).toEqual(['Jet d’eau']);
    expect(placesAround(all, { key: 'CH', country: 'CH', center: annecy }, annecy).places).toHaveLength(2);
  });

  it('range par rayons : le plus connu d’abord, rien en double, pas de rayon presque vide', () => {
    const places = [...sightsNear(sights, annecy), osm('r1', 'restaurant'), osm('r2', 'restaurant'), osm('r3', 'pizzeria'), osm('b1', 'bowling')];
    const ranked = rankPlaces(places, { profiles: [], anchor: annecy, radiusKm: 30 });
    const shelves = shelvesOf(ranked, 'city', (place) => place.source === 'catalog');
    expect(shelves.map((shelf) => shelf.key)).toEqual(['see', 'eat']);
    expect(shelves[0].places[0].place.name).toBe('Lac d’Annecy');
    expect(shelves[1].total).toBe(3);
    const ids = shelves.flatMap((shelf) => shelf.places.map((entry) => entry.place.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('un lieu connu sans photo libre est montré quand même ; une photo abîmée, non', () => {
    const [market, broken] = [0, ['a.jpg']].map((given) => readSights([['market', 'Q31', 'Grand marché', 45.9, 6.1, 42, given]]));
    expect(market).toMatchObject([{ place: { name: 'Grand marché', fame: 42 }, photo: null }]);
    expect(broken).toEqual([]);
  });

  it('« Insolite » : son rayon, et le genre exact du lieu', () => {
    const odd = readSights([
      ['ghosttown', 'Q21', 'Village vide', 45.9, 6.1, 1, photo, 'village abandonné'],
      ['tree', 'Q22', 'Vieux tilleul', 45.91, 6.11, 1, photo, ''],
      ['art', 'Q23', 'Grande tête', 45.92, 6.12, 1, photo, 'sculpture géante'],
      ['bridge', 'Q24', 'Pont', 45.93, 6.13, 1, photo],
    ]);
    expect(odd.map(({ place }) => place.topKind)).toEqual(['ghosttown', 'tree', 'art', 'bridge']);
    // Sans photo ici : ils ne sont donc pas déjà dans « À ne pas manquer ».
    const shelves = shelvesOf(rankPlaces(sightsNear(odd, annecy), { profiles: [], anchor: annecy, radiusKm: 30 }), 'city', () => false);
    expect(shelves.find((shelf) => shelf.key === 'odd')?.places.map((entry) => entry.place.name).sort()).toEqual(['Grande tête', 'Vieux tilleul', 'Village vide']);
  });
});
