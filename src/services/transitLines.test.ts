import { downloadTransitLines, storedTransitLines, useTransitLines } from './transitLines';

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
