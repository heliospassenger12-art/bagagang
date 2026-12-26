import { LIVE_NETWORKS, type LiveNetwork } from '@/data/transport/liveNetworks';

const PLAN = { version: 1, network: 'essai', date: '2026-12-26', until: '20270325', stops: [['Gare', 0, 0, ['1']]], lines: [{ id: 'A', name: 'A', kind: 'tram', ways: [{ dir: 0, to: 'Gare', shape: '????', stops: [0] }] }] };
const network: LiveNetwork = { ...LIVE_NETWORKS[0], id: 'essai' };
const answer = (body: unknown, ok = true) => ({ ok, json: async () => body, arrayBuffer: async () => new Uint8Array(body as number[]).buffer });

const fetchMock = jest.fn();
type Service = typeof import('./liveTransit');
/** Relit le service à neuf : il garde les plans en mémoire. */
function service(site: string | undefined): Service {
  jest.resetModules();
  if (site === undefined) delete process.env.EXPO_PUBLIC_WEB_URL;
  else process.env.EXPO_PUBLIC_WEB_URL = site;
  return jest.requireActual<Service>('./liveTransit');
}

const before = { fetch: global.fetch, site: process.env.EXPO_PUBLIC_WEB_URL };
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});
afterAll(() => {
  global.fetch = before.fetch;
  if (before.site === undefined) delete process.env.EXPO_PUBLIC_WEB_URL;
  else process.env.EXPO_PUBLIC_WEB_URL = before.site;
});

describe('plan des lignes', () => {
  it('sur le téléphone, vient du site, une seule fois', async () => {
    const { loadLivePlan } = service('https://exemple.test/app/');
    fetchMock.mockResolvedValue(answer(PLAN));
    const plan = await loadLivePlan(network);
    expect(plan?.lines[0].name).toBe('A');
    expect(await loadLivePlan(network)).toBe(plan);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('https://exemple.test/app/transit/essai.json');
  });

  it('absent, abîmé ou sans site : rien, et on pourra réessayer', async () => {
    const { loadLivePlan } = service('https://exemple.test');
    fetchMock.mockResolvedValueOnce(answer({}, false)).mockResolvedValueOnce(answer('<html>')).mockResolvedValueOnce(answer(PLAN));
    expect(await loadLivePlan(network)).toBeNull();
    expect(await loadLivePlan(network)).toBeNull();
    expect(await loadLivePlan(network)).not.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    // `resetModules` remet à zéro le compteur de `fetch` : on repart donc de rien.
    expect(await service(undefined).loadLivePlan(network)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('positions et passages', () => {
  it('ne dit rien de la personne : ni cookie, ni page d’origine, jamais de copie gardée', async () => {
    const { fetchLiveVehicles } = service('https://exemple.test');
    // En-tête d'un relevé vide : version « 2.0 », heure 1000.
    fetchMock.mockResolvedValue(answer([0x0a, 0x08, 0x0a, 0x03, 0x32, 0x2e, 0x30, 0x18, 0xe8, 0x07]));
    expect(await fetchLiveVehicles(network)).toEqual({ at: 1000, vehicles: [] });
    expect(fetchMock).toHaveBeenCalledWith(network.vehicles, expect.objectContaining({ credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' }));
  });

  it('réseau muet : null, sans erreur', async () => {
    const { fetchLiveVehicles, fetchStopBoards } = service('https://exemple.test');
    fetchMock.mockRejectedValue(new Error('coupé'));
    expect(await fetchLiveVehicles(network)).toBeNull();
    expect(await fetchStopBoards(network, ['1', '2'])).toBeNull();
    expect(await fetchStopBoards(network, [])).toBeNull();
    expect(await fetchStopBoards({ ...network, board: null }, ['1'])).toBeNull();
  });

  it('demande huit quais au plus et garde ceux qui répondent', async () => {
    const { fetchStopBoards } = service('https://exemple.test');
    const board = { Siri: { ServiceDelivery: { ResponseTimestamp: '2026-12-26T00:34:20Z', StopMonitoringDelivery: [{ MonitoredStopVisit: [] }] } } };
    fetchMock.mockResolvedValueOnce(answer({}, false)).mockResolvedValue(answer(board));
    const boards = await fetchStopBoards(network, Array.from({ length: 12 }, (_, i) => `q${i}`));
    expect(fetchMock).toHaveBeenCalledTimes(8);
    expect(boards).toHaveLength(7);
    expect(fetchMock.mock.calls[0][0]).toBe(network.board!('q0'));
  });
});
