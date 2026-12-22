import type AsyncStorageType from '@react-native-async-storage/async-storage';
import { webcrypto } from 'node:crypto';

import type { CipherLookup } from './cipherTypes';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Le vrai chiffreur du navigateur (AES-256-GCM de Node), avec un « coffre » que le test commande.
let mockVault: { key: CryptoKey | null; answer: 'ok' | 'unavailable' | 'off' };
jest.mock('./cipher', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  const { cipherFromKey } = require('./cipher.web');
  return {
    forgetCiphers: async () => {
      mockVault.key = null;
    },
    loadCipher: async (_name: string, create: boolean): Promise<CipherLookup> => {
      if (mockVault.answer !== 'ok') return { status: mockVault.answer };
      if (!mockVault.key) {
        if (!create) return { status: 'missing' };
        mockVault.key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      }
      return { status: 'ready', cipher: cipherFromKey(mockVault.key) };
    },
  };
});

type Storage = typeof import('./storage');
let storage: Storage;
let AsyncStorage: typeof AsyncStorageType;
const DB = 'escale.db.v1';
const TEXT = '{"state":{"note":"Dîner à Zermatt 🧀, 42,50 €"},"version":1}';

beforeAll(() => {
  if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
});

beforeEach(async () => {
  jest.resetModules();
  mockVault = { key: null, answer: 'ok' };
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- même exemplaire que celui du module testé
  const loaded = require('@react-native-async-storage/async-storage');
  AsyncStorage = loaded.default ?? loaded;
  await AsyncStorage.clear();
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- module rechargé à neuf pour chaque test
  storage = require('./storage');
});

async function write(key: string, value: string) {
  storage.debouncedStorage.setItem(key, value);
  await storage.flushStorage();
}

describe('enregistrement chiffré', () => {
  it('écrit les données personnelles illisibles, et les relit', async () => {
    await write(DB, TEXT);
    const raw = (await AsyncStorage.getItem(DB)) ?? '';
    expect(raw.startsWith('bg1:')).toBe(true);
    expect(raw).not.toContain('Zermatt');
    expect(raw).not.toContain('42,50');
    expect(await storage.debouncedStorage.getItem(DB)).toBe(TEXT);
  });

  it('ne donne jamais deux fois le même texte chiffré', async () => {
    await write(DB, TEXT);
    const first = await AsyncStorage.getItem(DB);
    await write(DB, TEXT);
    expect(await AsyncStorage.getItem(DB)).not.toBe(first);
  });

  it('laisse en clair les mémoires de recherches publiques', async () => {
    await write('escale.osm-cache.v1', '{"lieux":1}');
    expect(await AsyncStorage.getItem('escale.osm-cache.v1')).toBe('{"lieux":1}');
  });

  it('lit une ancienne valeur en clair puis la réécrit chiffrée', async () => {
    await AsyncStorage.setItem(DB, TEXT);
    expect(await storage.debouncedStorage.getItem(DB)).toBe(TEXT);
    await storage.flushStorage();
    expect((await AsyncStorage.getItem(DB))?.startsWith('bg1:')).toBe(true);
    expect(await storage.debouncedStorage.getItem(DB)).toBe(TEXT);
  });

  it('refuse un contenu modifié et le met de côté', async () => {
    await write(DB, TEXT);
    const raw = (await AsyncStorage.getItem(DB)) ?? '';
    const tampered = raw.slice(0, -6) + (raw.endsWith('AAAAAA') ? 'BBBBBB' : 'AAAAAA');
    await AsyncStorage.setItem(DB, tampered);
    expect(await storage.debouncedStorage.getItem(DB)).toBeNull();
    expect(await AsyncStorage.getItem(`${DB}.illisible`)).toBe(tampered);
  });

  it('clé disparue (autre appareil) : repart de zéro, garde une copie, sans verrou', async () => {
    await write(DB, TEXT);
    const raw = await AsyncStorage.getItem(DB);
    mockVault.key = null;
    expect(await storage.debouncedStorage.getItem(DB)).toBeNull();
    expect(await AsyncStorage.getItem(`${DB}.illisible`)).toBe(raw);
    expect(storage.lockedStorageKeys()).toEqual([]);
  });

  it('coffre qui ne répond pas : verrouille, n’écrase rien, puis relit quand il répond', async () => {
    await write(DB, TEXT);
    const raw = await AsyncStorage.getItem(DB);
    const seen: number[] = [];
    storage.subscribeStorageLock(() => seen.push(storage.lockedStorageKeys().length));
    mockVault.answer = 'unavailable';
    // Le module a déjà la clé en main dans la vraie vie ; ici le faux coffre est interrogé à chaque fois.
    await expect(storage.debouncedStorage.getItem(DB)).rejects.toThrow(storage.StorageLockedError);
    expect(storage.lockedStorageKeys()).toEqual([DB]);
    await write(DB, '{"state":{},"version":1}');
    expect(await AsyncStorage.getItem(DB)).toBe(raw);
    mockVault.answer = 'ok';
    expect(await storage.debouncedStorage.getItem(DB)).toBe(TEXT);
    expect(storage.lockedStorageKeys()).toEqual([]);
    expect(seen).toEqual([1, 0]);
  });

  it('appareil qui ne sait pas chiffrer : enregistre comme avant', async () => {
    mockVault.answer = 'off';
    await write(DB, TEXT);
    expect(await AsyncStorage.getItem(DB)).toBe(TEXT);
    expect(await storage.debouncedStorage.getItem(DB)).toBe(TEXT);
  });

  it('« repartir de zéro » abandonne ce qui est verrouillé', async () => {
    await write(DB, TEXT);
    mockVault.answer = 'unavailable';
    await expect(storage.debouncedStorage.getItem(DB)).rejects.toThrow();
    await storage.discardLockedStorage();
    expect(await AsyncStorage.getItem(DB)).toBeNull();
    expect(storage.lockedStorageKeys()).toEqual([]);
  });

  it('réinitialisation : nouvelle clé, l’ancien contenu devient illisible', async () => {
    await write(DB, TEXT);
    const old = (await AsyncStorage.getItem(DB)) ?? '';
    const oldKey = mockVault.key;
    await storage.renewStorageKeys();
    await write(DB, '{"state":{},"version":1}');
    expect(mockVault.key).not.toBe(oldKey);
    await AsyncStorage.setItem(DB, old);
    expect(await storage.debouncedStorage.getItem(DB)).toBeNull();
  });

  it('écritures rapprochées : la dernière gagne', async () => {
    storage.debouncedStorage.setItem(DB, '{"n":1}');
    const first = storage.flushStorage();
    storage.debouncedStorage.setItem(DB, '{"n":2}');
    expect(await storage.debouncedStorage.getItem(DB)).toBe('{"n":2}');
    await Promise.all([first, storage.flushStorage()]);
    expect(await storage.debouncedStorage.getItem(DB)).toBe('{"n":2}');
  });
});
