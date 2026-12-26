import { journeyTimes, type Journey, type JourneyVehicle } from '@/domain/journey';

import { filmOf } from './film';

const MINUTE = 60_000;
const START = Date.parse('2026-12-26T13:00:00.000Z');
const PLACE = { name: 'Paris', latitude: 48.86, longitude: 2.35, timezone: 'Europe/Paris' };
const ride = (vehicle: JourneyVehicle, minutes: number): Journey => ({
  vehicle,
  from: PLACE,
  to: { ...PLACE, name: 'Lyon', latitude: 45.76, longitude: 4.84 },
  departsAt: new Date(START).toISOString(),
  arrivesAt: new Date(START + minutes * MINUTE).toISOString(),
});
const seconds = (journey: Journey, opens?: number) => filmOf(journey, opens).reduce((sum, { from, to, speed }) => sum + (to - from) / speed / 1000, 0);

describe('le film d’un trajet', () => {
  it.each<[JourneyVehicle, number]>([['plane', 100], ['plane', 840], ['train', 130], ['coach', 500], ['car', 150], ['boat', 390], ['car', 25]])('%s, %i minutes : il part avant, finit à l’arrivée, et reste court', (vehicle, minutes) => {
    const journey = ride(vehicle, minutes);
    const scenes = filmOf(journey);
    const { start, end } = journeyTimes(journey);
    expect(scenes[0].from).toBeLessThan(start);
    expect(scenes[scenes.length - 1].to).toBe(end);
    expect(seconds(journey)).toBeGreaterThan(20);
    expect(seconds(journey)).toBeLessThanOrEqual(240);
  });

  it('l’heure ne recule jamais d’une scène à l’autre', () => {
    for (const vehicle of ['plane', 'train', 'coach', 'car', 'boat'] as const) {
      for (const minutes of [10, 40, 90, 200, 700, 1400]) {
        for (const opens of [0, 0.3, 0.6]) {
          const scenes = filmOf(ride(vehicle, minutes), opens);
          scenes.forEach(({ from, to, speed }, i) => {
            expect(to).toBeGreaterThan(from);
            expect(speed).toBeGreaterThan(1);
            if (i > 0) expect(from).toBeGreaterThanOrEqual(scenes[i - 1].to);
          });
        }
      }
    }
  });

  it('au sol : le départ, le milieu, l’arrivée ; un court trajet d’une traite', () => {
    expect(filmOf(ride('train', 130))).toHaveLength(3);
    expect(filmOf(ride('car', 5))).toHaveLength(1);
    expect(filmOf(ride('plane', 700))).toHaveLength(1);
  });
});
