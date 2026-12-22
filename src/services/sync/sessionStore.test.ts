import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { sealedBrowserStorage, splitForVault, vaultStorage } from './sessionStore';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockVault = new Map<string, string>();
const mockState = { broken: false };

jest.mock('expo-secure-store', () => ({
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'this-device-only',
  getItemAsync: jest.fn(async (key: string) => {
    if (mockState.broken) throw new Error('coffre fermé');
    return mockVault.get(key) ?? null;
  }),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    if (mockState.broken) throw new Error('coffre fermé');
    if (!/^[A-Za-z0-9._-]+$/.test(key)) throw new Error('nom refusé');
    mockVault.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    if (mockState.broken) throw new Error('coffre fermé');
    mockVault.delete(key);
  }),
}));

const KEY = 'sb-projet-auth-token';

beforeEach(async () => {
  mockVault.clear();
  mockState.broken = false;
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('session rangée dans le coffre du téléphone', () => {
  it('découpe une longue session et la relit entière', async () => {
    const session = JSON.stringify({ access_token: 'a'.repeat(1500), refresh_token: 'r'.repeat(40), nom: 'Zoé 🎒' });
    await vaultStorage.setItem(KEY, session);
    expect(Number(mockVault.get(`${KEY}.n`))).toBeGreaterThan(1);
    expect(await vaultStorage.getItem(KEY)).toBe(session);
    // Rien ne reste dans le stockage ordinaire, et le coffre est réglé « cet appareil seulement ».
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
    expect((SecureStore.setItemAsync as jest.Mock).mock.calls[0][2]).toEqual({ keychainAccessible: 'this-device-only' });
  });

  it('ne coupe jamais un émoji en deux', () => {
    const parts = splitForVault('ab🎒cd', 3);
    expect(parts.join('')).toBe('ab🎒cd');
    expect(parts).toEqual(['ab', '🎒c', 'd']);
  });

  it('retire les morceaux en trop quand la session raccourcit, et tout à la déconnexion', async () => {
    await vaultStorage.setItem(KEY, 'x'.repeat(2000));
    await vaultStorage.setItem(KEY, 'court');
    expect([...mockVault.keys()].sort()).toEqual([`${KEY}.0`, `${KEY}.n`]);
    expect(await vaultStorage.getItem(KEY)).toBe('court');
    await vaultStorage.removeItem(KEY);
    expect(mockVault.size).toBe(0);
    expect(await vaultStorage.getItem(KEY)).toBeNull();
  });

  it('déplace dans le coffre une session rangée par une ancienne version', async () => {
    await AsyncStorage.setItem(KEY, 'ancienne-session');
    expect(await vaultStorage.getItem(KEY)).toBe('ancienne-session');
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
    expect(mockVault.get(`${KEY}.0`)).toBe('ancienne-session');
  });

  it('ignore une valeur dont un morceau manque', async () => {
    await vaultStorage.setItem(KEY, 'y'.repeat(1500));
    mockVault.delete(`${KEY}.1`);
    expect(await vaultStorage.getItem(KEY)).toBeNull();
  });

  it('garde la connexion si le coffre est indisponible', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockState.broken = true;
    await vaultStorage.setItem(KEY, 'secours');
    expect(await vaultStorage.getItem(KEY)).toBe('secours');
    await vaultStorage.removeItem(KEY);
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('session dans le navigateur', () => {
  it('range comme avant si le navigateur ne sait pas chiffrer, et relit une ancienne session en clair', async () => {
    // Ici, pas de chiffrement disponible (environnement de test) : le rangement doit rester utilisable.
    await sealedBrowserStorage.setItem(KEY, '{"jeton":"abc"}');
    expect(await sealedBrowserStorage.getItem(KEY)).toBe('{"jeton":"abc"}');
    await sealedBrowserStorage.removeItem(KEY);
    expect(await sealedBrowserStorage.getItem(KEY)).toBeNull();
  });

  it('ne rend rien d’une session chiffrée dont la clé a disparu (il faut se reconnecter)', async () => {
    await AsyncStorage.setItem(KEY, 'bg1:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA');
    expect(await sealedBrowserStorage.getItem(KEY)).toBeNull();
  });
});
