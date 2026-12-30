import { atTown, placeAt, placeFrom, shortPlaceName } from './placeNames';

describe('dire un endroit', () => {
  it('raccourcit le nom à montrer, jamais au milieu d’un mot', () => {
    expect(shortPlaceName('Sagres (Faro)')).toBe('Sagres');
    expect(shortPlaceName('Lagos, Portugal')).toBe('Lagos');
    expect(shortPlaceName('Saint-Denis (Seine-Saint-Denis)')).toBe('Saint-Denis');
    expect(shortPlaceName('Saint-Malo')).toBe('Saint-Malo');
    expect(shortPlaceName('Sagres (Far')).toBe('Sagres');
    expect(shortPlaceName('(Faro)')).toBe('(Faro)');
    expect(shortPlaceName('')).toBe('');
  });

  it('met la bonne préposition devant une ville', () => {
    expect(atTown('Lyon')).toBe('à Lyon');
    expect(atTown('Valence (Drôme)')).toBe('à Valence');
    expect(atTown('Le Havre')).toBe('au Havre');
    expect(atTown('Les Sables-d’Olonne')).toBe('aux Sables-d’Olonne');
    expect(atTown('La Rochelle')).toBe('à La Rochelle');
    expect(atTown('Lesparre-Médoc')).toBe('à Lesparre-Médoc');
    expect(atTown('Mont-de-Marsan')).toBe('à Mont-de-Marsan');
  });

  it('et devant une région, une île, un pays', () => {
    expect(placeAt('en', 'Bretagne')).toBe('en Bretagne');
    expect(placeAt('au', 'Japon')).toBe('au Japon');
    expect(placeAt('sur l’', 'Île de Ré')).toBe('sur l’île de Ré');
    expect(placeAt('au', 'Lac d’Annecy')).toBe('au lac d’Annecy');
    expect(placeAt('au', 'Mont-Saint-Michel')).toBe('au Mont-Saint-Michel');
    expect(placeAt('en', 'Île-de-France')).toBe('en Île-de-France');
    expect(placeAt('dans l’', 'Ain')).toBe('dans l’Ain');
    expect(placeAt('à', 'Les Saintes')).toBe('aux Saintes');
    expect(placeAt('à la Barbade', 'La Barbade')).toBe('à la Barbade');
  });

  it('dit aussi d’où l’on vient', () => {
    const from = (texts: string[]) => texts.map(placeFrom);
    expect(from(['à Lyon', 'à Annecy', 'à Évora', 'au Havre', 'aux Sables-d’Olonne', 'à La Rochelle'])).toEqual(['de Lyon', 'd’Annecy', 'd’Évora', 'du Havre', 'des Sables-d’Olonne', 'de La Rochelle']);
    expect(from(['en Italie', 'en Corse', 'au Japon', 'aux Pays-Bas', 'à la Barbade'])).toEqual(['d’Italie', 'de Corse', 'du Japon', 'des Pays-Bas', 'de la Barbade']);
    expect(from(['sur l’île de Ré', 'dans les Alpes', 'dans le Verdon', 'dans l’Ain', 'sur la Côte d’Azur'])).toEqual(['de l’île de Ré', 'des Alpes', 'du Verdon', 'de l’Ain', 'de la Côte d’Azur']);
    expect(from(['à Hyères', 'à Hambourg', 'à Yvoire', 'à Yaoundé', 'en Hongrie'])).toEqual(['d’Hyères', 'de Hambourg', 'd’Yvoire', 'de Yaoundé', 'de Hongrie']);
  });
});
