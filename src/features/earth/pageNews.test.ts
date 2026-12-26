import { isCreditLink } from '@/earth/creditLinks';

import { readPageNews } from './pageNews';

const read = (news: unknown) => readPageNews(JSON.stringify(news));

describe('nouvelles de la carte (app iPhone)', () => {
  it('reconnaît chaque nouvelle du moteur', () => {
    const camera = { type: 'camera', camera: { lon: -0.57, lat: 44.84, zoom: 14, pitch: 50, bearing: 0 }, spanKm: 2, settled: true, byUser: false };
    for (const news of [
      { type: 'page', works: true },
      { type: 'ready' },
      { type: 'arrived' },
      { type: 'failed', reason: 'network' },
      camera,
      { type: 'pin', id: 'a' },
      { type: 'vehicle', id: 'b' },
      { type: 'stop', id: 's' },
      { type: 'traveller', id: 't' },
      { type: 'press', lon: 1, lat: 2, zoom: 12 },
      { type: 'hold', lon: 1, lat: 2 },
      { type: 'snapshot', key: 'still', data: 'data:image/jpeg;base64,AA==', spots: [null], credit: '©' },
      { type: 'snapshot', key: 'still', data: null },
    ]) expect(read(news)).toEqual(news);
  });

  it('ignore le reste, sans erreur', () => {
    for (const news of [null, 3, 'ready', [], {}, { type: 'constructor' }, { type: 'open', url: 'https://ailleurs.test' }, { type: 'press', lon: '1', lat: 2, zoom: 3 }, { type: 'failed', reason: 'autre' }, { type: 'camera', camera: { lon: 1 } }, { type: 'pin' }, { type: 'snapshot', key: 'still', data: 'https://ailleurs.test/image.png' }])
      expect(read(news)).toBeNull();
    expect(readPageNews('pas du JSON')).toBeNull();
  });
});

describe('liens de la carte', () => {
  it('seuls ceux des crédits s’ouvrent', () => {
    expect(isCreditLink('https://openfreemap.org/')).toBe(true);
    expect(isCreditLink('https://www.openstreetmap.org/copyright')).toBe(true);
    for (const url of ['https://openfreemap.org.ailleurs.test/', 'https://www.openstreetmap.org/copyright/../login', 'https://ailleurs.test', 'tel:112', 'http://openfreemap.org', '']) expect([url, isCreditLink(url)]).toEqual([url, false]);
  });
});
