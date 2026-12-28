/** Pages du monde et des pays : lecture prudente, ordre, recherche. */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { TOWN_ART } from '@/data/townArt';

import { countriesOf, ideaDestination, readCountries, readCountry, readLists, searchCountries } from './ideas';
import { townArtKey } from './towns';

const photo = ['Lac.jpg', '5a', 'Quelqu’un', 'CC BY-SA 4.0', 960, 640];
const row = (id: string, name: string, extra: readonly unknown[]) => ['castle', id, name, 45.9, 6.1, 90, photo, ...extra];

describe('idées de voyage', () => {
  it('lit les lieux avec leur pays et leur ville, sans les lignes abîmées', () => {
    const page = readLists({
      lieux: [row('Q1', 'Château', [0, 'FR', 'Annecy']), row('Q2', 'Sans pays', [0]), ['castle'], null],
      insolites: [['ghosttown', 'Q3', 'Village vide', 45, 6, 3, photo, 'village abandonné', 'FR', ''], ['tree', 'Q4', 'Arbre', 45, 6, 3, photo, '', 'FR', 'Annecy']],
    });
    expect(page.sights).toHaveLength(1);
    expect(page.sights[0]).toMatchObject({ country: 'FR', town: 'Annecy', place: { name: 'Château', topKind: 'castle' } });
    expect(page.sights[0].place.odd).toBeUndefined();
    expect(page.odd.map(({ place }) => [place.topKind, place.odd])).toEqual([['ghosttown', 'village abandonné'], ['tree', '']]);
    expect(readLists(null)).toEqual({ sights: [], odd: [] });
    expect(readLists([1])).toEqual({ sights: [], odd: [] });
  });

  it('lit un pays : ses villes et ses tops connus', () => {
    const page = readCountry({ villes: [['Annecy', 'Haute-Savoie', 45.9, 6.1, 131000, 1], ['Cassée', '', 999, 0, 1], [2]], tops: [['castle', 12], ['inconnu', 9]] }, 'FR');
    expect(page.cities).toEqual([{ name: 'Annecy', country: 'FR', region: 'Haute-Savoie', point: { latitude: 45.9, longitude: 6.1 }, population: 131000 }]);
    expect(page.tops).toEqual(['castle']);
  });

  it('range les pays par renommée et par continent', () => {
    const tiles = readCountries([['FR', 'EU', 100, 50, photo], ['JP', 'AS', 100, 90, 0], ['IT', 'EU', 100, 80, photo], ['xx', 'EU', 1, 1, 0], ['US', 'ZZ', 1, 1, 0]]);
    expect(countriesOf(tiles, null).map((tile) => tile.code)).toEqual(['JP', 'IT', 'FR']);
    expect(countriesOf(tiles, 'EU').map((tile) => tile.code)).toEqual(['IT', 'FR']);
    expect(tiles[1].photo).toBeNull();
  });

  it('cherche un pays par son début ou par un de ses mots', () => {
    const names = { JP: 'Japon', US: 'États-Unis', GB: 'Royaume-Uni', JM: 'Jamaïque' };
    const codes = Object.keys(names);
    expect(searchCountries('jap', names, codes)).toEqual(['JP']);
    expect(searchCountries('etats', names, codes)).toEqual(['US']);
    expect(searchCountries('uni', names, codes)).toEqual(['US', 'GB']);
    expect(searchCountries('j', names, codes)).toEqual([]);
  });

  it('écrit la destination du voyage', () => {
    expect(ideaDestination('Agra', 'Inde')).toBe('Agra, Inde');
    expect(ideaDestination('', 'Inde')).toBe('Inde');
    expect(ideaDestination('Monaco', 'Monaco')).toBe('Monaco');
    expect(ideaDestination('Vatican', 'État de la Cité du Vatican')).toBe('Vatican');
  });
});

describe('pages livrées avec le site', () => {
  const folder = path.join(process.cwd(), 'public/pays');
  const read = (name: string): Record<string, unknown[]> => JSON.parse(readFileSync(path.join(folder, name), 'utf8'));
  const names = readdirSync(folder);
  const countries = names.filter((name) => /^[A-Z]{2}\.json$/.test(name));

  it('l’app comprend chaque ligne, et chaque photo a son auteur et sa licence', () => {
    expect(countries.length).toBeGreaterThan(240);
    for (const name of names.filter((one) => one !== 'pays.json')) {
      const json = read(name);
      const page = readLists(json);
      expect([name, page.sights.length, page.odd.length]).toEqual([name, json.lieux.length, json.insolites.length]);
      for (const { photo: credit } of [...page.sights, ...page.odd]) expect([name, !!credit[2] && !!credit[3]]).toEqual([name, true]);
    }
  });

  it('chaque pays a au moins cent villes, ou toutes les siennes', () => {
    const few = countries.filter((name) => read(name).villes.length < 100);
    // Micro-États et îles : il n'y a pas cent villes à citer.
    expect(few.length).toBeLessThan(50);
    for (const name of ['FR.json', 'JP.json', 'BR.json', 'ZA.json', 'US.json', 'IN.json', 'AU.json']) expect(few).not.toContain(name);
    for (const name of countries) expect([name, read(name).villes.length > 0]).toEqual([name, true]);
  });

  it('chaque dessin annoncé existe, et porte bien le nom de sa ville', () => {
    const files = new Set(readdirSync(path.join(process.cwd(), 'public/villes-dessins')).map((name) => name.replace(/\.webp$/, '')));
    expect([...TOWN_ART].filter((key) => !files.has(key))).toEqual([]);
    expect(files.size).toBe(TOWN_ART.size);
    const drawn = countries.flatMap((name) => readCountry(read(name), name.slice(0, 2)).cities.map((city) => townArtKey(city.country, city.name))).filter((key) => TOWN_ART.has(key));
    // La France en a bien plus que sa page : ses 200 plus grandes villes et ses villes de vacances.
    const more = JSON.parse(readFileSync(path.join(process.cwd(), 'docs/villes/france.json'), 'utf8')) as Record<string, string>[];
    const france = more.flatMap((sheet) => Object.keys(sheet).map((name) => townArtKey('FR', name)));
    expect(france.filter((key) => !TOWN_ART.has(key))).toEqual([]);
    expect(new Set([...drawn, ...france]).size).toBeGreaterThan(TOWN_ART.size * 0.98);
  });
});
