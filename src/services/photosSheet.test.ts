/** Du site vers Photos : fichiers lus dans l'ordre, position effacée, limites de la feuille, et ce que la feuille répond. */
import { File as NodeFile } from 'node:buffer';

import { canUseSheet, openPhotosSheet, readForSheet, sheetLimits } from './photosSheet';

const mockFiles = new Map<string, Uint8Array>();
let mockAndroid = false;
jest.mock('./files', () => ({
  extensionOf: (name: string) => name.split('.').pop(),
  localUri: async (path: string) => (mockFiles.has(path) ? `blob:${path}` : null),
}));
jest.mock('./webApp', () => ({ siteOnAndroid: () => mockAndroid }));

const world = globalThis as unknown as Record<string, unknown>;
const before = { File: world.File, fetch: world.fetch, navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator') };
const browser = (navigator: object | undefined) => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: navigator });
const read = async (file: File | null) => (file ? new Uint8Array(await file.arrayBuffer()) : null);
/** En-tête d'une photo JPEG dont le texte caché dit où elle a été prise. */
const located = (place: string) => new Uint8Array([0xff, 0xd8, ...Buffer.from(`exif:GPSLatitude="${place}"`)]);

beforeEach(() => {
  mockFiles.clear();
  mockAndroid = false;
  world.File = NodeFile;
  world.fetch = async (uri: string) => ({ arrayBuffer: async () => mockFiles.get(uri.slice(5))!.slice().buffer });
});
afterAll(() => {
  Object.assign(world, { File: before.File, fetch: before.fetch });
  if (before.navigator) Object.defineProperty(globalThis, 'navigator', before.navigator);
  else delete world.navigator;
});

it('ne propose la feuille que si le navigateur sait y mettre des fichiers', () => {
  browser(undefined);
  expect(canUseSheet()).toBe(false);
  browser({ share: jest.fn() });
  expect(canUseSheet()).toBe(false);
  browser({ share: jest.fn(), canShare: () => false });
  expect(canUseSheet()).toBe(false);
  const canShare = jest.fn((data: { files: File[] }) => data.files[0].type === 'image/jpeg');
  browser({ share: jest.fn(), canShare });
  expect(canUseSheet()).toBe(true);
});

it('lit les fichiers dans l’ordre, sous un nom lisible, sans la position cachée dans la photo', async () => {
  mockFiles.set('media/a.jpg', located('45,46.07N')).set('media/b.mp4', new Uint8Array([1, 2, 3]));
  const progress: string[] = [];
  const files = await readForSheet(['media/b.mp4', 'media/absente.jpg', 'media/a.jpg'], (done, total) => progress.push(`${done}/${total}`));
  expect(files.map((file) => file && `${file.name} ${file.type}`)).toEqual(['bagagang-1.mp4 video/mp4', null, 'bagagang-2.jpg image/jpeg']);
  expect(Buffer.from((await read(files[2]))!).toString('latin1')).toContain('exif:GPSLatitude="00,00.00N"');
  // Le fichier gardé dans l'app, lui, n'est pas touché.
  expect(Buffer.from(mockFiles.get('media/a.jpg')!).toString('latin1')).toContain('45,46.07N');
  expect(progress).toEqual(['1/3', '2/3', '3/3']);
});

it('respecte ce qu’une feuille accepte d’un coup, en nombre et en poids', async () => {
  mockAndroid = true;
  const many = Array.from({ length: 12 }, (_, index) => `media/${index}.jpg`);
  many.forEach((path) => mockFiles.set(path, new Uint8Array([1])));
  expect((await readForSheet(many)).filter(Boolean)).toHaveLength(sheetLimits().files);
  expect(sheetLimits()).toEqual({ files: 10, bytes: 50 * 1024 * 1024 });
  // Un fichier trop lourd reste là ; le suivant, plus léger, passe.
  mockFiles.set('media/lourd.mp4', new Uint8Array(sheetLimits().bytes + 1));
  expect((await readForSheet(['media/lourd.mp4', 'media/0.jpg'])).map((file) => file?.name ?? null)).toEqual([null, 'bagagang-1.jpg']);
  mockAndroid = false;
  expect(sheetLimits().files).toBe(30);
});

it('distingue un partage fait, une feuille refermée et un refus du navigateur', async () => {
  const answer = (name?: string) => browser({ share: jest.fn(async () => (name ? Promise.reject(Object.assign(new Error('non'), { name })) : undefined)) });
  answer();
  await expect(openPhotosSheet([])).resolves.toBe('shared');
  answer('AbortError');
  await expect(openPhotosSheet([])).resolves.toBe('dismissed');
  answer('InvalidStateError');
  await expect(openPhotosSheet([])).resolves.toBe('dismissed');
  answer('NotAllowedError');
  await expect(openPhotosSheet([])).resolves.toBe('error');
});
