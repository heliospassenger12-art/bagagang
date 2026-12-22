import { SPECTATOR_SPORTS } from '@/domain/sports';

import { capacityLabel, dailyPath, hoursLabel, matchesPath, matchSearchQuery, onCallSearchQuery, placeTitle, sportLabel, sportsLabel } from './stayDisplay';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('affichage du séjour', () => {
  it('prépare une recherche web neutre pour un match : sport, lieu, mois, « billets »', () => {
    expect(matchSearchQuery('handball', 'Lyon', '2027-03-12')).toBe('match handball Lyon mars 2027 billets');
    expect(matchSearchQuery('iceHockey', ' Grenoble ', '2027-01-30')).toBe('match hockey sur glace Grenoble janvier 2027 billets');
    // Sans dates de voyage : pas de mois inventé.
    expect(matchSearchQuery('football', 'Porto', null)).toBe('match football Porto billets');
  });

  it('nomme et cherche chaque sport de la liste', () => {
    expect(SPECTATOR_SPORTS.length).toBeGreaterThanOrEqual(20);
    for (const sport of SPECTATOR_SPORTS) {
      expect(sportLabel(sport)).not.toContain('stay.matches');
      const query = matchSearchQuery(sport, 'Lisbonne', '2027-03-12');
      expect(query).not.toContain('stay.matches');
      expect(query).toContain('Lisbonne mars 2027');
    }
  });

  it('cherche la pharmacie de garde par le nom du lieu seulement', () => {
    expect(onCallSearchQuery('Lyon')).toBe('pharmacie de garde lyon');
  });

  it('écrit la capacité et les sports d’un stade comme OpenStreetMap les donne', () => {
    expect(capacityLabel({ capacity: 50000 })).toBe('50\u202f000 places');
    expect(capacityLabel({ capacity: 800 })).toBe('800 places');
    expect(capacityLabel({ capacity: null })).toBeNull();
    expect(capacityLabel({})).toBeNull();
    expect(sportsLabel({ sports: ['basketball', 'handball'] })).toBe('Basket, Handball');
    expect(sportsLabel({ sports: [] })).toBeNull();
    expect(sportsLabel({})).toBeNull();
  });

  it('traduit les horaires d’OpenStreetMap, pas ceux écrits à la main', () => {
    expect(hoursLabel({ id: 'osm:node/1', hours: 'Mo-Sa 08:30-19:30; Su off' })).toBe('lun–sam 08:30–19:30 · dim fermé');
    expect(hoursLabel({ id: 'lisbon-alfama', hours: 'Mo-Sa 08:30-19:30' })).toBe('Mo-Sa 08:30-19:30');
    expect(hoursLabel({ id: 'osm:node/1', hours: '' })).toBeNull();
  });

  it('nomme un commerce sans nom par son genre', () => {
    expect(placeTitle({ name: '', kind: 'bakery' })).toBe('Boulangerie');
    expect(placeTitle({ name: ' Padaria ', kind: 'bakery' })).toBe('Padaria');
  });

  it('donne l’adresse des deux écrans', () => {
    expect(dailyPath('t1')).toBe('/trip/t1/discover/daily');
    expect(matchesPath('t1')).toBe('/trip/t1/discover/matches');
  });
});
