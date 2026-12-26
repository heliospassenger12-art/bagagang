import { journeyTimes, readJourney } from '@/domain/journey';
import { journeyTrack, spotAt } from '@/domain/journeyPath';
import { sunAt } from '@/earth/sun';

import { exampleOf, sunsetOf } from './example';

const DAYS = ['2026-12-26T10:00:00.000Z', '2027-03-20T22:30:00.000Z', '2027-06-21T04:00:00.000Z', '2027-09-30T13:00:00.000Z'].map((day) => Date.parse(day));

describe('l’exemple de « Qui est en route ? »', () => {
  it.each(DAYS)('cinq trajets possibles, un par véhicule (%i)', (now) => {
    const { rides, together } = exampleOf(now, []);
    expect(rides.map(({ journey }) => journey.vehicle)).toEqual(['plane', 'train', 'car', 'coach', 'boat']);
    for (const { journey, film } of rides) {
      expect(readJourney(journey)).not.toBeNull();
      expect(film.length).toBeGreaterThan(0);
      // Au moment où l'on montre tout le gang, chacun avance.
      const { start, end } = journeyTimes(journey);
      expect(start).toBeLessThan(together.from);
      expect(end).toBeGreaterThan(together.from);
    }
  });

  it.each(DAYS)('l’avion décolle au soleil couchant et se pose de nuit, en toute saison (%i)', (now) => {
    const { journey } = exampleOf(now, []).rides[0];
    const { start, end } = journeyTimes(journey);
    const height = (at: number) => {
      const { lon, lat } = spotAt(journeyTrack(journey), at);
      return sunAt(lon, lat, at).height;
    };
    expect(height(start)).toBeGreaterThan(-2);
    expect(height(end)).toBeLessThan(-4);
    expect(Math.abs(sunAt(6.13, 49.61, sunsetOf(now)).height)).toBeLessThan(1.5);
  });

  it('jamais le prénom de quelqu’un du gang', () => {
    const all = exampleOf(DAYS[0], []).rides.map(({ name }) => name);
    const others = exampleOf(DAYS[0], [all[0].toUpperCase(), all[2]]).rides.map(({ name }) => name);
    expect(new Set(others).size).toBe(5);
    expect(others).not.toContain(all[0]);
    expect(others).not.toContain(all[2]);
  });

  it('la neige l’hiver, l’orage l’été', () => {
    const car = (now: number) => exampleOf(now, []).rides[2].skies[0];
    expect(car(DAYS[0]).snow).toBeGreaterThan(0);
    expect(car(DAYS[2])).toMatchObject({ snow: 0, storm: 1 });
  });
});
