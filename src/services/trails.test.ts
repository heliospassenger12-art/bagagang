const mockFiles: Record<string, unknown> = {};
const mockAsked: string[] = [];
jest.mock('./openFiles', () => ({
  siteFile: (path: string) => `https://site/${path}`,
  readOpen: jest.fn(async (url: string) => {
    mockAsked.push(url);
    return mockFiles[url.replace('https://site/sentiers/', '')] ?? null;
  }),
}));

import { clearTrails, trailsAround } from './trails';

const row = (id: string, lat: number, lon: number) => [id, 'w', `Balade ${id}`, 'Annecy', 8, 300, 300, 900, lat, lon, 1, 10, 0, 0, 0, '0,0 100,100', 0, ''];

beforeEach(() => {
  clearTrails();
  mockAsked.length = 0;
  for (const key of Object.keys(mockFiles)) delete mockFiles[key];
});

test('ne lit que les cases voisines qui existent, rend du plus près au plus loin', async () => {
  mockFiles['index.json'] = { at: '2027-01-01', cases: ['45.5_6', '48.5_7'], balades: [], ski: [], grands: [], fond: [] };
  mockFiles['cases/45.5_6.json'] = [row('loin', 45.99, 6.3), row('pres', 45.9, 6.13), row('hors', 45.51, 6.45)];
  const found = await trailsAround({ latitude: 45.9, longitude: 6.12 }, 20);
  expect(found?.map(({ trail }) => trail.id)).toEqual(['pres', 'loin']);
  expect(mockAsked.filter((url) => url.includes('cases/'))).toEqual(['https://site/sentiers/cases/45.5_6.json']);
});

test('pas de réponse : null, et la fois d’après on redemande', async () => {
  expect(await trailsAround({ latitude: 45.9, longitude: 6.12 }, 20)).toBeNull();
  mockFiles['index.json'] = { at: '2027-01-01', cases: [], balades: [], ski: [], grands: [], fond: [] };
  expect(await trailsAround({ latitude: 45.9, longitude: 6.12 }, 20)).toEqual([]);
});
