/** Code d'ouverture du site : empreinte seulement, essais limités, jamais enlevé sans le connaître. */
import { webcrypto } from 'node:crypto';

import { session } from '@/data/session';

import { checkWebCode, removeWebCode, setWebCode } from './webLock';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const START = Date.parse('2030-01-01T10:00:00Z');
let now = START;

beforeAll(() => {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
});

beforeEach(() => {
  session.reset();
  now = START;
  jest.spyOn(Date, 'now').mockImplementation(() => now);
});

afterEach(() => jest.restoreAllMocks());

describe('code d’ouverture du site', () => {
  it('ne garde jamais le code lui-même', async () => {
    expect(await setWebCode('482915')).toBe(true);
    expect(JSON.stringify(session.get().webLock)).not.toContain('482915');
    expect(await checkWebCode('482915')).toEqual({ status: 'ok' });
  });

  it('refuse un code trop court, ou d’en remplacer un sans le connaître', async () => {
    expect(await setWebCode('1234')).toBe(false);
    await setWebCode('482915');
    expect(await setWebCode('111111')).toBe(false);
    expect(await checkWebCode('111111')).toEqual({ status: 'wrong' });
  });

  it('fait attendre après 5 erreurs, même avec le bon code, puis de plus en plus longtemps', async () => {
    await setWebCode('482915');
    for (let i = 0; i < 4; i++) expect((await checkWebCode('000000')).status).toBe('wrong');
    expect(await checkWebCode('000000')).toEqual({ status: 'wait', until: START + 30_000 });
    expect(await checkWebCode('482915')).toEqual({ status: 'wait', until: START + 30_000 });
    now += 30_000;
    expect(await checkWebCode('000000')).toEqual({ status: 'wait', until: now + 60_000 });
    now += 60_000;
    expect(await checkWebCode('482915')).toEqual({ status: 'ok' });
    expect(session.get().webLock).toMatchObject({ fails: 0, until: 0 });
  });

  it('des essais lancés tous ensemble sont comptés un par un', async () => {
    await setWebCode('482915');
    const results = await Promise.all(['1', '2', '3', '4', '5', '6', '7'].map((digit) => checkWebCode(digit.repeat(6))));
    expect(results.filter((result) => result.status === 'wait')).toHaveLength(3);
    expect(session.get().webLock?.fails).toBe(5);
  });

  it('ne s’enlève pas sans le bon code', async () => {
    await setWebCode('482915');
    expect((await removeWebCode('000000')).status).toBe('wrong');
    expect(session.get().webLock).not.toBeNull();
    expect((await removeWebCode('482915')).status).toBe('ok');
    expect(session.get().webLock).toBeNull();
  });
});
