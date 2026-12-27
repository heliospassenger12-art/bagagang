/** Destination préparée d'avance : tout vient du fichier du site, rien n'est demandé à OpenStreetMap. */
import { CATALOG_PARTS, catalogProgress, type CatalogTarget } from '@/domain/tripCatalog';

import type { Fetcher } from './discoverOsm';
import { readOpen } from './openFiles';
import { clearTripCatalog, downloadTripCatalog, useTripCatalogStore } from './tripCatalog';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/data/stayPacks', () => ({ STAY_PACKS: ['45.899,6.129'] }));
jest.mock('./openFiles', () => ({ siteFile: (path: string) => `https://site.test/${path}`, readOpen: jest.fn() }));

const CENTER = { latitude: 45.899, longitude: 6.129 };
const TARGET: CatalogTarget = { center: CENTER, daily: CENTER, snow: false };
const FILE = { v: 1, at: '2026-12-27T14:00:00.000Z', parts: Object.fromEntries(CATALOG_PARTS.map((job) => [job, [['n1', 'Essai', 'museum', 45.9, 6.13]]])), daily: [['n2', 'Essai', 'bakery', 45.9, 6.13]] };
const read = jest.mocked(readOpen);
const answer = (json: unknown) => read.mockImplementation(async (_url, _ms, _cache, take) => take({ json: async () => json, arrayBuffer: async () => new ArrayBuffer(0) }, 0));
const osm = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ elements: [] }) }));
const run = (extra: { force?: boolean; at?: string } = {}) =>
  downloadTripCatalog([TARGET], { fetcher: osm as unknown as Fetcher, pauseMs: 0, manual: true, force: extra.force, now: () => Date.parse(extra.at ?? '2027-01-05T10:00:00.000Z') });
const state = () => useTripCatalogStore.getState().catalog;

beforeEach(() => {
  clearTripCatalog();
  jest.clearAllMocks();
});

it('un seul fichier lu, les sept parties sont là, avec la date des données', async () => {
  answer(FILE);
  expect(await run()).toBe('idle');
  expect(read).toHaveBeenCalledTimes(1);
  expect(read.mock.calls[0][0]).toBe('https://site.test/stay/45.899,6.129.json');
  expect(osm).not.toHaveBeenCalled();
  expect(catalogProgress(state(), [TARGET])).toEqual({ total: 7, done: 7 });
  expect(state().daily['45.899,6.129'].at).toBe(FILE.at);
});

it('fichier absent ou abîmé : comme avant, à OpenStreetMap', async () => {
  answer({ v: 9 });
  expect(await run()).toBe('idle');
  expect(read).toHaveBeenCalledTimes(1);
  expect(osm).toHaveBeenCalled();
  expect(catalogProgress(state(), [TARGET]).done).toBe(7);
});

it('« Mettre à jour » demande à OpenStreetMap', async () => {
  answer(FILE);
  await run();
  await run({ force: true });
  expect(read).toHaveBeenCalledTimes(1);
  expect(osm).toHaveBeenCalled();
});
