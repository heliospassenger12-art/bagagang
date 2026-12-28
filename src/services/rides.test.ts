import { packRides, type RideNetwork } from '@/domain/rides';

import type { Fetcher } from './discoverOsm';
import { clearRides, loadRides, useRideStore } from './rides';

// eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
const mockRead = jest.fn();
jest.mock('./openFiles', () => ({ siteFile: (path: string) => `https://essai/${path}`, readOpen: (...args: unknown[]) => mockRead(...args) }));
jest.mock('@/data/ridePacks', () => ({ RIDE_PACK_KM: 9, RIDE_PACKS: ['45.90,6.13'] }));

const PACK: RideNetwork = {
  stops: [{ name: 'Gare', latitude: 45.9, longitude: 6.12 }, { name: 'Lac', latitude: 45.9, longitude: 6.16 }],
  lines: [{ kind: 'bus', name: '2', color: null, to: 'Lac', stops: [0, 1] }],
};
const A = { latitude: 45.901, longitude: 6.121 };
const B = { latitude: 45.901, longitude: 6.159 };
/** Loin de toute ville préparée. */
const FAR = { latitude: 44.123456, longitude: 3.123456 };
const HOME = { latitude: 44.129876, longitude: 3.129876, home: true };
const answer = (body: unknown, ok = true) => jest.fn<ReturnType<Fetcher>, Parameters<Fetcher>>(async () => ({ ok, status: ok ? 200 : 504, json: async () => body }) as never);
const trip = () => useRideStore.getState().trips.t1;

beforeEach(() => {
  clearRides();
  mockRead.mockReset();
  mockRead.mockImplementation(async (_url, _ms, _cache, take) => take({ json: async () => JSON.parse(JSON.stringify(packRides(PACK))) }));
});

it('une ville préparée : son fichier suffit, rien n’est demandé à OpenStreetMap', async () => {
  const fetcher = answer({});
  await loadRides('t1', [A, B], fetcher);
  expect(fetcher).not.toHaveBeenCalled();
  expect(mockRead.mock.calls[0][0]).toBe('https://essai/stay/trajets/45.90,6.13.json');
  expect(trip().spots).toHaveLength(2);
  // Mêmes endroits : plus aucune lecture.
  await loadRides('t1', [A, B], fetcher);
  expect(mockRead).toHaveBeenCalledTimes(1);
});

it('ailleurs : une seule demande, sans aucun point précis', async () => {
  const fetcher = answer({ elements: [] });
  await loadRides('t1', [FAR, HOME], fetcher);
  expect(fetcher).toHaveBeenCalledTimes(1);
  const asked = JSON.stringify(fetcher.mock.calls[0]);
  expect(decodeURIComponent(asked)).toContain('44.123,3.123');
  expect(decodeURIComponent(asked)).toContain('44.13,3.13');
  expect(asked).not.toMatch(/123456|129876|44\.1299|3\.1299/);
  expect(trip().spots).toHaveLength(2);
});

it('un serveur en panne : rien n’est gardé, et on n’insiste pas', async () => {
  const fetcher = answer(null, false);
  await loadRides('t1', [FAR, HOME], fetcher, 1_000_000_000);
  expect(trip()).toBeUndefined();
  const calls = fetcher.mock.calls.length;
  await loadRides('t1', [FAR, HOME], fetcher, 1_000_060_000);
  expect(fetcher).toHaveBeenCalledTimes(calls);
  await loadRides('t1', [FAR, HOME], fetcher, 1_000_300_000);
  expect(fetcher.mock.calls.length).toBeGreaterThan(calls);
});

it('se déconnecter efface tout', async () => {
  await loadRides('t1', [A, B], answer({}));
  clearRides();
  expect(useRideStore.getState().trips).toEqual({});
});
