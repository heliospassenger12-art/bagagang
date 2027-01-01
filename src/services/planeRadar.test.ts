import { readFileSync } from 'fs';
import { join } from 'path';

const NAMES = JSON.parse(readFileSync(join(__dirname, '../../public/radar/planes.json'), 'utf8'));
const NOW = Date.parse('2026-12-26T10:09:44.000Z');
/** Une vraie ligne du relevé (adsb.lol, ODbL). */
const LUXAIR = { hex: '4d00dc', flight: 'LGL3783 ', r: 'LX-LEB', t: 'E295', alt_baro: 7775, gs: 273.1, track: 271.89, baro_rate: 3136, lat: 49.60099, lon: 5.947018, seen_pos: 0.135 };
const CELL = { row: 25, column: 2 };

/** Les octets du corps, comme un vrai serveur : du JSON écrit, ou un flux déjà en octets. */
const bytesOf = (body: unknown) => (body instanceof Uint8Array ? new Uint8Array(body as Uint8Array) : new Uint8Array(Buffer.from(JSON.stringify(body)))).buffer;
const answer = (body: unknown, ok = true, status = ok ? 200 : 503) => ({ ok, status, headers: new Headers(), json: async () => body, arrayBuffer: async () => bytesOf(body) });
const fetchMock = jest.fn();

/** Relit le service à neuf, dans l'app ou sur le site, avec ou sans relais. */
function service(os: 'ios' | 'web', relay?: string) {
  jest.resetModules();
  jest.doMock('react-native', () => ({ Platform: { OS: os } }));
  jest.doMock('./siteUrl', () => ({ siteUrl: (path: string) => `https://exemple.test/app/${path}` }));
  process.env.EXPO_PUBLIC_WEB_URL = 'https://exemple.test/app';
  if (relay === undefined) delete process.env.EXPO_PUBLIC_PLANE_RELAY;
  else process.env.EXPO_PUBLIC_PLANE_RELAY = relay;
  return jest.requireActual<typeof import('./planeRadar')>('./planeRadar');
}

/** Ce que répondent le site (les noms) et le service des positions. */
function world(names: () => unknown, positions: () => unknown) {
  fetchMock.mockImplementation(async (url: string) => (url.endsWith('/radar/planes.json') ? names() : positions()));
}
const askedUrls = () => fetchMock.mock.calls.map(([url]) => String(url)).filter((url) => !url.includes('exemple.test'));

const before = { fetch: global.fetch, site: process.env.EXPO_PUBLIC_WEB_URL, relay: process.env.EXPO_PUBLIC_PLANE_RELAY };
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
});
afterEach(() => jest.restoreAllMocks());
afterAll(() => {
  global.fetch = before.fetch;
  jest.dontMock('react-native');
  jest.dontMock('./siteUrl');
  for (const [name, value] of [['EXPO_PUBLIC_WEB_URL', before.site], ['EXPO_PUBLIC_PLANE_RELAY', before.relay]] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

describe('relevé des avions', () => {
  it('dans l’app : ne dit que la case regardée, rien sur la personne', async () => {
    const { canSeePlanes, fetchPlanes } = service('ios');
    world(() => answer(NAMES), () => answer({ now: NOW, ac: [LUXAIR, { ...LUXAIR, hex: '4d00dd', t: 'GLF6' }] }));
    expect(canSeePlanes()).toBe(true);
    expect(await fetchPlanes(CELL)).toMatchObject({ at: NOW, planes: [{ callsign: 'LGL3783', airline: 'Luxair', at: NOW - 135 }] });
    expect(askedUrls()).toEqual(['https://api.adsb.lol/v2/point/50/6/250']);
    const options = fetchMock.mock.calls.find(([url]) => String(url).includes('adsb.lol'))![1];
    expect(options).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
  });

  it('sur le site : par le relais, dont la réponse a déjà un âge ; sans relais, pas d’avions', async () => {
    const online = service('web', 'https://relais.test/functions/v1/avions/');
    world(() => answer(NAMES), () => answer({ age: 20_000, ac: [LUXAIR] }));
    expect(online.canSeePlanes()).toBe(true);
    expect(await online.fetchPlanes(CELL)).toMatchObject({ at: NOW - 20_000, planes: [{ at: NOW - 20_135 }] });
    expect(askedUrls()).toEqual(['https://relais.test/functions/v1/avions?cell=25.2']);

    fetchMock.mockClear();
    for (const relay of [undefined, '', '  ']) {
      const alone = service('web', relay);
      expect(alone.canSeePlanes()).toBe(false);
      expect(await alone.fetchPlanes(CELL)).toBeNull();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sans noms, sans réponse, ou réponse abîmée : rien, sans erreur', async () => {
    const { fetchPlanes } = service('ios');
    world(() => answer({}, false), () => answer({ ac: [LUXAIR] }));
    expect(await fetchPlanes(CELL)).toBeNull();
    for (const bad of [() => answer({}, false), () => answer('<html>'), () => answer({ ac: 'oups' }), () => Promise.reject(new Error('réseau'))]) {
      world(() => answer(NAMES), bad);
      expect(await fetchPlanes(CELL)).toBeNull();
    }
  });
});

describe('le trajet habituel d’un vol', () => {
  it('ne demande que ce numéro de vol ; inconnu, une liste vide ; sans réponse, on pourra redemander', async () => {
    const { fetchFlightRoute } = service('ios');
    fetchMock.mockResolvedValue(answer({ callsign: 'LGL3783', airport_codes: 'ELLX-LFMN' }));
    expect(await fetchFlightRoute('LGL3783')).toEqual(['ELLX', 'LFMN']);
    expect(askedUrls()).toEqual(['https://vrs-standing-data.adsb.lol/routes/LG/LGL3783.json']);
    fetchMock.mockResolvedValue(answer('', false, 404));
    expect(await fetchFlightRoute('LGL3783')).toEqual([]);
    fetchMock.mockResolvedValue(answer('', false, 429));
    expect(await fetchFlightRoute('LGL3783')).toBeNull();
    fetchMock.mockRejectedValue(new Error('réseau'));
    expect(await fetchFlightRoute('LGL3783')).toBeNull();
  });
});
