import type { CountryOf, Zone } from './destinations';
import { exactTown, homonyms, readTowns, regionBeside, searchTowns, townArtKey, townShards, townsNamedLike } from './towns';

const rows = [
  ['Saint-Denis', 'FR', 'La Réunion', -20.88, 55.45, 153000, 'Indian/Reunion'],
  ['Munich', 'DE', '', 48.137, 11.575, 1260000, '', 'München'],
  ['Annecy', 'FR', 'Haute-Savoie', 45.899, 6.129, 131000, ''],
  ['Saint-Denis (Seine-Saint-Denis)', 'FR', 'Seine-Saint-Denis', 48.93, 2.35, 113000, ''],
  ['Le Grand-Bornand', 'FR', 'Haute-Savoie', 45.94, 6.43, 2100, ''],
];

describe('toutes les villes', () => {
  const towns = readTowns([...rows, ['Cassée', 'FR', '', 999, 0, 1, ''], 'rien', null]);

  it('saute les lignes abîmées et range par deux lettres', () => {
    expect(towns).toHaveLength(5);
    expect(readTowns({})).toEqual([]);
    expect(townShards('Annecy, France')).toEqual(['an']);
    expect(townShards('É')).toEqual([]);
    expect(townShards('Évian')).toEqual(['ev']);
    expect(townShards('Ho Chi Minh')).toEqual(['ho']);
    expect(townShards('Y')).toEqual([]);
    expect(townShards('Y s')).toEqual(['y_']);
    // « st » se cherche aussi à « saint », « à Lyon » à « Lyon ».
    expect(townShards('St Malo')).toEqual(['st', 'sa']);
    expect(townShards('à Lyon')).toEqual(['a_', 'ly']);
  });

  it('reconnaît une ville écrite en entier, dans sa langue aussi', () => {
    expect(exactTown('annecy', towns)?.region).toBe('Haute-Savoie');
    expect(exactTown('München', towns)?.name).toBe('Munich');
    expect(exactTown('Anne', towns)).toBeNull();
    // Deux « Saint-Denis » : le nom seul est la plus peuplée, l'autre garde son point.
    expect(exactTown('Saint-Denis', towns)?.timezone).toBe('Indian/Reunion');
    expect(exactTown('Saint-Denis (Seine-Saint-Denis)', towns)?.point.latitude).toBe(48.93);
  });

  it('une ville bien plus connue sous une autre écriture passe devant le petit village qui porte ce nom', () => {
    const asia = readTowns([['Busan', 'YE', '', 15.9, 44.4, 1800, ''], ['Pusan', 'KR', '', 35.1, 129.04, 3430000, '', 'Busan'], ['Nara', 'ML', '', 15.17, -7.29, 31000, ''], ['Narashi', 'JP', '', 35.6, 140, 90000, '', 'Nara']]);
    expect(exactTown('Busan', asia)?.country).toBe('KR');
    // Pas assez d’écart : le nom écrit ainsi reste le premier.
    expect(exactTown('Nara', asia)?.country).toBe('ML');
  });

  it('« Bayonne » est d’abord celle de France ; une bien plus grande ville passe quand même devant', () => {
    const both = readTowns([['Bayonne', 'US', 'New Jersey', 40.67, -74.11, 71000, ''], ['Bayonne', 'FR', 'Pyrénées-Atlantiques', 43.49, -1.47, 53000, ''], ['Lyon', 'US', '', 34, -90, 900000, ''], ['Lyon', 'FR', '', 45, 4, 5000, '']]);
    expect(exactTown('Bayonne', both)?.country).toBe('FR');
    expect(searchTowns('bay', both).map((town) => town.country)).toEqual(['FR', 'US']);
    expect(exactTown('Lyon', both)?.country).toBe('US');
  });

  it('la ville à laquelle on pense d’abord passe devant une plus grande ; les autres restent proposées', () => {
    const both = readTowns([['Queenstown', 'ZA', '', -31.9, 26.9, 118599, ''], ['Queenstown (Otago)', 'NZ', 'Otago', -45, 168.7, 10442, '', '*'], ['Dover', 'US', '', 39.2, -75.5, 38000, ''], ['Douvres', 'GB', '', 51.1, 1.3, 41709, '', 'Dover', '*']]);
    expect(exactTown('Queenstown', both)?.country).toBe('NZ');
    expect(exactTown('Queenstown', both)?.aliases).toEqual([]);
    expect(homonyms('Queenstown', 'NZ', both, exactTown('Queenstown', both)).map((town) => town.country)).toEqual(['ZA']);
    expect(exactTown('Dover', both)?.country).toBe('GB');
  });

  it('n’écrit pas deux fois la région', () => {
    expect(regionBeside('Gordes (Vaucluse)', 'Vaucluse')).toBe('');
    expect(regionBeside('Annecy', 'Haute-Savoie')).toBe('Haute-Savoie');
  });

  it('propose pendant la saisie, sans article, et les homonymes une fois le nom écrit', () => {
    expect(searchTowns('ann', towns).map((town) => town.name)).toEqual(['Annecy']);
    expect(searchTowns('grand bor', towns).map((town) => town.name)).toEqual(['Le Grand-Bornand']);
    expect(searchTowns('a', towns)).toEqual([]);
    expect(homonyms('Saint-Denis', 'FR', towns, exactTown('saint-denis', towns)).map((town) => town.name)).toEqual(['Saint-Denis (Seine-Saint-Denis)']);
    expect(homonyms('Annecy', 'FR', towns, exactTown('annecy', towns))).toEqual([]);
  });

  it('retrouve le dessin d’une ville comme le script qui l’a rangé', () => {
    expect(townArtKey('FR', 'L’Haÿ-les-Roses')).toBe('fr-l-hay-les-roses');
    expect(townArtKey('AE', 'Hatta (Dubaï)')).toBe('ae-hatta-dubai');
  });

  // Vraies lignes de `public/villes/` (nom, pays, région, point, habitants).
  const world = readTowns([
    ['Lagos', 'NG', 'Lagos', 6.455, 3.394, 15388000, ''],
    ['Lagos (Faro)', 'PT', 'Faro', 37.102, -8.674, 33494, ''],
    ['Lagos (Pyrénées-Atlantiques)', 'FR', 'Pyrénées-Atlantiques', 43.227, -0.223, 473, ''],
    ['Sagres', 'BR', 'São Paulo', -21.883, -50.957, 2474, ''],
    ['Sagres (Faro)', 'PT', 'Faro', 37.009, -8.943, 1939, ''],
    ['Strasbourg', 'FR', 'Bas-Rhin', 48.573, 7.752, 293771, ''],
    ['Strasbourg (Canada)', 'CA', '', 51.07, -104.957, 0, ''],
    ['Saint-Malo', 'FR', 'Ille-et-Vilaine', 48.649, -2.026, 47439, ''],
    ['St. Malo', 'CA', 'Manitoba', 49.315, -96.95, 1323, ''],
    ['Saint-Louis (La Réunion)', 'FR', 'La Réunion', -21.286, 55.411, 54941, 'Indian/Reunion'],
    ['Saint-Louis', 'US', 'Missouri', 38.627, -90.198, 279695, 'America/Chicago', 'St. Louis'],
    ['Paris (Texas)', 'US', 'Texas', 33.661, -95.556, 24782, 'America/Chicago'],
    ['Paris', 'FR', 'Paris', 48.853, 2.349, 2102650, ''],
    ['Valence', 'ES', 'Communauté valencienne', 39.47, -0.376, 824340, ''],
    ['Valence (Drôme)', 'FR', 'Drôme', 44.933, 4.892, 64458, ''],
    ['Biarritz', 'FR', 'Pyrénées-Atlantiques', 43.481, -1.557, 26206, ''],
    ['Ontario', 'US', 'Californie', 34.063, -117.651, 171214, ''],
    ['Cherbourg', 'AU', 'Queensland', -26.292, 151.952, 1277, 'Australia/Brisbane'],
    ['Cherbourg-en-Cotentin', 'FR', 'Manche', 49.639, -1.625, 78258, ''],
  ]);
  const countryOf: CountryOf = (hint) => ({ portugal: 'PT', canada: 'CA', france: 'FR', texas: 'US', espagne: 'ES', nigeria: 'NG' })[hint] ?? null;
  const named = (text: string) => exactTown(text, world, countryOf)?.name ?? null;

  it('l’homonyme d’Europe passe devant un village lointain, pas devant une très grande ville', () => {
    expect(named('Sagres')).toBe('Sagres (Faro)');
    expect(named('Lagos')).toBe('Lagos');
    expect(named('Strasbourg')).toBe('Strasbourg');
    expect(named('Cherbourg')).toBe('Cherbourg-en-Cotentin');
    expect(named('Cherbourg, Queensland')).toBe('Cherbourg');
  });

  it('respecte ce qui précise le nom', () => {
    expect(named('Lagos, Portugal')).toBe('Lagos (Faro)');
    expect(named('Lagos Portugal')).toBe('Lagos (Faro)');
    expect(named('Lagos (Faro)')).toBe('Lagos (Faro)');
    expect(named('Lagos, Faro')).toBe('Lagos (Faro)');
    // Écrit par une ancienne version, qui perdait les parenthèses.
    expect(named('Sagres Faro')).toBe('Sagres (Faro)');
    expect(named('Strasbourg (Canada)')).toBe('Strasbourg (Canada)');
    expect(named('Strasbourg, Canada')).toBe('Strasbourg (Canada)');
    expect(named('Paris, Texas')).toBe('Paris (Texas)');
    // Un mot inconnu après la virgule ne gêne pas ; un pays où la ville n'est pas ne la trouve pas.
    expect(named('Biarritz, chez Mamie')).toBe('Biarritz');
    expect(named('Biarritz, Portugal')).toBeNull();
  });

  it('comprend « st », et rattrape une faute de frappe', () => {
    expect(named('st malo')).toBe('Saint-Malo');
    expect(named('St Louis')).toBe('Saint-Louis');
    expect(named('Saint-Louis')).toBe('Saint-Louis (La Réunion)');
    expect(searchTowns('Biaritz', world).map((town) => town.name)).toEqual(['Biarritz']);
    expect(searchTowns('Xyzzyx', world)).toEqual([]);
  });

  it('comprend les petits noms : « Rio » n’est pas le village de Grèce', () => {
    const named = (text: string, rows: unknown[]) => exactTown(text, readTowns(rows))?.country;
    const rio = [['Río', 'GR', 'Grèce-Occidentale', 38.296, 21.785, 14219, ''], ['Rio de Janeiro', 'BR', 'Rio de Janeiro', -22.906, -43.182, 6747815, '']];
    expect(named('Rio', rio)).toBe('BR');
    expect(named('Vegas', [['Vegas', 'CU', '', 22.7, -81.9, 2942, ''], ['Las Vegas', 'US', 'Nevada', 36.175, -115.137, 641903, '']])).toBe('US');
    expect(townShards('Vegas')).toEqual(['ve', 'la']);
  });

  it('ne propose que les homonymes où l’on peut vouloir aller', () => {
    expect(homonyms('Lagos', 'NG', world, exactTown('Lagos', world)).map((town) => town.name)).toEqual(['Lagos (Faro)']);
    expect(homonyms('Strasbourg', 'FR', world)).toEqual([]);
    expect(homonyms('Valence', 'ES', world).map((town) => town.name)).toEqual(['Valence (Drôme)']);
    const ontario: Zone = { key: 'region-ontario', name: 'Ontario', country: 'CA', kind: 'region', at: 'en Ontario', point: { latitude: 45.4, longitude: -75.7 }, town: 'Ottawa' };
    expect(townsNamedLike(ontario, world).map((town) => town.region)).toEqual(['Californie']);
  });
});
