import { LIVE_NETWORKS, type LiveNetwork } from '@/data/transport/liveNetworks';

const PLAN = { version: 1, network: 'essai', date: '2026-12-26', until: '20270325', stops: [['Gare', 0, 0, ['1']]], lines: [{ id: 'A', name: 'A', kind: 'tram', ways: [{ dir: 0, to: 'Gare', shape: '????', stops: [0] }] }] };
const network: LiveNetwork = { ...LIVE_NETWORKS[0], id: 'essai' };
/** Un fichier de passages (heure 1000) d'une seule course, « t » sur la ligne A : quai « 1 » à 2000, puis « 9 » à 3000. */
const TIMES = Array.from(atob('CggKAzIuMBjoBxIhCgFlGhwKBgoBdCoBQRIIEgMQ0A8iATESCBIDELgXIgE5'), (c) => c.charCodeAt(0));
/** Un relevé (heure 1000) d'un véhicule par ligne citée. */
const block = (field: number, body: readonly number[]) => [(field << 3) | 2, body.length, ...body];
const word = (field: number, value: string) => block(field, [...value].map((letter) => letter.charCodeAt(0)));
const place = (field: number, value: number) => [(field << 3) | 5, ...new Uint8Array(new Float32Array([value]).buffer)];
const vehiclesOf = (...routes: string[]) => [
  0x0a, 0x08, 0x0a, 0x03, 0x32, 0x2e, 0x30, 0x18, 0xe8, 0x07,
  ...routes.flatMap((route) => block(2, [...word(1, route), ...block(4, [...block(1, word(5, route)), ...block(2, [...place(1, 43.6), ...place(2, 4)])])])),
];
/** Un plan de deux arrêts : la gare (quai « 1 ») et la plage (quai « 9 »). */
const readPlanOf = () => jest.requireActual<typeof import('@/domain/liveTransit')>('@/domain/liveTransit').readPlan({ ...PLAN, stops: [['Gare', 0, 0, ['1']], ['Plage', 0, 100, ['9']]] });
/** Les octets du corps, comme un vrai serveur : du JSON écrit, ou un flux déjà en octets. */
const bytesOf = (body: unknown) => (Array.isArray(body) || body instanceof Uint8Array ? new Uint8Array(body as Uint8Array) : new Uint8Array(Buffer.from(JSON.stringify(body)))).buffer;
const answer = (body: unknown, ok = true, size?: number) => ({ ok, headers: new Headers(size ? { 'content-length': String(size) } : {}), json: async () => body, arrayBuffer: async () => bytesOf(body) });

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

  it('donne le nom de l’app au service qui le demande, et à lui seul', async () => {
    const { fetchLiveVehicles } = service('https://exemple.test');
    const headers = { 'ET-Client-Name': 'essai' };
    fetchMock.mockResolvedValue(answer([]));
    await fetchLiveVehicles({ ...network, headers });
    await fetchLiveVehicles(network);
    expect(fetchMock.mock.calls[0][1]).toEqual(expect.objectContaining({ headers, credentials: 'omit' }));
    expect(fetchMock.mock.calls[1][1]).not.toHaveProperty('headers');
  });

  it('pose une seule question pour tout l’arrêt au planificateur, qui l’emporte sur un fichier de retards', async () => {
    const { fetchStopBoards } = service('https://exemple.test');
    const asked: LiveNetwork = { ...network, board: null, times: 'https://exemple.test/retards', delaysOnly: true, planner: 'https://exemple.test/departs', headers: { 'ET-Client-Name': 'essai' } };
    fetchMock.mockResolvedValueOnce(answer({ data: { quays: [] } })).mockResolvedValueOnce(answer({ errors: [] }));
    expect(await fetchStopBoards(asked, readPlanOf(), ['1', '9'])).toEqual([{ at: null, calls: [] }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]).toEqual([asked.planner, expect.objectContaining({ method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', 'ET-Client-Name': 'essai' } })]);
    expect(await fetchStopBoards(asked, readPlanOf(), ['1'])).toBeNull();
  });

  it('un fichier annoncé énorme n’est pas lu', async () => {
    const { loadLivePlan } = service('https://exemple.test');
    fetchMock.mockResolvedValueOnce(answer(PLAN, true, 50_000_000)).mockResolvedValueOnce(answer(PLAN, true, 50_000));
    expect(await loadLivePlan(network)).toBeNull();
    expect(await loadLivePlan(network)).not.toBeNull();
  });

  it('réseau muet : null, sans erreur', async () => {
    const { fetchLiveVehicles, fetchStopBoards } = service('https://exemple.test');
    fetchMock.mockRejectedValue(new Error('coupé'));
    expect(await fetchLiveVehicles(network)).toBeNull();
    expect(await fetchStopBoards(network, readPlanOf(), ['1', '2'])).toBeNull();
    expect(await fetchStopBoards(network, readPlanOf(), [])).toBeNull();
    expect(await fetchStopBoards({ ...network, board: null }, readPlanOf(), ['1'])).toBeNull();
  });

  it('ne montre pas un minibus qui ne roule que sur réservation', async () => {
    const { fetchLiveVehicles } = service('https://exemple.test');
    const routes = async (one: LiveNetwork) => (await fetchLiveVehicles(one))?.vehicles.map(({ routeId }) => routeId);
    fetchMock.mockImplementation(async () => answer(vehiclesOf('TAD_3', '7')));
    expect(await routes({ ...network, onDemand: /^TAD/ })).toEqual(['7']);
    expect(await routes(network)).toEqual(['TAD_3', '7']);
  });

  it('ne redemande pas trop tôt à un service qui limite les demandes, même en revenant sur l’écran', async () => {
    const { fetchLiveVehicles } = service('https://exemple.test');
    const slow = { ...network, everyMs: 30_000 };
    const clock = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    fetchMock.mockImplementation(async () => answer(vehiclesOf('A')));
    const left = new AbortController();
    const first = fetchLiveVehicles(slow, left.signal);
    left.abort();
    expect((await first)?.vehicles).toHaveLength(1);
    clock.mockReturnValue(1_020_000);
    await fetchLiveVehicles(slow);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    clock.mockReturnValue(1_030_000);
    await fetchLiveVehicles(slow);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    clock.mockRestore();
  });

  it('réunit deux fichiers de positions ; si l’un manque, ses véhicules restent un moment', async () => {
    const { fetchLiveVehicles } = service('https://exemple.test');
    const two = { ...network, moreVehicles: 'https://exemple.test/navettes', aside: / (Out|In)bound$/ };
    const clock = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const silent = new Set<string>();
    fetchMock.mockImplementation(async (url: string) => (silent.has(url) ? answer({}, false) : answer(url === two.moreVehicles ? vehiclesOf('T1 Outbound') : vehiclesOf('U1'))));
    const routes = async () => (await fetchLiveVehicles(two))?.vehicles.map(({ routeId }) => routeId) ?? null;
    expect(await routes()).toEqual(['U1', 'T1']);
    silent.add(two.moreVehicles);
    expect(await routes()).toEqual(['U1', 'T1']);
    clock.mockReturnValue(1_100_000);
    expect(await routes()).toEqual(['U1']);
    silent.add(two.vehicles);
    expect(await routes()).toBeNull();
    clock.mockRestore();
  });

  it('demande dix quais au plus et garde ceux qui répondent', async () => {
    const { fetchStopBoards } = service('https://exemple.test');
    const board = { Siri: { ServiceDelivery: { ResponseTimestamp: '2026-12-26T00:34:20Z', StopMonitoringDelivery: [{ MonitoredStopVisit: [] }] } } };
    fetchMock.mockResolvedValueOnce(answer({}, false)).mockResolvedValue(answer(board));
    const boards = await fetchStopBoards(network, readPlanOf(), Array.from({ length: 12 }, (_, i) => `q${i}`));
    expect(fetchMock).toHaveBeenCalledTimes(10);
    expect(boards).toHaveLength(9);
    expect(fetchMock.mock.calls[0][0]).toBe(network.board!('q0'));
  });
});

describe('un réseau dont tous les passages sont dans un seul fichier', () => {
  const heavy: LiveNetwork = { ...network, board: null, times: 'https://exemple.test/passages' };
  const running = (tripId: string) => ({ at: 1000, vehicles: [{ id: 'V', lat: 0, lon: 0, bearing: null, at: null, routeId: 'A', tripId, direction: null, stopId: null, status: 'moving' as const, label: null }] });
  // Le fichier date de 1000 s : on le lit moins d'une minute après.
  let clock: jest.SpyInstance;
  beforeEach(() => {
    clock = jest.spyOn(Date, 'now').mockReturnValue(1_050_000);
  });
  afterEach(() => clock.mockRestore());

  it('le même fichier sert à tous les arrêts et aux destinations : une seule demande', async () => {
    const { fetchStopBoards, fetchTripEnds, knownTripEnds } = service('https://exemple.test');
    fetchMock.mockResolvedValue(answer(TIMES));
    // `at: null` : l'âge du fichier ne doit pas passer pour une horloge déréglée.
    expect(await fetchStopBoards(heavy, readPlanOf(), ['1'])).toEqual([{ at: null, calls: [{ lineId: 'A', tripId: 't', destination: null, end: '9', quay: '1', direction: null, at: 2_000_000, live: false }] }]);
    // Un minibus à la demande : ses heures sont de façade.
    expect(await fetchStopBoards({ ...heavy, onDemand: /^A/ }, readPlanOf(), ['1'])).toEqual([{ at: null, calls: [] }]);
    // Au bout de la ligne, plus de départ.
    expect(await fetchStopBoards(heavy, readPlanOf(), ['9'])).toEqual([{ at: null, calls: [] }]);
    expect(knownTripEnds(heavy)).toBeUndefined();
    const ends = await fetchTripEnds(heavy, readPlanOf(), running('t'));
    expect([...ends!]).toEqual([['t', { stop: 1, at: 3000 }]]);
    expect(knownTripEnds(heavy)).toBe(ends);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('https://exemple.test/passages', expect.objectContaining({ credentials: 'omit', referrerPolicy: 'no-referrer' }));
  });

  it('un fichier qui ne dit que des retards n’annonce aucun départ, mais dit où vont les courses', async () => {
    const { fetchStopBoards, fetchTripEnds } = service('https://exemple.test');
    fetchMock.mockResolvedValue(answer(TIMES));
    const late: LiveNetwork = { ...heavy, delaysOnly: true };
    expect(await fetchStopBoards(late, readPlanOf(), ['1'])).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    expect((await fetchTripEnds(late, readPlanOf(), running('t')))?.get('t')?.stop).toBe(1);
  });

  it('un fichier figé depuis longtemps ne donne plus d’horaires', async () => {
    const { fetchStopBoards } = service('https://exemple.test');
    fetchMock.mockResolvedValue(answer(TIMES));
    clock.mockReturnValue(1_290_000);
    expect(await fetchStopBoards(heavy, readPlanOf(), ['1'])).toHaveLength(1);
    clock.mockReturnValue(1_310_000);
    expect(await fetchStopBoards(heavy, readPlanOf(), ['1'])).toBeNull();
  });

  it('ne relit pas les destinations connues, ni sans cesse une course que le fichier ne cite pas', async () => {
    const { fetchTripEnds } = service('https://exemple.test');
    fetchMock.mockResolvedValue(answer(TIMES));
    const plan = readPlanOf();
    expect(await fetchTripEnds(heavy, plan, running('t'))).not.toBeNull();
    expect(await fetchTripEnds(heavy, plan, running('t'))).toBeNull();
    expect(await fetchTripEnds(heavy, plan, running('inconnue'))).toBeNull();
    expect(await fetchTripEnds({ ...heavy, times: null }, plan, running('inconnue'))).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('fichier abîmé : rien, et on pourra réessayer', async () => {
    const { fetchStopBoards } = service('https://exemple.test');
    fetchMock.mockResolvedValueOnce(answer(TIMES.slice(0, 30))).mockResolvedValueOnce(answer(TIMES));
    expect(await fetchStopBoards(heavy, readPlanOf(), ['1'])).toBeNull();
    expect(await fetchStopBoards(heavy, readPlanOf(), ['1'])).toHaveLength(1);
  });
});
