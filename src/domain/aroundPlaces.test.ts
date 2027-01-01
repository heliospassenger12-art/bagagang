import { areaFor, countriesAround } from '@/data/aroundAreas';
import { knownDestination } from '@/data/destinations';
import { fr } from '@/i18n/fr';

import { aroundPlace, placesAround, type AroundPlace, type AroundRow } from './aroundPlaces';
import { decodeCommonsPhoto } from './placePhotos';

// Les tests ne lisent pas les fichiers à la demande (`import()`) : on prend le même fichier directement.
const read = (country: string) =>
  (jest.requireActual(`../data/catalog/tops/around/${country}`) as { ROWS: readonly AroundRow[] }).ROWS.map(aroundPlace).filter((item): item is AroundPlace => item !== null);

describe('idées pour une destination hors catalogue', () => {
  it('reconnaît un pays ou une région, sans deviner', () => {
    expect(areaFor('Laponie')).toMatchObject({ key: 'FI:Laponie', country: 'FI' });
    expect(areaFor('Lapland, Finlande')?.key).toBe('FI:Laponie');
    expect(areaFor('Islande')?.key).toBe('IS');
    // Le pays avant l'État américain du même nom.
    expect(areaFor('Géorgie')?.key).toBe('GE');
    // Porté par plusieurs pays.
    expect(areaFor('Centre')).toBeNull();
    expect(areaFor('Kiruna')).toBeNull();
    expect(areaFor('')).toBeNull();
  });

  it('la Laponie a de vrais lieux, presque tous avec une photo créditée', () => {
    const area = areaFor('Laponie');
    if (!area) throw new Error('Laponie');
    const all = read(area.country);
    const { places, reachKm } = placesAround(all, area, area.center);
    expect(places.length).toBeGreaterThanOrEqual(20);
    expect(places.map((place) => place.name)).toEqual(expect.arrayContaining(['Santa Claus Village', 'Arktikum']));
    expect(reachKm).toBeGreaterThan(200);
    // Rien d'inventé.
    for (const place of places) expect(place).toMatchObject({ price: null, hours: '', durationMin: null, description: '', source: 'catalog' });
    const ids = new Set(places.map((place) => place.id));
    const photos = all.filter(({ place, photo }) => ids.has(place.id) && photo && decodeCommonsPhoto(photo));
    expect(photos.length).toBeGreaterThanOrEqual(20);
  });

  it('autour d’un point : seulement ce qui est proche, pays voisins compris', () => {
    const kiruna = { latitude: 67.8557, longitude: 20.2253 };
    const countries = countriesAround(kiruna);
    expect(countries).toContain('SE');
    const all = countries.flatMap(read);
    const { places, reachKm } = placesAround(all, null, kiruna);
    expect(places.length).toBeGreaterThan(3);
    expect(reachKm).toBe(100);
    // L'île où l'on dort n'est pas une visite.
    const first = places.find((place) => place.wikidata);
    expect(first).toBeDefined();
    expect(placesAround(all, null, kiruna, { [first!.wikidata!]: 500 }).places).toHaveLength(places.length - 1);
  });

  it('chaque genre a son nom, et la Laponie règle fuseau et monnaie', () => {
    for (const country of ['FI', 'IS', 'IT']) {
      for (const { place } of read(country)) expect(fr.discover.topKinds).toHaveProperty(place.topKind as string);
    }
    expect(knownDestination('Laponie')?.country).toBe('FI');
    expect(knownDestination('Tromso')?.name).toBe('Tromsø');
  });
});
