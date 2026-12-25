import { DESTINATION_COUNTRIES } from '@/data/destinations';
import { TOP_BEACHES, TOP_PARKS } from '@/data/catalog/tops';

import { decodeTop, EUROPE_SCOPE, TOP_MAX, topCountries, topDestination, topOf, topRegions, type TopRow } from './tops';

const row = (id: string, name: string, country: string, region: string, fame: number, photo: 0 | 1 = 0, picked: 0 | 1 = 0): TopRow =>
  [id, name, '', country, region, 1, 2, fame, photo, '', picked];

describe('tops', () => {
  const places = [
    row('Q1', 'Zoé', 'FR', 'Bretagne', 3),
    row('Q2', 'Anse', 'FR', 'Bretagne', 3),
    row('Q3', 'Baie', 'FR', 'Corse', 3, 1),
    row('Q4', 'Cala', 'ES', '', 9, 0, 1),
  ].map(decodeTop);

  it('range par notoriété, puis photo, puis nom', () => {
    expect(topOf(places, { country: 'FR', region: null }).map((p) => p.id)).toEqual(['Q3', 'Q2', 'Q1']);
    expect(topOf(places, { country: 'FR', region: 'Bretagne' }).map((p) => p.id)).toEqual(['Q2', 'Q1']);
  });

  it('en Europe, ne montre que la liste choisie quand elle existe', () => {
    expect(topOf(places, EUROPE_SCOPE).map((p) => p.id)).toEqual(['Q4']);
    expect(topOf(places.slice(0, 3), EUROPE_SCOPE)).toHaveLength(3);
  });

  it('ne dépasse jamais 100 et compte pays et régions', () => {
    const many = Array.from({ length: 130 }, (_, i) => decodeTop(row(`Q${i}`, `P${i}`, 'FR', 'Corse', 1)));
    expect(topOf(many, { country: 'FR', region: null })).toHaveLength(TOP_MAX);
    expect(topRegions(many, 'FR')).toEqual([{ value: 'Corse', count: TOP_MAX }]);
    expect(topCountries(places)).toEqual([{ value: 'FR', count: 3 }, { value: 'ES', count: 1 }]);
    expect(topRegions(places, 'ES')).toEqual([]);
  });

  it('part d’une commune, ou du nom sans parenthèses', () => {
    expect(topDestination({ name: 'Plage X (Corse)', town: null })).toBe('Plage X');
    expect(topDestination({ name: 'Plage X', town: 'Calvi' })).toBe('Calvi');
  });

  it('écrit le lien de l’article dans sa langue', () => {
    expect(decodeTop(['Q1', 'A', '', 'IT', '', 0, 0, 1, 0, 'it:Cala Rossa', 0]).articleUrl).toBe('https://it.wikipedia.org/wiki/Cala_Rossa');
    expect(places[0]?.articleUrl).toBeNull();
  });
});

describe('données des tops', () => {
  const beaches = TOP_BEACHES.map(decodeTop);
  const parks = TOP_PARKS.map(decodeTop);

  it('garde les 100 plages validées', () => {
    expect(beaches.filter((p) => p.picked)).toHaveLength(100);
    expect(topOf(beaches, EUROPE_SCOPE)).toHaveLength(100);
  });

  it('propose des plages dans plusieurs régions de France', () => {
    const regions = topRegions(beaches, 'FR').map((r) => r.value);
    expect(regions).toEqual(expect.arrayContaining(['Bretagne', 'Corse', 'Normandie']));
  });

  it.each([['plages', beaches], ['parcs', parks]])('%s : identifiants uniques, pays connus, points valides', (_name, list) => {
    expect(new Set(list.map((p) => p.id)).size).toBe(list.length);
    for (const place of list) {
      expect(DESTINATION_COUNTRIES[place.country]?.name ?? place.country).not.toHaveLength(2);
      expect(place.name).not.toMatch(/^Q\d+$/);
      expect(Math.abs(place.latitude)).toBeLessThanOrEqual(90);
      expect(Math.abs(place.longitude)).toBeLessThanOrEqual(180);
    }
  });
});
