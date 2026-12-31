/** Lecture de `public/liens/` : un ou deux petits fichiers, rien demandé à un tiers. */
import { readOpen } from './openFiles';
import { loadPlaceLinks } from './placeLinks';

jest.mock('./openFiles', () => ({ siteFile: (path: string) => `https://site.test/${path}`, readOpen: jest.fn() }));
const read = jest.mocked(readOpen);
const files: Record<string, unknown> = {
  'liens/1.json': { n1: ['https://lou.test', 'https://lou.test/carte'], Q513: ['https://musee.test'] },
  'liens/enseignes.json': { sherpa: 'https://sherpa.test', louche: 'ftp://louche.test' },
};
let down = false;
beforeEach(() => {
  read.mockReset();
  read.mockImplementation(async (url, _ms, _cache, take, _signal, absent) => {
    if (down) return null;
    const name = url.replace('https://site.test/', '');
    return name in files ? take({ json: async () => files[name], arrayBuffer: async () => new ArrayBuffer(0) }, 0) : absent!;
  });
});

it('sans réseau : ce que la fiche sait déjà, et on réessaiera', async () => {
  down = true;
  expect(await loadPlaceLinks({ id: 'osm:node/1' })).toEqual({ site: null, menu: null, brand: null });
  down = false;
  expect(await loadPlaceLinks({ id: 'osm:node/1' })).toEqual({ site: 'https://lou.test/', menu: 'https://lou.test/carte', brand: null });
});

it('la fiche Wikidata d’un lieu d’OpenStreetMap donne aussi son site', async () => {
  expect((await loadPlaceLinks({ id: 'osm:way/9', wikidata: 'Q513' })).site).toBe('https://musee.test/');
});

it('sans site à lui, un magasin a celui de son enseigne, dit comme tel', async () => {
  expect(await loadPlaceLinks({ id: 'osm:node/40', brand: 'Sherpa' })).toEqual({ site: null, menu: null, brand: 'https://sherpa.test/' });
  expect((await loadPlaceLinks({ id: 'osm:node/40', brand: 'Louche' })).brand).toBeNull();
  expect((await loadPlaceLinks({ id: 'osm:node/1', brand: 'Sherpa' })).brand).toBeNull();
  expect((await loadPlaceLinks({ id: 'osm:node/40', brand: 'constructor' })).brand).toBeNull();
});
