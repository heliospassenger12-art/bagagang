import { makeTrip } from '@/domain/testing';
import type { Trip } from '@/domain/types';
import { sortTrips } from '@/features/home/sortTrips';

import { BACK_WAYS, START_WAYS, startWays, TRAVEL_WAYS } from './startPaths';

const front = (today: string, trips: Trip[], pinned: string[] = []) => startWays(sortTrips(trips, today, [], pinned), today)[0];
const back = makeTrip({ id: 'back', startDate: '2027-05-10', endDate: '2027-05-15' });
const next = makeTrip({ id: 'next', startDate: '2027-08-01', endDate: '2027-08-09' });

describe('la pochette de devant', () => {
  it('au retour : « Mes anciens voyages » pendant deux semaines, puis « Mon voyage de A à Z »', () => {
    expect(front('2027-05-15', [back])).toBe('future');
    expect(front('2027-05-16', [back])).toBe('past');
    expect(front('2027-05-29', [back])).toBe('past');
    expect(front('2027-05-30', [back])).toBe('organize');
  });

  it('sans voyage, ou avec un vieux voyage seulement : « Mon voyage de A à Z »', () => {
    expect(front('2027-05-16', [])).toBe('organize');
    expect(front('2028-01-01', [back])).toBe('organize');
  });

  it('un voyage à venir ou épinglé : rien ne change', () => {
    expect(front('2027-05-16', [back, next])).toBe('organize');
    expect(front('2027-05-16', [back], ['back'])).toBe('organize');
  });

  it('aller simple : deux semaines à partir du jour où il rejoint les anciens', () => {
    const oneWay = makeTrip({ id: 'one', startDate: '2027-05-01', endDate: '2027-05-07', oneWay: true });
    expect(front('2027-05-31', [oneWay])).toBe('future');
    expect(front('2027-06-01', [oneWay])).toBe('past');
    expect(front('2027-06-14', [oneWay])).toBe('past');
    expect(front('2027-06-15', [oneWay])).toBe('organize');
  });

  it('toujours les quatre pochettes, sur le même manège', () => {
    for (const ways of [TRAVEL_WAYS, BACK_WAYS]) {
      const turn = START_WAYS.indexOf(ways[0]);
      expect(ways).toEqual([...START_WAYS.slice(turn), ...START_WAYS.slice(0, turn)]);
    }
  });
});
