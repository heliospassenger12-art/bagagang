/** Lecture des cases de la France : le moins possible, et jamais une moitié de réponse. */
import { francePart } from './franceCatalog';
import { readOpen } from './openFiles';

jest.mock('./openFiles', () => ({ siteFile: (path: string) => `https://site.test/${path}`, readOpen: jest.fn() }));
const read = jest.mocked(readOpen);
const files: Record<string, unknown> = {};
const asked = () => read.mock.calls.map(([url]) => url.replace('https://site.test/france/', ''));
const table = (from: number, latitude: number) => ({ eat: Array.from({ length: 45 }, (_, row) => [`n${from + row}`, `Table ${from + row}`, 'restaurant', latitude, 2.15]) });
const here = { latitude: 43.77, longitude: 2.15 };

beforeEach(() => {
  read.mockReset();
  read.mockImplementation(async (url, _ms, _cache, take) => {
    const name = url.replace('https://site.test/france/', '');
    return name in files ? take({ json: async () => files[name], arrayBuffer: async () => new ArrayBuffer(0) }, 0) : null;
  });
});

it('hors de France : rien n’est lu', async () => {
  expect(await francePart('eat', { latitude: 40.4, longitude: -3.7 })).toBeNull();
  expect(read).not.toHaveBeenCalled();
});

it('sans réseau : `null`, puis on réessaie ; assez de tables tout près : une seule case lue, gardée en mémoire', async () => {
  expect(await francePart('eat', here)).toBeNull();
  files['index.json'] = { at: '2026-12-28T08:00:00.000Z', cells: ['43.5_2', '43.5_1.5'], sorties: ['43.5_2'], table: ['43.5_2-20', '43.5_2-22'] };
  files['table/43.5_2-20.json'] = table(1, 43.771);
  const found = await francePart('eat', here);
  expect(found?.places).toHaveLength(45);
  expect(found?.at).toBe('2026-12-28T08:00:00.000Z');
  expect(asked()).toEqual(['index.json', 'index.json', 'table/43.5_2-20.json']);
  await francePart('eat', here);
  expect(read).toHaveBeenCalledTimes(3);
});

it('une case manque : `null`, jamais une moitié de réponse', async () => {
  expect(await francePart('visit', here)).toBeNull();
});
