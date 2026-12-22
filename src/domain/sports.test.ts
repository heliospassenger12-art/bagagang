import { capacityFromOsm, isSpectatorSport, MAIN_SPORTS_COUNT, normalizeSports, SPECTATOR_SPORTS, sportsFromOsm } from './sports';

describe('sports à voir', () => {
  it('liste beaucoup de sports, sans doublon, les plus suivis d’abord', () => {
    expect(SPECTATOR_SPORTS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(SPECTATOR_SPORTS).size).toBe(SPECTATOR_SPORTS.length);
    const main = SPECTATOR_SPORTS.slice(0, MAIN_SPORTS_COUNT);
    for (const sport of ['football', 'handball', 'iceHockey', 'volleyball']) expect(main).toContain(sport);
  });

  it('lit les sports d’un stade dans l’étiquette d’OpenStreetMap, sans rien deviner', () => {
    expect(sportsFromOsm('soccer')).toEqual(['football']);
    expect(sportsFromOsm('athletics; soccer')).toEqual(['football', 'athletics']);
    expect(sportsFromOsm('team_handball;volleyball;basketball')).toEqual(['basketball', 'handball', 'volleyball']);
    expect(sportsFromOsm('ice_hockey')).toEqual(['iceHockey']);
    expect(sportsFromOsm('rugby_union;rugby_league')).toEqual(['rugby']);
    // « hockey » seul ne dit pas glace ou gazon ; un sport inconnu est ignoré.
    expect(sportsFromOsm('hockey')).toEqual([]);
    expect(sportsFromOsm('quidditch')).toEqual([]);
    expect(sportsFromOsm('')).toEqual([]);
    expect(sportsFromOsm(undefined)).toEqual([]);
  });

  it('nettoie une liste de sports relue sur le téléphone', () => {
    expect(normalizeSports(['tennis', 'football', 'tennis', 'pétanque', 3])).toEqual(['football', 'tennis']);
    expect(normalizeSports('football')).toEqual([]);
    expect(isSpectatorSport('handball')).toBe(true);
    expect(isSpectatorSport('toString')).toBe(false);
  });

  it('lit le nombre de places seulement s’il est plausible', () => {
    expect(capacityFromOsm('54000')).toBe(54000);
    expect(capacityFromOsm('54 000')).toBe(54000);
    expect(capacityFromOsm('54.000')).toBe(54000);
    expect(capacityFromOsm('99')).toBeNull();
    expect(capacityFromOsm('9999999')).toBeNull();
    expect(capacityFromOsm('environ 5000')).toBeNull();
    expect(capacityFromOsm(undefined)).toBeNull();
  });
});
