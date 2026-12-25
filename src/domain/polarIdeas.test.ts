import { POLAR_KEYS, polarCard, polarId, polarKeyOf, polarKeysFor } from './polarIdeas';

const rovaniemi = { latitude: 66.5, longitude: 25.7 };
const reykjavik = { latitude: 64.1, longitude: -21.9 };

describe('activités du Grand Nord', () => {
  it('tout en plein hiver en Laponie, sans neige ni aurore en été', () => {
    expect(polarKeysFor(rovaniemi, '2027-01-10', '2027-01-15')).toEqual([...POLAR_KEYS]);
    expect(polarKeysFor(rovaniemi, '2026-12-28', '2027-01-03')).toEqual([...POLAR_KEYS]);
    expect(polarKeysFor(rovaniemi, '2027-07-10', '2027-07-15')).toEqual(['reindeer', 'sauna']);
    expect(polarKeysFor(rovaniemi, '2027-09-20', '2027-09-25')).toEqual(['reindeer', 'aurora', 'sauna']);
  });

  it('Islande : les aurores seulement ; ailleurs, rien', () => {
    expect(polarKeysFor(reykjavik, '2027-01-10', '2027-01-15')).toEqual(['aurora']);
    expect(polarKeysFor({ latitude: 45.76, longitude: 4.83 }, '2027-01-10', '2027-01-15')).toEqual([]);
    expect(polarKeysFor(null, '2027-01-10', '2027-01-15')).toEqual([]);
  });

  it('une carte n’invente rien, et se reconnaît', () => {
    expect(polarCard('sledDogs', 'Essai', rovaniemi)).toMatchObject({ id: 'idea-sledDogs', price: null, hours: '', escaleStars: null });
    expect(polarKeyOf(polarId('aurora'))).toBe('aurora');
    expect(polarKeyOf('idea-autre')).toBeNull();
    expect(polarKeyOf('top-Q1')).toBeNull();
  });
});
