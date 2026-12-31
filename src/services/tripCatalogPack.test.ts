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
const FILE = { v: 1, at: '2027-01-02T14:00:00.000Z', parts: Object.fromEntries(CATALOG_PARTS.map((job) => [job, [['n1', 'Essai', 'museum', 45.9, 6.13]]])), daily: [['n2', 'Essai', 'bakery', 45.9, 6.13]] };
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

it('un relevé d’avant les dernières nouveautés est daté du jour où on l’a lu : il n’est pas relu à chaque ouverture', async () => {
  answer({ ...FILE, at: '2026-12-27T14:00:00.000Z' });
  await run();
  expect(state().daily['45.899,6.129'].at).toBe('2027-01-05T10:00:00.000Z');
  await run();
  expect(read).toHaveBeenCalledTimes(1);
});

it('fichier absent ou abîmé : comme avant, à OpenStreetMap', async () => {
  answer({ v: 9 });
  expect(await run()).toBe('idle');
  // Le fichier de la destination une fois ; le catalogue de la France, essayé ensuite, est illisible lui aussi.
  const urls = read.mock.calls.map(([url]) => url);
  expect(urls.filter((url) => url.includes('/stay/'))).toHaveLength(1);
  expect(new Set(urls)).toEqual(new Set(['https://site.test/stay/45.899,6.129.json', 'https://site.test/france/index.json']));
  expect(osm).toHaveBeenCalled();
  expect(catalogProgress(state(), [TARGET]).done).toBe(7);
});

it('« Mettre à jour » demande à OpenStreetMap, sauf les stades : le fichier du site en connaît plus', async () => {
  answer({ ...FILE, at: '2026-12-28T08:00:00.000Z', parts: { ...FILE.parts, sport: [['q428115', 'Parc des Sports', 'stadium', 45.917, 6.12, 't', '', '', '', 'Q428115', '', '', '', 'athletics', 15660]] } });
  await run();
  await run({ force: true });
  expect(read).toHaveBeenCalledTimes(2);
  expect(osm).toHaveBeenCalled();
  const sport = state().areas['45.899,6.129'].parts.sport;
  expect(sport?.rows.map((row) => row[0])).toEqual(['q428115']);
  // Relus aujourd'hui : ils ne sont pas redemandés à chaque ouverture.
  expect(sport?.at).toBe('2027-01-05T10:00:00.000Z');
});

it('une commune sans fichier à elle : les cases de la France, sans OpenStreetMap', async () => {
  const village = { latitude: 43.77, longitude: 2.15 };
  const target: CatalogTarget = { center: village, daily: village, snow: false };
  read.mockImplementation(async (url, _ms, _cache, take) => {
    const json = url.endsWith('france/index.json')
      ? { at: '2026-12-28T08:00:00.000Z', cells: ['43.5_2', '43.5_1.5'], sorties: ['43.5_2'], table: ['43.5_2'] }
      : { eat: [['n1', 'Auberge', 'restaurant', 43.771, 2.151]], fun: [['n2', 'Piscine', 'pool', 43.772, 2.15]], daily: [['n3', 'Fournil', 'bakery', 43.77, 2.151]] };
    return take({ json: async () => json, arrayBuffer: async () => new ArrayBuffer(0) }, 0);
  });
  await downloadTripCatalog([target], { fetcher: osm as unknown as Fetcher, pauseMs: 0, manual: true, now: () => Date.parse('2027-01-05T10:00:00.000Z') });
  expect(osm).not.toHaveBeenCalled();
  expect(catalogProgress(state(), [target])).toEqual({ total: 7, done: 7 });
  expect(state().areas['43.770,2.150'].parts.fun?.rows).toHaveLength(1);
});

it('des restos gardés avant l’arrivée des cuisines et des régimes : relus sur le site, sans OpenStreetMap, une seule fois', async () => {
  answer(FILE);
  await run();
  // Comme sur un téléphone d'avant : les restos ont la date du relevé.
  const area = state().areas['45.899,6.129'];
  useTripCatalogStore.setState({ catalog: { ...state(), areas: { '45.899,6.129': { ...area, parts: { ...area.parts, eat: { ...area.parts.eat!, at: '2026-12-28T08:00:00.000Z' } } } } } });
  answer({ ...FILE, at: '2026-12-28T08:00:00.000Z', parts: { ...FILE.parts, eat: [['n9', 'Essai', 'restaurant', 45.9, 6.13, 'fY+']] } });
  await run();
  expect(osm).not.toHaveBeenCalled();
  expect(state().areas['45.899,6.129'].parts.eat).toMatchObject({ at: '2027-01-05T10:00:00.000Z', rows: [['n9', 'Essai', 'restaurant', 45.9, 6.13, 'fY+']] });
  const before = read.mock.calls.length;
  await run();
  expect(read).toHaveBeenCalledTimes(before);
});
