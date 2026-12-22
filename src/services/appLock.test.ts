/** Verrou de l'app : on ne l'active ni ne le coupe sans se reconnaître. */
import { session } from '@/data/session';

import { setAppLock } from './appLock';
import { deviceLockAvailable, unlockWithDevice } from './deviceLock';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('./deviceLock', () => ({ deviceLockAvailable: jest.fn(), unlockWithDevice: jest.fn() }));

const available = deviceLockAvailable as jest.Mock;
const unlock = unlockWithDevice as jest.Mock;

beforeEach(() => {
  session.reset();
  jest.clearAllMocks();
  available.mockResolvedValue(true);
  unlock.mockResolvedValue('ok');
});

describe('verrou de l’app', () => {
  it('s’active après s’être reconnu', async () => {
    expect(await setAppLock(true, 'Ouvrir', 'Annuler')).toBe('ok');
    expect(session.get().appLock).toBe(true);
  });

  it('ne s’active pas si la personne annule ou échoue', async () => {
    unlock.mockResolvedValue('cancelled');
    expect(await setAppLock(true, 'Ouvrir', 'Annuler')).toBe('refused');
    expect(session.get().appLock).toBe(false);
  });

  it('ne s’active pas sur un téléphone sans code', async () => {
    available.mockResolvedValue(false);
    expect(await setAppLock(true, 'Ouvrir', 'Annuler')).toBe('unavailable');
    expect(session.get().appLock).toBe(false);
    expect(unlock).not.toHaveBeenCalled();
  });

  it('ne se coupe pas sans se reconnaître', async () => {
    session.set({ appLock: true });
    unlock.mockResolvedValue('failed');
    expect(await setAppLock(false, 'Ouvrir', 'Annuler')).toBe('refused');
    expect(session.get().appLock).toBe(true);
    unlock.mockResolvedValue('ok');
    expect(await setAppLock(false, 'Ouvrir', 'Annuler')).toBe('ok');
    expect(session.get().appLock).toBe(false);
  });
});
