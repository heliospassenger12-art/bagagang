/**
 * « Mes papiers » chiffrés : le fichier rangé est illisible, l'original est effacé seulement après
 * vérification, et un échec ne fait jamais perdre un papier. Le téléphone est simulé (fichiers en
 * mémoire) ; le chiffrement est le vrai (AES-256-GCM).
 */
import { webcrypto } from 'node:crypto';

import { session } from '@/data/session';
import { utf8Encode } from '@/domain/bytes';

import { clearOpenedPapers, isExposedPaper, isSealedPaper, paperImageUri, previewPaper, sealPaperFile, sealStoredPapers } from './paperVault';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const mockDisk = new Map<string, Uint8Array>();
const mockState = { key: null as CryptoKey | null, vault: 'ok' as 'ok' | 'off', failWrite: false, previewed: [] as string[] };

jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/');
    }
    get exists() {
      return mockDisk.has(this.uri);
    }
    create() {
      mockDisk.set(this.uri, new Uint8Array());
    }
    delete() {
      mockDisk.delete(this.uri);
    }
    async bytes() {
      const found = mockDisk.get(this.uri);
      if (!found) throw new Error('absent');
      return found;
    }
    async write(content: Uint8Array) {
      if (mockState.failWrite) throw new Error('disque plein');
      mockDisk.set(this.uri, content);
    }
    async canPreview() {
      return true;
    }
    async preview() {
      mockState.previewed.push(this.uri);
    }
  }
  class Directory {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/');
    }
    get exists() {
      return Array.from(mockDisk.keys()).some((uri) => uri.startsWith(`${this.uri}/`));
    }
    create() {}
    delete() {
      for (const uri of Array.from(mockDisk.keys())) if (uri.startsWith(`${this.uri}/`)) mockDisk.delete(uri);
    }
  }
  return { File, Directory, Paths: { cache: 'cache', document: 'doc' } };
});

jest.mock('./files', () => ({
  extensionOf: (name: string, fallback: string) => name.split('.').pop() ?? fallback,
  uriFor: (path: string) => `file://doc/escale/${path}`,
  localFileAt: (path: string) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- le faux téléphone ci-dessus
    const { File } = require('expo-file-system');
    return new File('doc/escale', path);
  },
}));
jest.mock('./documents', () => ({ previewDocument: jest.fn(async () => true) }));
jest.mock('@/data/cipher', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- forme imposée par jest.mock
  const { cipherFromKey } = require('@/data/cipher.web');
  return {
    loadCipher: async (_name: string, create: boolean) => {
      if (mockState.vault === 'off') return { status: 'off' };
      if (!mockState.key) {
        if (!create) return { status: 'missing' };
        mockState.key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      }
      return { status: 'ready', cipher: cipherFromKey(mockState.key) };
    },
  };
});

const PASSPORT = utf8Encode('PASSEPORT — P<FRADUPONT<<CAMILLE — photo secrète');
const at = (path: string) => `doc/escale/${path}`;

beforeAll(() => {
  if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
});

beforeEach(() => {
  mockDisk.clear();
  Object.assign(mockState, { key: null, vault: 'ok', failWrite: false, previewed: [] });
  session.reset();
  mockDisk.set(at('papers/a.jpg'), PASSPORT);
});

describe('papiers chiffrés', () => {
  it('chiffre le fichier, efface l’original, et rien de lisible ne reste', async () => {
    const sealed = await sealPaperFile('papers/a.jpg');
    expect(sealed).toBe('papers/a.jpg.bgc');
    expect(isSealedPaper(sealed)).toBe(true);
    expect(isExposedPaper(sealed)).toBe(false);
    expect(mockDisk.has(at('papers/a.jpg'))).toBe(false);
    const stored = Buffer.from(mockDisk.get(at(sealed)) ?? []).toString('latin1');
    expect(stored).not.toContain('DUPONT');
    expect(stored.length).toBeGreaterThan(PASSPORT.length);
  });

  it('ne touche qu’au dossier des papiers, et ne chiffre pas deux fois', async () => {
    expect(await sealPaperFile('tickets/a.pdf')).toBe('tickets/a.pdf');
    expect(await sealPaperFile('papers/a.jpg.bgc')).toBe('papers/a.jpg.bgc');
  });

  it('téléphone qui ne sait pas chiffrer : le papier reste rangé comme avant', async () => {
    mockState.vault = 'off';
    expect(await sealPaperFile('papers/a.jpg')).toBe('papers/a.jpg');
    expect(mockDisk.get(at('papers/a.jpg'))).toBe(PASSPORT);
    // L'écran le dit : « Pas chiffré ».
    expect(isExposedPaper('papers/a.jpg')).toBe(true);
  });

  it('écriture ratée : l’original est gardé, aucune copie à moitié faite', async () => {
    mockState.failWrite = true;
    expect(await sealPaperFile('papers/a.jpg')).toBe('papers/a.jpg');
    expect(mockDisk.get(at('papers/a.jpg'))).toBe(PASSPORT);
    expect(mockDisk.has(at('papers/a.jpg.bgc'))).toBe(false);
  });

  it('montre l’image depuis la mémoire, sans fichier en clair', async () => {
    const sealed = await sealPaperFile('papers/a.jpg');
    const uri = await paperImageUri(sealed);
    expect(uri).toBe(`data:image/jpeg;base64,${Buffer.from(PASSPORT).toString('base64')}`);
    expect(Array.from(mockDisk.keys())).toEqual([at(sealed)]);
  });

  it('aperçu : une copie temporaire, effacée ensuite', async () => {
    const sealed = await sealPaperFile('papers/a.jpg');
    expect(await previewPaper(sealed, 'Passeport')).toBe(true);
    expect(mockState.previewed).toEqual(['cache/escale-papiers/a.jpg']);
    expect(mockDisk.get('cache/escale-papiers/a.jpg')).toEqual(PASSPORT);
    clearOpenedPapers();
    expect(Array.from(mockDisk.keys())).toEqual([at(sealed)]);
  });

  it('autre téléphone (clé absente) : illisible, sans planter', async () => {
    const sealed = await sealPaperFile('papers/a.jpg');
    mockState.key = null;
    expect(await paperImageUri(sealed)).toBeNull();
    expect(await previewPaper(sealed, 'Passeport')).toBe(false);
  });

  it('au démarrage : chiffre les papiers rangés en clair par une ancienne version', async () => {
    const paper = { id: 'p1', kind: 'passport' as const, name: null, file: 'papers/a.jpg', fileKind: 'image' as const, addedAt: 'x' };
    session.set({ papersByUser: { me: [paper] } });
    mockDisk.set('cache/escale-papiers/vieux.jpg', PASSPORT);
    expect(await sealStoredPapers()).toBe(1);
    expect(session.get().papersByUser.me[0].file).toBe('papers/a.jpg.bgc');
    expect(mockDisk.has('cache/escale-papiers/vieux.jpg')).toBe(false);
    expect(await sealStoredPapers()).toBe(0);
  });
});
