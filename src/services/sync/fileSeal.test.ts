/** Fichiers à envoyer : une clé oubliée arrête l'envoi, elle ne fait jamais partir un fichier lisible par le serveur. */
import { File } from 'expo-file-system';

import { outgoingCopyOf } from './fileSeal';

const mockDisk = new Map<string, Uint8Array>();

jest.mock('expo-file-system', () => {
  class Entry {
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
    async bytes() {
      return Uint8Array.from(mockDisk.get(this.uri)!);
    }
    async write(content: Uint8Array) {
      mockDisk.set(this.uri, content);
    }
  }
  return { File: Entry, Directory: Entry, Paths: { cache: 'cache' } };
});

jest.mock('expo-crypto', () => ({}));
jest.mock('@/data/ids', () => ({ newId: () => 'copie' }));

const CONTENT = Uint8Array.from([1, 2, 3, 4]);

beforeEach(() => {
  mockDisk.clear();
  mockDisk.set('photo.jpg', CONTENT);
});

it('clé oubliée : rien ne part, aucune copie en clair', async () => {
  await expect(outgoingCopyOf(new File('photo.jpg'), undefined)).rejects.toThrow('clé du fichier non précisée');
  expect([...mockDisk.keys()]).toEqual(['photo.jpg']);
});

it('voyage en clair, dit clairement (`null`) : la copie part comme avant', async () => {
  const copy = await outgoingCopyOf(new File('photo.jpg'), null);
  expect(await copy.bytes()).toEqual(CONTENT);
});
