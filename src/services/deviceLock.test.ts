import * as LocalAuthentication from 'expo-local-authentication';

import { deviceLockAvailable, unlockWithDevice } from './deviceLock';

jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  getEnrolledLevelAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));

const level = LocalAuthentication.getEnrolledLevelAsync as jest.Mock;
const auth = LocalAuthentication.authenticateAsync as jest.Mock;

describe('verrou du téléphone (Mes papiers)', () => {
  beforeEach(() => {
    level.mockReset();
    auth.mockReset();
  });

  it('sans code ni Face ID réglés : rien à demander', async () => {
    level.mockResolvedValue(0);
    expect(await deviceLockAvailable()).toBe(false);
    expect(await unlockWithDevice('Ouvrir', 'Annuler')).toBe('ok');
    expect(auth).not.toHaveBeenCalled();
  });

  it('Face ID réussi : ouvert', async () => {
    level.mockResolvedValue(3);
    auth.mockResolvedValue({ success: true });
    expect(await unlockWithDevice('Ouvrir', 'Annuler')).toBe('ok');
    expect(auth).toHaveBeenCalledWith(expect.objectContaining({ promptMessage: 'Ouvrir', disableDeviceFallback: false }));
  });

  it('annulé ou raté : fermé', async () => {
    level.mockResolvedValue(1);
    auth.mockResolvedValueOnce({ success: false, error: 'user_cancel' });
    expect(await unlockWithDevice('Ouvrir', 'Annuler')).toBe('cancelled');
    auth.mockResolvedValueOnce({ success: false, error: 'lockout' });
    expect(await unlockWithDevice('Ouvrir', 'Annuler')).toBe('failed');
  });

  it('erreur du système : fermé, sans planter', async () => {
    level.mockResolvedValue(3);
    auth.mockRejectedValue(new Error('boom'));
    expect(await unlockWithDevice('Ouvrir', 'Annuler')).toBe('failed');
  });

  it('erreur en lisant le réglage : fermé, il faut quand même se reconnaître', async () => {
    level.mockRejectedValue(new Error('boom'));
    expect(await deviceLockAvailable()).toBe(true);
    auth.mockResolvedValueOnce({ success: false, error: 'unknown' });
    expect(await unlockWithDevice('Ouvrir', 'Annuler')).toBe('failed');
    auth.mockResolvedValueOnce({ success: true });
    expect(await unlockWithDevice('Ouvrir', 'Annuler')).toBe('ok');
  });
});
