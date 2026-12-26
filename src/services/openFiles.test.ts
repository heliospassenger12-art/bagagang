/** Lire un fichier ouvert : ce qui part, et ce que l'on refuse de lire. */
const fetchMock = jest.fn();

/** Relit le service à neuf, dans l'app ou sur le site. */
function service(os: 'ios' | 'web') {
  jest.resetModules();
  jest.doMock('react-native', () => ({ Platform: { OS: os } }));
  jest.doMock('./siteUrl', () => ({ siteUrl: (path: string) => path }));
  return jest.requireActual<typeof import('./openFiles')>('./openFiles');
}

const MB = 1_000_000;
/** Une réponse qui arrive par morceaux, comme dans un navigateur ; `read` compte ceux que l'on a pris. */
function stream(parts: readonly Uint8Array[], length?: number) {
  const left = [...parts];
  const read = jest.fn(async () => (left.length > 0 ? { done: false, value: left.shift() } : { done: true, value: undefined }));
  const whole = jest.fn(async () => 'lu en entier');
  return { ok: true, status: 200, headers: new Headers(length === undefined ? {} : { 'content-length': String(length) }), body: { getReader: () => ({ read }) }, json: whole, arrayBuffer: whole, read };
}
const text = (value: string) => new TextEncoder().encode(value);

const before = global.fetch;
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});
afterAll(() => {
  global.fetch = before;
  jest.dontMock('react-native');
  jest.dontMock('./siteUrl');
});

it('recolle les morceaux, même coupés au milieu d’une lettre', async () => {
  const { readOpen } = service('web');
  const bytes = text('{"ville":"Ajaccio → Évian"}');
  const parts = [bytes.slice(0, 18), bytes.slice(18, 22), bytes.slice(22)];
  fetchMock.mockImplementation(async () => stream(parts));
  expect(await readOpen('u', 1000, 'default', (answer) => answer.json())).toEqual({ ville: 'Ajaccio → Évian' });
  expect(await readOpen('u', 1000, 'default', async (answer) => new Uint8Array(await answer.arrayBuffer()))).toEqual(bytes);
  expect(fetchMock.mock.calls[0][1]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'default' });
});

it('trop gros : refusé sur l’annonce, sinon abandonné en route, et la connexion est coupée', async () => {
  const { readOpen } = service('web');
  const take = jest.fn();
  const announced = stream([text('{}')], 7 * MB);
  fetchMock.mockResolvedValueOnce(announced);
  expect(await readOpen('u', 1000, 'default', take)).toBeNull();
  expect(announced.read).not.toHaveBeenCalled();

  const endless = stream(Array.from({ length: 50 }, () => new Uint8Array(MB)), 12);
  fetchMock.mockResolvedValueOnce(endless);
  expect(await readOpen('u', 1000, 'default', take)).toBeNull();
  expect(endless.read).toHaveBeenCalledTimes(7);
  expect((fetchMock.mock.calls[1][1] as RequestInit).signal?.aborted).toBe(true);
  expect(take).not.toHaveBeenCalled();
});

it('dans l’app, la réponse se lit d’un coup', async () => {
  const { readOpen } = service('ios');
  const answer = stream([text('{}')]);
  fetchMock.mockResolvedValue(answer);
  expect(await readOpen('u', 1000, 'default', (response) => response.json())).toBe('lu en entier');
  expect(answer.read).not.toHaveBeenCalled();
});

it('un fichier absent n’est pas une panne', async () => {
  const { readOpen } = service('web');
  fetchMock.mockResolvedValue({ ok: false, status: 404, headers: new Headers() });
  expect(await readOpen<string>('u', 1000, 'default', async () => 'x', undefined, 'rien')).toBe('rien');
  expect(await readOpen('u', 1000, 'default', async () => 'x')).toBeNull();
});
