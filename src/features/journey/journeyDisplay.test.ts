import type { Journey } from '@/domain/journey';

import { rideStatus, rideWhen } from './journeyDisplay';

const MINUTE = 60_000;
const start = Date.parse('2027-01-15T14:06:00.000Z');
const journey: Journey = {
  vehicle: 'train',
  from: { name: 'Marseille Saint-Charles', latitude: 43.3, longitude: 5.38, timezone: 'Europe/Paris' },
  to: { name: 'Lyon', latitude: 45.76, longitude: 4.86, timezone: 'Europe/Paris' },
  departsAt: '2027-01-15T14:06:00.000Z',
  arrivesAt: '2027-01-15T15:56:00.000Z',
};

describe('la liste de « Qui est en route ? »', () => {
  it('les deux heures d’abord : rien ne peut les couper', () => {
    expect(rideWhen(journey, start - 26 * 60 * MINUTE)).toBe('15:06 → 16:56 · ven. 15 janv.');
    expect(rideWhen(journey, start - 35 * MINUTE)).toBe('15:06 → 16:56 · part dans 35 min');
    expect(rideWhen(journey, start + 68 * MINUTE)).toBe('15:06 → 16:56 · arrive dans 42 min');
    expect(rideWhen({ ...journey, arrivedAt: '2027-01-15T15:50:00.000Z' }, start + 120 * MINUTE)).toBe('15:06 → 16:50 · à bon port');
  });

  it('chaque heure est celle de sa ville, et le jour, celui du départ', () => {
    const away: Journey = { ...journey, from: { ...journey.from, timezone: 'Asia/Tokyo' }, departsAt: '2027-01-15T16:00:00.000Z', arrivesAt: '2027-01-16T06:00:00.000Z' };
    expect(rideWhen(away, start - 26 * 60 * MINUTE)).toBe('01:00 → 07:00 · sam. 16 janv.');
  });

  it('la fiche garde sa phrase', () => {
    expect(rideStatus(journey, start - 26 * 60 * MINUTE)).toBe('Départ ven. 15 janv. · 15:06');
  });
});
