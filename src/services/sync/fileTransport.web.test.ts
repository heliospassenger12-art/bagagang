/**
 * Le site envoie et reçoit des fichiers comme l'iPhone : chiffrés sur l'appareil, au même format. Le chiffrement est vérifié
 * ici avec celui de Node (comme le ferait un iPhone), le stockage en ligne est une simple table.
 */
import { createCipheriv, createDecipheriv, webcrypto } from 'node:crypto';

import type { FileBucket } from './fileTransport';
import { receiveFile, sendFile } from './fileTransport.web';

const KEY = Uint8Array.from({ length: 32 }, (_, index) => index + 1);
const OTHER_KEY = new Uint8Array(32).fill(9);
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const STORED = 'voyage/media/a.jpg';

const mockShelf = new Map<string, { bytes: Uint8Array; type: string }>();
const mockShrink = jest.fn();

jest.mock('@/services/webFiles', () => ({
  webFiles: {
    read: async (path: string) => mockShelf.get(path) ?? null,
    present: async () => new Set(mockShelf.keys()),
    receive: async (path: string, bytes: Uint8Array, type: string) => void mockShelf.set(path, { bytes, type }),
  },
}));
jest.mock('@/services/photoShrink', () => ({ shrinkPhoto: (...args: unknown[]) => mockShrink(...args) }));

/** Ce que le stockage en ligne a reçu : chemin → octets et en-têtes. */
const online = new Map<string, { bytes: Uint8Array; headers: Record<string, string> }>();
const requests: RequestInit[] = [];
const realFetch = globalThis.fetch;
const realUrls = { createObjectURL: URL.createObjectURL, revokeObjectURL: URL.revokeObjectURL };
/** Adresses `blob:` du navigateur, simulées. */
const blobs = new Map<string, Uint8Array>();
let cut = false;

const bucket = {
  createSignedUploadUrl: jest.fn(async (path: string) => ({ data: { signedUrl: `https://stockage/${path}`, path, token: 't' }, error: null })),
  createSignedUrl: jest.fn(async (path: string) =>
    online.has(path)
      ? { data: { signedUrl: `https://stockage/${path}` }, error: null }
      : { data: null, error: Object.assign(new Error('Object not found'), { statusCode: '404' }) },
  ),
} as unknown as FileBucket;

/** Ouvre un fichier comme le fait l'iPhone : 12 octets tirés au sort, contenu chiffré, 16 octets de contrôle. */
function openLikePhone(sealed: Uint8Array, key: Uint8Array): Uint8Array {
  const decipher = createDecipheriv('aes-256-gcm', key, sealed.subarray(0, 12));
  decipher.setAuthTag(sealed.subarray(sealed.length - 16));
  return new Uint8Array(Buffer.concat([decipher.update(sealed.subarray(12, sealed.length - 16)), decipher.final()]));
}

function sealLikePhone(bytes: Uint8Array, key: Uint8Array): Uint8Array {
  const iv = new Uint8Array(12).fill(7);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  return new Uint8Array(Buffer.concat([iv, cipher.update(bytes), cipher.final(), cipher.getAuthTag()]));
}

beforeAll(() => {
  if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
  URL.createObjectURL = () => {
    blobs.set(`blob:${blobs.size}`, JPEG);
    return `blob:${blobs.size - 1}`;
  };
  URL.revokeObjectURL = (url) => void blobs.delete(url);
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    if (blobs.has(url)) return { arrayBuffer: async () => Uint8Array.from(blobs.get(url)!).buffer };
    requests.push(init);
    if (cut) throw new TypeError('Failed to fetch');
    const path = url.replace('https://stockage/', '');
    if (init.method === 'PUT') online.set(path, { bytes: init.body as Uint8Array, headers: init.headers as Record<string, string> });
    const bytes = online.get(path)!.bytes;
    return { ok: true, status: 200, arrayBuffer: async () => Uint8Array.from(bytes).buffer };
  }) as unknown as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = realFetch;
  Object.assign(URL, realUrls);
});

beforeEach(() => {
  mockShelf.clear();
  online.clear();
  blobs.clear();
  requests.length = 0;
  cut = false;
  mockShrink.mockReset().mockResolvedValue(null);
  mockShelf.set('media/a.jpg', { bytes: JPEG, type: 'image/jpeg' });
});

describe('envoi depuis le site', () => {
  it('la photo part chiffrée, et l’iPhone l’ouvre avec la clé du fichier', async () => {
    expect(await sendFile(bucket, STORED, 'media/a.jpg', 'image/jpeg', KEY)).toBe(true);
    const { bytes, headers } = online.get(STORED)!;
    expect(Buffer.from(bytes).includes(Buffer.from(JPEG))).toBe(false);
    expect(openLikePhone(bytes, KEY)).toEqual(JPEG);
    expect(headers).toEqual({ 'content-type': 'image/jpeg', 'x-upsert': 'true' });
    // Ni cookie, ni adresse de la page.
    expect(requests[0]).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
  });

  it('jamais en clair : clé oubliée = erreur, voyage en clair = rien ne part', async () => {
    await expect(sendFile(bucket, STORED, 'media/a.jpg', 'image/jpeg', undefined)).rejects.toThrow('clé du fichier non précisée');
    expect(await sendFile(bucket, STORED, 'media/a.jpg', 'image/jpeg', null)).toBe(false);
    expect(online.size).toBe(0);
    expect(requests).toHaveLength(0);
  });

  it('une vidéo ne part pas, un fichier absent d’ici non plus', async () => {
    mockShelf.set('media/film.mp4', { bytes: JPEG, type: 'video/mp4' });
    expect(await sendFile(bucket, 'voyage/media/film.mp4', 'media/film.mp4', 'video/mp4', KEY)).toBe(false);
    expect(await sendFile(bucket, 'voyage/media/b.jpg', 'media/b.jpg', 'image/jpeg', KEY)).toBe(false);
    expect(online.size).toBe(0);
  });

  it('une grande photo est redessinée plus petite avant d’être chiffrée', async () => {
    const big = new Uint8Array(900_000).fill(5);
    big.set(JPEG);
    mockShelf.set('media/a.jpg', { bytes: big, type: 'image/jpeg' });
    const small = Uint8Array.from([0xff, 0xd8, 0xff, 9]);
    blobs.set('blob:reduite', small);
    mockShrink.mockResolvedValue({ uri: 'blob:reduite', width: 1600, height: 1200, sizeBytes: 4 });
    await sendFile(bucket, STORED, 'media/a.jpg', 'image/jpeg', KEY);
    expect(mockShrink).toHaveBeenCalledWith(expect.stringMatching(/^blob:/), 1600, 0.75);
    expect(openLikePhone(online.get(STORED)!.bytes, KEY)).toEqual(small);
    // Les images intermédiaires sont rendues à la mémoire.
    expect(blobs.size).toBe(0);
  });

  it('trop lourde et impossible à réduire : refus net, rien ne part', async () => {
    mockShelf.set('media/a.jpg', { bytes: new Uint8Array(1_500_001), type: 'image/jpeg' });
    await expect(sendFile(bucket, STORED, 'media/a.jpg', 'image/jpeg', KEY)).rejects.toMatchObject({ status: 413 });
    expect(online.size).toBe(0);
  });

  it('la position cachée est effacée d’une photo qui part telle quelle', async () => {
    // Une photo iPhone : EXIF « II », un seul champ, qui pointe vers le bloc GPS (latitude en trois fractions).
    const tiff = [0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x25, 0x88, 4, 0, 1, 0, 0, 0, 26, 0, 0, 0, 0, 0, 0, 0];
    const gps = [1, 0, 1, 0, 2, 0, 2, 0, 0, 0, 0x4e, 0, 0, 0, 0, 0, 0, 0];
    const exif = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff, ...gps];
    const photo = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0, exif.length + 2, ...exif, 0xff, 0xd9]);
    mockShelf.set('media/a.jpg', { bytes: photo, type: 'image/jpeg' });
    await sendFile(bucket, STORED, 'media/a.jpg', 'image/jpeg', KEY);
    const sent = openLikePhone(online.get(STORED)!.bytes, KEY);
    expect(sent).toHaveLength(photo.length);
    expect(sent.includes(0x4e)).toBe(false);
  });

  it('coupure : échec sans code (à réessayer) ; refus du serveur : son code', async () => {
    cut = true;
    await expect(sendFile(bucket, STORED, 'media/a.jpg', 'image/jpeg', KEY)).rejects.toMatchObject({ code: null, status: null });
    const refusing = {
      ...bucket,
      createSignedUploadUrl: async () => ({ data: null, error: Object.assign(new Error('new row violates row-level security'), { statusCode: '403' }) }),
    } as unknown as FileBucket;
    await expect(sendFile(refusing, STORED, 'media/a.jpg', 'image/jpeg', KEY)).rejects.toMatchObject({ status: 403 });
  });
});

describe('réception sur le site', () => {
  beforeEach(() => mockShelf.clear());

  it('ouvre et range la photo envoyée par un iPhone', async () => {
    online.set(STORED, { bytes: sealLikePhone(JPEG, KEY), headers: {} });
    expect(await receiveFile(bucket, STORED, 'media/a.jpg', KEY)).toBe(true);
    expect(mockShelf.get('media/a.jpg')).toEqual({ bytes: JPEG, type: 'image/jpeg' });
    // Une deuxième demande ne retélécharge rien.
    expect(await receiveFile(bucket, STORED, 'media/a.jpg', KEY)).toBe(false);
    expect(requests).toHaveLength(1);
  });

  it('pas la bonne clé, ou fichier abîmé : pas rangé, et dit illisible', async () => {
    online.set(STORED, { bytes: sealLikePhone(JPEG, OTHER_KEY), headers: {} });
    await expect(receiveFile(bucket, STORED, 'media/a.jpg', KEY)).rejects.toMatchObject({ status: 422 });
    expect(mockShelf.size).toBe(0);
  });

  it('pas en ligne : 404', async () => {
    await expect(receiveFile(bucket, STORED, 'media/a.jpg', KEY)).rejects.toMatchObject({ status: 404 });
  });

  it('une page web déguisée en photo garde le type d’une photo : le navigateur ne l’exécute pas', async () => {
    const page = new TextEncoder().encode('<html><script>alert(1)</script>');
    online.set(STORED, { bytes: sealLikePhone(page, KEY), headers: {} });
    await receiveFile(bucket, STORED, 'media/a.jpg', KEY);
    expect(mockShelf.get('media/a.jpg')!.type).toBe('image/jpeg');
    online.set('voyage/tickets/x.pkpass', { bytes: sealLikePhone(page, KEY), headers: {} });
    await receiveFile(bucket, 'voyage/tickets/x.pkpass', 'tickets/x.pkpass', KEY);
    expect(mockShelf.get('tickets/x.pkpass')!.type).not.toMatch(/html|svg/);
  });
});
