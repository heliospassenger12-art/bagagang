import { downloadMissingTransitLines, downloadTransitLines, storedTransitLines, useTransitLines } from './transitLines';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);


const paris = { latitude: 48.8566, longitude: 2.3522 };
const answer = (body: unknown, ok = true, status = 200) => async () => ({ ok, status, json: async () => body });

describe('lignes de métro gardées sur le téléphone', () => {
  beforeEach(() => useTransitLines.setState({ entries: {} }));

  it('garde les lignes téléchargées pour la ville', async () => {
    const fetcher = jest.fn(answer({ elements: [{ tags: { route: 'subway', ref: '1', from: 'La Défense', to: 'Château de Vincennes' } }] }));
    expect(await downloadTransitLines(paris, fetcher as never, () => new Date('2027-01-02T10:00:00Z'))).toBe('ok');
    const entry = storedTransitLines(useTransitLines.getState(), paris);
    expect(entry?.lines).toHaveLength(1);
    expect(entry?.fetchedAt).toBe('2027-01-02T10:00:00.000Z');
    const body = decodeURIComponent(String((fetcher.mock.calls[0] as unknown as [string, { body: string }])[1].body));
    expect(body).toContain('48.857,2.352');
  });

  it('une ville sans métro est gardée vide (pas redemandée en boucle)', async () => {
    expect(await downloadTransitLines(paris, answer({ elements: [] }) as never)).toBe('ok');
    expect(storedTransitLines(useTransitLines.getState(), paris)?.lines).toEqual([]);
  });

  it('un échec ne remplace pas ce qui est gardé', async () => {
    await downloadTransitLines(paris, answer({ elements: [{ tags: { route: 'tram', ref: 'T1' } }] }) as never);
    expect(await downloadTransitLines(paris, answer({}, false, 429) as never)).toBe('error');
    expect(await downloadTransitLines(paris, (async () => { throw new Error('réseau'); }) as never)).toBe('offline');
    expect(await downloadTransitLines(paris, answer({ remark: 'runtime error: timed out' }) as never)).toBe('error');
    expect(storedTransitLines(useTransitLines.getState(), paris)?.lines).toHaveLength(1);
  });
});

describe('plans des réseaux : bus à part et téléchargement avec le catalogue', () => {
  const answer = (elements: unknown[]) => ({ ok: true, status: 200, json: async () => ({ elements }) });
  const rail = [{ type: 'relation', id: 1, tags: { type: 'route', route: 'tram', ref: 'T1' } }];
  const bus = [{ type: 'relation', id: 2, tags: { type: 'route', route: 'bus', ref: '7' } }];
  const CITY = { latitude: 10.11, longitude: 20.22 };

  beforeEach(() => useTransitLines.setState({ entries: {} }));

  it('garde le reste quand les bus échouent, et le dit', async () => {
    const fetcher = jest.fn(async (_url: string, init: { body: string }) => (decodeURIComponent(init.body).includes('trolleybus') ? { ok: false, status: 504, json: async () => ({}) } : answer(rail)));
    expect(await downloadTransitLines(CITY, fetcher as never)).toBe('ok');
    const entry = storedTransitLines(useTransitLines.getState(), CITY);
    expect(entry?.lines.map((line) => line.ref)).toEqual(['T1']);
    expect(entry?.busMissing).toBe(true);
  });

  it('avec le catalogue : ne télécharge que les villes sans plan, et n’insiste pas', async () => {
    const fetcher = jest.fn(async (_url: string, init: { body: string }) => answer(decodeURIComponent(init.body).includes('trolleybus') ? bus : rail));
    await downloadMissingTransitLines([CITY], fetcher as never, 1_000_000);
    expect(storedTransitLines(useTransitLines.getState(), CITY)?.lines.map((line) => line.ref)).toEqual(['T1', '7']);
    expect(fetcher).toHaveBeenCalledTimes(2);
    await downloadMissingTransitLines([CITY], fetcher as never, 2_000_000);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
