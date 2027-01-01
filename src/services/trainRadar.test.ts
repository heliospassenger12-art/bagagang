import { readFileSync } from 'fs';
import { join } from 'path';

import { TRAINS } from '@/domain/__fixtures__/trains';

const RAILS = JSON.parse(readFileSync(join(__dirname, '../../public/radar/rails.json'), 'utf8'));
const FEED = Uint8Array.from(atob(TRAINS), (c) => c.charCodeAt(0));
/** L'heure écrite dans le relevé. */
const WRITTEN = Date.parse('2026-12-26T10:09:40.000Z');

/** Les octets du corps, comme un vrai serveur : du JSON écrit, ou un flux déjà en octets. */
const bytesOf = (body: unknown) => (body instanceof Uint8Array ? new Uint8Array(body as Uint8Array) : new Uint8Array(Buffer.from(JSON.stringify(body)))).buffer;
const answer = (body: unknown, ok = true) => ({ ok, headers: new Headers(), json: async () => body, arrayBuffer: async () => bytesOf(body) });
const fetchMock = jest.fn();

/** Relit le service à neuf : il garde les rails en mémoire. */
function service() {
  jest.resetModules();
  process.env.EXPO_PUBLIC_WEB_URL = 'https://exemple.test/app';
  return jest.requireActual<typeof import('./trainRadar')>('./trainRadar');
}

/** Ce que répondent le site (les rails) et le point d'accès national (les trains). */
function world(rails: () => unknown, trains: () => unknown) {
  fetchMock.mockImplementation(async (url: string) => (url.endsWith('/radar/rails.json') ? rails() : trains()));
}

const before = { fetch: global.fetch, site: process.env.EXPO_PUBLIC_WEB_URL };
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  jest.spyOn(Date, 'now').mockReturnValue(WRITTEN + 90_000);
});
afterEach(() => jest.restoreAllMocks());
afterAll(() => {
  global.fetch = before.fetch;
  if (before.site === undefined) delete process.env.EXPO_PUBLIC_WEB_URL;
  else process.env.EXPO_PUBLIC_WEB_URL = before.site;
});

describe('relevé des trains de la SNCF', () => {
  it('lit les trains et l’heure du relevé ; ne dit rien de la personne ni de ce qu’elle regarde', async () => {
    const { fetchTrains } = service();
    world(() => answer(RAILS), () => answer(FEED));
    const report = await fetchTrains();
    expect(report?.trains.map(({ number }) => number)).toEqual(['6964', '3634', '136843']);
    expect(report?.at).toBe(WRITTEN);
    const [url, options] = fetchMock.mock.calls.find(([asked]) => !String(asked).includes('exemple.test'))!;
    expect(url).toBe('https://proxy.transport.data.gouv.fr/resource/sncf-gtfs-rt-trip-updates');
    expect(options).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
  });

  it('les rails ne sont demandés qu’une fois', async () => {
    const { fetchTrains } = service();
    world(() => answer(RAILS), () => answer(FEED));
    await fetchTrains();
    await fetchTrains();
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('rails.json'))).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('sans rails, sans réponse, réponse abîmée ou relevé trop vieux : rien, sans erreur', async () => {
    const { fetchTrains, TRAINS_STALE_MS } = service();
    world(() => answer({}, false), () => answer(FEED));
    expect(await fetchTrains()).toBeNull();
    world(() => answer(RAILS), () => answer(FEED, false));
    expect(await fetchTrains()).toBeNull();
    world(() => answer(RAILS), () => answer(new TextEncoder().encode('<html>')));
    expect(await fetchTrains()).toBeNull();
    world(() => answer(RAILS), () => Promise.reject(new Error('réseau')));
    expect(await fetchTrains()).toBeNull();
    world(() => answer(RAILS), () => answer(FEED));
    jest.mocked(Date.now).mockReturnValue(WRITTEN + TRAINS_STALE_MS + 1000);
    expect(await fetchTrains()).toBeNull();
  });
});
