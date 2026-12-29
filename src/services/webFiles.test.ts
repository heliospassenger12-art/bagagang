import type { Cipher } from '@/data/cipherTypes';

import { createWebFiles, MAX_KEPT_BYTES, type FileBox, type KeptFile } from './webFiles';

const flip = (bytes: Uint8Array) => bytes.map((byte) => byte ^ 0xff);
const cipher = { sealBytes: async (bytes: Uint8Array) => flip(bytes), openBytes: async (bytes: Uint8Array) => flip(bytes) } as unknown as Cipher;

function setup(key: Cipher | null = cipher) {
  const kept = new Map<string, KeptFile>();
  const box: FileBox = {
    get: jest.fn(async (path: string) => kept.get(path)),
    put: async (path, file) => void kept.set(path, file),
    remove: async (path) => void kept.delete(path),
    clear: async () => kept.clear(),
  };
  const onReady = jest.fn();
  const dropUrl = jest.fn();
  const open = () => createWebFiles({ box, cipher: async () => key, toUrl: (bytes, type) => `blob:${type}:${[...bytes].join()}`, dropUrl, onReady });
  return { kept, box, onReady, dropUrl, open };
}

const PHOTO = new Uint8Array([1, 2, 3]);

describe('fichiers gardés par le navigateur', () => {
  it('retrouve une photo après la fermeture de la page, et ne la range que chiffrée', async () => {
    const { kept, open, onReady } = setup();
    expect(await open().keep('media/a.jpg', PHOTO, 'image/jpeg')).toBe(true);
    expect([...kept.get('media/a.jpg')!.sealed]).toEqual([254, 253, 252]);

    const later = open();
    expect(later.peek('media/a.jpg')).toBeNull();
    expect(await later.load('media/a.jpg')).toBe('blob:image/jpeg:1,2,3');
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(later.peek('media/a.jpg')).toBe('blob:image/jpeg:1,2,3');
  });

  it('ne garde rien en clair, ni ce qui est trop lourd', async () => {
    const locked = setup(null);
    expect(await locked.open().keep('media/a.jpg', PHOTO, 'image/jpeg')).toBe(false);
    expect(locked.kept.size).toBe(0);
    const { open, kept } = setup();
    expect(await open().keep('media/a.mp4', { length: MAX_KEPT_BYTES + 1 } as Uint8Array, 'video/mp4')).toBe(false);
    expect(kept.size).toBe(0);
  });

  it('ne cherche qu’une fois le fichier d’un autre participant', async () => {
    const { box, open } = setup();
    const files = open();
    expect(await files.load('media/b.jpg')).toBeNull();
    files.peek('media/b.jpg');
    expect(box.get).toHaveBeenCalledTimes(1);
  });

  it('efface vraiment, même une lecture en cours', async () => {
    const { kept, open, dropUrl } = setup();
    const files = open();
    await files.keep('media/a.jpg', PHOTO, 'image/jpeg');
    await files.remove('media/a.jpg');
    expect(dropUrl).toHaveBeenCalledTimes(1);
    expect(kept.size).toBe(0);
    expect(files.peek('media/a.jpg')).toBeNull();

    await files.keep('media/c.jpg', PHOTO, 'image/jpeg');
    const later = open();
    const reading = later.load('media/c.jpg');
    await later.clear();
    expect(await reading).toBeNull();
    expect(kept.size).toBe(0);
  });
});
