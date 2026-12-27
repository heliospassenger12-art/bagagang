/** Lignes préparées d'avance : lues sur le site, jamais redemandées à OpenStreetMap ; et jamais de recherche au point 0, 0. */
import { readOpen } from './openFiles';
import { downloadTransitLines, useTransitLines } from './transitLines';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/data/transitPacks', () => ({ TRANSIT_PACKS: ['45.76,4.83'] }));
jest.mock('./openFiles', () => ({ siteFile: (path: string) => `https://site.test/${path}`, readOpen: jest.fn() }));

const LYON = { latitude: 45.758, longitude: 4.832 };
const FILE = { fetchedAt: '2026-12-27T14:00:00.000Z', lines: [{ id: '1', mode: 'subway', ref: 'A', name: 'Essai', from: 'Ici', to: 'Là', color: null, stops: [] }] };
const read = jest.mocked(readOpen);
const answer = (json: unknown) => read.mockImplementation(async (_url, _ms, _cache, take) => take({ json: async () => json, arrayBuffer: async () => new ArrayBuffer(0) }, 0));
const osm = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({ elements: [] }) }));

beforeEach(() => {
  useTransitLines.setState({ entries: {} });
  jest.clearAllMocks();
});

it('première fois : le fichier du site ; « Mettre à jour » : OpenStreetMap', async () => {
  answer(FILE);
  expect(await downloadTransitLines(LYON, osm as never)).toBe('ok');
  expect(read.mock.calls[0][0]).toBe('https://site.test/stay/lignes/45.76,4.83.json');
  expect(useTransitLines.getState().entries['45.76,4.83']).toMatchObject({ fetchedAt: FILE.fetchedAt, lines: [{ ref: 'A' }] });
  expect(osm).not.toHaveBeenCalled();
  await downloadTransitLines(LYON, osm as never);
  expect(osm).toHaveBeenCalledTimes(2);
});

it('fichier illisible : OpenStreetMap', async () => {
  answer({ lines: 'non' });
  await downloadTransitLines(LYON, osm as never);
  expect(osm).toHaveBeenCalledTimes(2);
});

it('ville sans point connu (0, 0) : aucune demande', async () => {
  expect(await downloadTransitLines({ latitude: 0, longitude: 0 }, osm as never)).toBe('error');
  expect(osm).not.toHaveBeenCalled();
});
