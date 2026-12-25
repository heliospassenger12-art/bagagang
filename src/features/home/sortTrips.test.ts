import type { Trip } from '@/domain/types';

import { sortTrips } from './sortTrips';

function trip(name: string, startDate: string, endDate: string): Trip {
  return {
    id: name,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    name,
    destination: '',
    startDate,
    endDate,
    type: 'other',
    coverKey: 'nature',
    baseCurrency: 'EUR',
    timezone: 'Europe/Paris',
    memberIds: [],
    createdBy: 'me',
  };
}

describe('sortTrips', () => {
  const today = '2027-05-10';
  const trips = [
    trip('ancien', '2026-08-01', '2026-08-10'),
    trip('lointain', '2027-09-01', '2027-09-05'),
    trip('en cours', '2027-05-08', '2027-05-12'),
    trip('récent', '2027-04-01', '2027-04-03'),
    trip('bientôt', '2027-05-20', '2027-05-22'),
    trip('départ aujourd’hui', '2027-05-10', '2027-05-11'),
  ];

  it('place les voyages en cours d’abord, puis les prochains du plus proche au plus lointain', () => {
    expect(sortTrips(trips, today).current.map((item) => item.name)).toEqual([
      'en cours',
      'départ aujourd’hui',
      'bientôt',
      'lointain',
    ]);
  });

  it('range à part les voyages terminés, du plus récent au plus ancien', () => {
    expect(sortTrips(trips, today).past.map((item) => item.name)).toEqual(['récent', 'ancien']);
  });

  it('l’ordre choisi passe avant les dates, sans mélanger voyages terminés et à venir', () => {
    const order = ['ancien', 'lointain', 'récent', 'en cours', 'bientôt'];
    const sorted = sortTrips(trips, today, order);
    expect(sorted.current.map((item) => item.name)).toEqual(['départ aujourd’hui', 'lointain', 'en cours', 'bientôt']);
    expect(sorted.past.map((item) => item.name)).toEqual(['ancien', 'récent']);
  });

  it('garde les voyages épinglés tout en haut, même terminés', () => {
    const sorted = sortTrips(trips, today, [], ['ancien', 'lointain']);
    expect(sorted.current.map((item) => item.name)).toEqual(['lointain', 'ancien', 'en cours', 'départ aujourd’hui', 'bientôt']);
    expect(sorted.past.map((item) => item.name)).toEqual(['récent']);
  });

  it('accepte une liste vide', () => {
    expect(sortTrips([], today)).toEqual({ current: [], past: [] });
  });
});
