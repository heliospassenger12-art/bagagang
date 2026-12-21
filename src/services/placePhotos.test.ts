import { clearPlacePhotoCache, knownPlacePhoto, loadPlacePhoto, type PhotoFetcher } from './placePhotos';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const OSM = { id: 'osm:node/1', source: 'osm' as const, wikidata: 'Q1234' };
const CLAIMS = { claims: { P18: [{ rank: 'normal', mainsnak: { datavalue: { value: 'High Line.jpg' } } }] } };
const INFO = {
  query: {
    pages: {
      '1': {
        imageinfo: [
          {
            thumburl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/High_Line.jpg/640px-High_Line.jpg',
            thumbwidth: 640,
            thumbheight: 400,
            descriptionurl: 'https://commons.wikimedia.org/wiki/File:High_Line.jpg',
            extmetadata: { Artist: { value: 'Jean' }, LicenseShortName: { value: 'CC BY 2.0' } },
          },
        ],
      },
    },
  },
};

function fakeFetcher(): { fetcher: PhotoFetcher; urls: string[] } {
  const urls: string[] = [];
  const fetcher: PhotoFetcher = async (url) => {
    urls.push(url);
    return { ok: true, json: async () => (url.includes('wikidata') ? CLAIMS : INFO) };
  };
  return { fetcher, urls };
}

beforeEach(() => clearPlacePhotoCache());

describe('photos des lieux', () => {
  it('lieu OpenStreetMap avec lien Wikidata : image officielle, puis gardée sur le téléphone', async () => {
    const { fetcher, urls } = fakeFetcher();
    expect(knownPlacePhoto(OSM)).toBeUndefined();
    const photo = await loadPlacePhoto(OSM, { fetcher });
    expect(photo).toMatchObject({ author: 'Jean', license: 'CC BY 2.0' });
    expect(urls).toHaveLength(2);
    // N'envoie que l'identifiant public du lieu.
    expect(urls[0]).toContain('entity=Q1234');
    expect(await loadPlacePhoto(OSM, { fetcher })).toEqual(photo);
    expect(urls).toHaveLength(2);
    expect(knownPlacePhoto(OSM)).toEqual(photo);
  });

  it('lieu OpenStreetMap avec sa photo Commons : lue directement (sans Wikidata)', async () => {
    const { fetcher, urls } = fakeFetcher();
    const shop = { id: 'osm:node/3', source: 'osm' as const, wikidata: null, commonsFile: 'Roscioli Roma.jpg' };
    expect(await loadPlacePhoto(shop, { fetcher })).toMatchObject({ author: 'Jean' });
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain('commons.wikimedia.org');
    expect(knownPlacePhoto(shop)).toMatchObject({ author: 'Jean' });
  });

  it('sans lien Wikidata : aucune recherche (jamais « au nom »)', async () => {
    const { fetcher, urls } = fakeFetcher();
    expect(await loadPlacePhoto({ id: 'osm:node/2', source: 'osm', wikidata: null }, { fetcher })).toBeNull();
    expect(urls).toEqual([]);
  });

  it('sans réseau : pas de photo, pas d’erreur', async () => {
    const fetcher: PhotoFetcher = async () => {
      throw new Error('offline');
    };
    await expect(loadPlacePhoto(OSM, { fetcher })).resolves.toBeNull();
    expect(knownPlacePhoto(OSM)).toBeUndefined();
  });

  it('catalogue : rien n’est demandé au réseau', async () => {
    const { fetcher, urls } = fakeFetcher();
    await loadPlacePhoto({ id: 'rome-colosseum', source: 'catalog' }, { fetcher });
    expect(urls).toEqual([]);
  });

  it('lieu généré (catalogue + photo Commons de sa fiche Wikidata) : la photo est lue en ligne, avec son crédit', async () => {
    const { fetcher, urls } = fakeFetcher();
    const place = { id: 'madrid-q160112', source: 'catalog' as const, wikidata: 'Q160112', commonsFile: 'Museo del Prado.jpg' };
    expect(knownPlacePhoto(place)).toBeUndefined();
    await loadPlacePhoto(place, { fetcher });
    expect(urls.length).toBe(1);
    expect(urls[0]).toContain('commons.wikimedia.org');
  });
});
