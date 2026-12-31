import type { Cipher } from '@/data/cipherTypes';

import { createWebFiles, MAX_KEPT_BYTES, type FileBox, type KeptFile } from './webFiles';

const flip = (bytes: Uint8Array) => bytes.map((byte) => byte ^ 0xff);
const cipher = { sealBytes: async (bytes: Uint8Array) => flip(bytes), openBytes: async (bytes: Uint8Array) => flip(bytes) } as unknown as Cipher;

function setup(key: Cipher | null = cipher) {
  const kept = new Map<string, KeptFile>();
  const box: FileBox = {
    keys: async () => [...kept.keys()],
    get: jest.fn(async (path: string) => kept.get(path)),
    put: async (path, file) => void kept.set(path, file),
    remove: async (path) => void kept.delete(path),
    clear: async () => kept.clear(),
  };
  const onReady = jest.fn();
  const onAsked = jest.fn();
  const dropUrl = jest.fn();
  const open = () => createWebFiles({ box, cipher: async () => key, toUrl: (bytes, type) => `blob:${type}:${[...bytes].join()}`, dropUrl, onReady, onAsked });
  return { kept, box, onReady, onAsked, dropUrl, open };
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

  it('ne cherche qu’une fois le fichier d’un autre participant, et dit qu’un écran le demande', async () => {
    const { box, open, onAsked } = setup();
    const files = open();
    expect(await files.load('media/b.jpg')).toBeNull();
    files.peek('media/b.jpg');
    expect(box.get).toHaveBeenCalledTimes(1);
    expect(onAsked).toHaveBeenCalledTimes(1);
    expect([...files.asked()]).toEqual(['media/b.jpg']);
  });

  it('range chiffré ce qui arrive du groupe, et prévient l’écran', async () => {
    const { kept, open, onReady } = setup();
    const files = open();
    await files.load('media/b.jpg');
    await files.receive('media/b.jpg', PHOTO, 'image/jpeg');
    expect(files.peek('media/b.jpg')).toBe('blob:image/jpeg:1,2,3');
    expect([...kept.get('media/b.jpg')!.sealed]).toEqual([254, 253, 252]);
    expect(files.asked().size).toBe(0);
    expect(onReady).toHaveBeenCalled();
    expect(await open().read('media/b.jpg')).toEqual({ bytes: PHOTO, type: 'image/jpeg' });
  });

  it('montre quand même ce qui arrive si le navigateur refuse de le garder, le temps de la page', async () => {
    const { kept, open } = setup(null);
    const files = open();
    await files.receive('media/b.jpg', PHOTO, 'image/jpeg');
    expect(files.peek('media/b.jpg')).toBe('blob:image/jpeg:1,2,3');
    expect(kept.size).toBe(0);
    // Ici jusqu'à la fermeture de la page : il n'est pas redemandé en boucle.
    expect((await files.present()).has('media/b.jpg')).toBe(true);
    expect((await open().present()).size).toBe(0);
  });

  it('un fichier gardé mais illisible est redemandé, sans être effacé', async () => {
    const { kept, open, onAsked } = setup({ ...cipher, openBytes: () => Promise.reject(new Error('abîmé')) });
    kept.set('media/a.jpg', { sealed: PHOTO, type: 'image/jpeg' });
    const files = open();
    expect(await files.load('media/a.jpg')).toBeNull();
    expect(onAsked).toHaveBeenCalledTimes(1);
    expect((await files.present()).has('media/a.jpg')).toBe(false);
    expect(kept.has('media/a.jpg')).toBe(true);
  });

  it('un fichier que le serveur n’a pas est dit manquant, jusqu’à son arrivée', async () => {
    const { open } = setup();
    const files = open();
    await files.load('media/b.jpg');
    files.lack('media/b.jpg');
    expect(files.isLacking('media/b.jpg')).toBe(true);
    await files.receive('media/b.jpg', PHOTO, 'image/jpeg');
    expect(files.isLacking('media/b.jpg')).toBe(false);
  });

  it('sait ce qui est gardé ici', async () => {
    const { open } = setup();
    await open().keep('media/a.jpg', PHOTO, 'image/jpeg');
    const files = open();
    expect([...(await files.present())]).toEqual(['media/a.jpg']);
    await files.keep('media/c.jpg', PHOTO, 'image/jpeg');
    await files.remove('media/a.jpg');
    expect(files.holds('media/c.jpg')).toBe(true);
    expect(files.holds('media/a.jpg')).toBe(false);
  });

  it('un fichier retiré puis partagé de nouveau se redemande', async () => {
    const { open, onAsked } = setup();
    const files = open();
    await files.keep('media/a.jpg', PHOTO, 'image/jpeg');
    await files.remove('media/a.jpg');
    expect(files.peek('media/a.jpg')).toBeNull();
    expect(onAsked).toHaveBeenCalledTimes(1);
  });

  it('un fichier reçu pendant que tout s’efface ne réapparaît pas', async () => {
    const { kept, open } = setup();
    const files = open();
    const receiving = files.receive('media/b.jpg', PHOTO, 'image/jpeg');
    await files.clear();
    await receiving;
    expect(kept.size).toBe(0);
    expect(files.peek('media/b.jpg')).toBeNull();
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
