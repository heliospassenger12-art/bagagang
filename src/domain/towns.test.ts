import { exactTown, readTowns, regionBeside, searchTowns, townArtKey, townShard } from './towns';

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
    expect(townShard('Annecy, France')).toBe('an');
    expect(townShard('É')).toBeNull();
    expect(townShard('Évian')).toBe('ev');
    expect(townShard('Ho Chi Minh')).toBe('ho');
    expect(townShard('Y')).toBeNull();
    expect(townShard('Y (Somme)')).toBe('y_');
  });

  it('reconnaît une ville écrite en entier, dans sa langue aussi', () => {
    expect(exactTown('annecy', towns)?.region).toBe('Haute-Savoie');
    expect(exactTown('München', towns)?.name).toBe('Munich');
    expect(exactTown('Anne', towns)).toBeNull();
    // Deux « Saint-Denis » : le nom seul est la plus peuplée, l'autre garde son point.
    expect(exactTown('Saint-Denis', towns)?.timezone).toBe('Indian/Reunion');
    expect(exactTown('Saint-Denis (Seine-Saint-Denis)', towns)?.point.latitude).toBe(48.93);
  });

  it('« Bayonne » est d’abord celle de France ; une bien plus grande ville passe quand même devant', () => {
    const both = readTowns([['Bayonne', 'US', 'New Jersey', 40.67, -74.11, 71000, ''], ['Bayonne', 'FR', 'Pyrénées-Atlantiques', 43.49, -1.47, 53000, ''], ['Lyon', 'US', '', 34, -90, 900000, ''], ['Lyon', 'FR', '', 45, 4, 5000, '']]);
    expect(exactTown('Bayonne', both)?.country).toBe('FR');
    expect(searchTowns('bay', both).map((town) => town.country)).toEqual(['FR', 'US']);
    expect(exactTown('Lyon', both)?.country).toBe('US');
  });

  it('n’écrit pas deux fois la région', () => {
    expect(regionBeside('Gordes (Vaucluse)', 'Vaucluse')).toBe('');
    expect(regionBeside('Annecy', 'Haute-Savoie')).toBe('Haute-Savoie');
  });

  it('propose pendant la saisie, sans article, et les homonymes une fois le nom écrit', () => {
    expect(searchTowns('ann', towns).map((town) => town.name)).toEqual(['Annecy']);
    expect(searchTowns('grand bor', towns).map((town) => town.name)).toEqual(['Le Grand-Bornand']);
    expect(searchTowns('saint-denis', towns).map((town) => town.name)).toEqual(['Saint-Denis (Seine-Saint-Denis)']);
    expect(searchTowns('annecy', towns)).toEqual([]);
    expect(searchTowns('a', towns)).toEqual([]);
  });

  it('retrouve le dessin d’une ville comme le script qui l’a rangé', () => {
    expect(townArtKey('FR', 'L’Haÿ-les-Roses')).toBe('fr-l-hay-les-roses');
    expect(townArtKey('AE', 'Hatta (Dubaï)')).toBe('ae-hatta-dubai');
  });
});
