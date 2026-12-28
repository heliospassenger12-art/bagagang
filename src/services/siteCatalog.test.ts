/** Lecture des cases du site : le moins possible, et jamais une moitié de réponse. */
import { sitePart } from './siteCatalog';
import { readOpen } from './openFiles';

jest.mock('./openFiles', () => ({ siteFile: (path: string) => `https://site.test/${path}`, readOpen: jest.fn() }));
const read = jest.mocked(readOpen);
const files: Record<string, unknown> = {};
const asked = () => read.mock.calls.map(([url]) => url.replace('https://site.test/', ''));
const table = (from: number, latitude: number) => ({ eat: Array.from({ length: 45 }, (_, row) => [`n${from + row}`, `Table ${from + row}`, 'restaurant', latitude, 2.15]) });
const here = { latitude: 43.77, longitude: 2.15 };

beforeEach(() => {
  read.mockReset();
  read.mockImplementation(async (url, _ms, _cache, take) => {
    const name = url.replace('https://site.test/', '');
    return name in files ? take({ json: async () => files[name], arrayBuffer: async () => new ArrayBuffer(0) }, 0) : null;
  });
});

it('hors de France : les cases du monde, sans demander celles de la France', async () => {
  files['monde/index.json'] = { at: '2026-12-21T00:00:00.000Z', world: true, sorties: [], table: ['32_136'] };
  files['monde/table/32_136.json'] = table(1, 35.011);
  // Loin de Kyoto, rien : c'est une réponse, pas une panne.
  expect((await sitePart('eat', { latitude: -30, longitude: -120 }))?.places).toEqual([]);
  files['monde/table/32_136.json'] = { eat: [['n1', 'Ichiran', 'restaurant', 35.01, 136.01]] };
  expect((await sitePart('eat', { latitude: 35.01, longitude: 136 }))?.places.map((place) => place.name)).toEqual(['Ichiran']);
  expect(new Set(asked())).toEqual(new Set(['monde/index.json', 'monde/table/32_136.json']));
});

it('sans réseau : `null`, puis on réessaie ; assez de tables tout près : une seule case lue, gardée en mémoire', async () => {
  expect(await sitePart('eat', here)).toBeNull();
  files['france/index.json'] = { at: '2026-12-28T08:00:00.000Z', cells: ['43.5_2', '43.5_1.5'], sorties: ['43.5_2'], table: ['43.5_2-20', '43.5_2-22'] };
  files['france/table/43.5_2-20.json'] = table(1, 43.771);
  const found = await sitePart('eat', here);
  expect(found?.places).toHaveLength(45);
  expect(found?.at).toBe('2026-12-28T08:00:00.000Z');
  expect(asked()).toEqual(['france/index.json', 'france/index.json', 'france/table/43.5_2-20.json']);
  await sitePart('eat', here);
  expect(read).toHaveBeenCalledTimes(3);
});

it('une case manque : `null`, jamais une moitié de réponse', async () => {
  expect(await sitePart('visit', here)).toBeNull();
});
