/**
 * Tests du service de partage avec des modules natifs simulés.
 */
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { eraseLocationInCopy } from './locationFreeCopy';
import {
  clearShareCache,
  copyCaption,
  isInstagramStoriesDirectShareAvailable,
  prepareForShare,
  shareFile,
} from './share';

const mockFsLog: string[] = [];
const mockFsState = { copyFails: false, directoryExists: true };
const mockLoadedSize = { width: 2048, height: 1536 };
const mockManipulate = jest.fn();
const mockCrop = jest.fn();
const mockResize = jest.fn();
const mockSaveAsync = jest.fn();

jest.mock('expo-clipboard', () => ({ setStringAsync: jest.fn() }));

jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn() }));

jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
  ImageManipulator: {
    manipulate: (...args: unknown[]) => {
      mockManipulate(...args);
      return {
        crop: mockCrop,
        resize: mockResize,
        renderAsync: async () => ({
          width: mockLoadedSize.width,
          height: mockLoadedSize.height,
          saveAsync: mockSaveAsync,
          release: jest.fn(),
        }),
        release: jest.fn(),
      };
    },
  },
}));

jest.mock('expo-file-system', () => {
  const join = (parts: (string | { uri: string })[]) =>
    parts
      .map((part) => (typeof part === 'string' ? part : part.uri))
      .map((part, index) => (index === 0 ? part.replace(/\/+$/, '') : part.replace(/^\/+|\/+$/g, '')))
      .join('/');
  class Directory {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = join(parts);
    }
    get exists() {
      return mockFsState.directoryExists;
    }
    create() {
      mockFsLog.push(`mkdir ${this.uri}`);
    }
    delete() {
      mockFsLog.push(`rmdir ${this.uri}`);
    }
  }
  class File {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = join(parts);
    }
    async copy(destination: { uri: string }) {
      if (mockFsState.copyFails) throw new Error('disque plein');
      mockFsLog.push(`copy ${this.uri} -> ${destination.uri}`);
    }
    async move(destination: { uri: string }) {
      mockFsLog.push(`move ${this.uri} -> ${destination.uri}`);
    }
  }
  return { Directory, File, Paths: { cache: new Directory('file:///cache') } };
});

jest.mock('./locationFreeCopy', () => ({
  eraseLocationInCopy: jest.fn(async (copy: { uri: string }) => void mockFsLog.push(`sans position ${copy.uri}`)),
}));

jest.mock(
  './files',
  () => ({
    localUri: async (path: string | null | undefined) => {
      if (!path) return null;
      return /^[a-z]+:/.test(path) ? path : `file:///documents/escale/${path}`;
    },
  }),
  { virtual: true },
);

const setString = Clipboard.setStringAsync as jest.Mock;
const isAvailable = Sharing.isAvailableAsync as jest.Mock;
const shareAsync = Sharing.shareAsync as jest.Mock;

const SLOT = 'file:///cache/escale-partage/reseaux/[^/]+';

beforeEach(() => {
  jest.clearAllMocks();
  mockFsLog.length = 0;
  mockFsState.copyFails = false;
  mockFsState.directoryExists = true;
  mockLoadedSize.width = 2048;
  mockLoadedSize.height = 1536;
  mockSaveAsync.mockResolvedValue({
    uri: 'file:///cache/ImageManipulator/out.jpg',
    width: 1080,
    height: 1350,
  });
  isAvailable.mockResolvedValue(true);
  shareAsync.mockResolvedValue(undefined);
  setString.mockResolvedValue(true);
});

describe('prepareForShare', () => {
  const photo = { kind: 'photo' as const, file: 'media/abc.jpg', width: 2048, height: 1536 };

  it('recadre une photo au format 4:5, la réduit à 1080 × 1350 et lui donne un nom propre', async () => {
    const prepared = await prepareForShare(photo, '4:5', 2);

    expect(mockManipulate).toHaveBeenCalledWith('file:///documents/escale/media/abc.jpg');
    expect(mockCrop).toHaveBeenCalledWith({ originX: 409, originY: 0, width: 1229, height: 1536 });
    expect(mockResize).toHaveBeenCalledWith({ width: 1080, height: 1350 });
    expect(mockSaveAsync).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.9 });
    expect(prepared).toEqual({
      uri: expect.stringMatching(new RegExp(`^${SLOT}/bagagang-3\\.jpg$`)),
      mimeType: 'image/jpeg',
      kind: 'photo',
      cropped: true,
      fileName: 'bagagang-3.jpg',
    });
    expect(mockFsLog).toContainEqual(
      expect.stringMatching(/^move file:\/\/\/cache\/ImageManipulator\/out\.jpg -> .*\/bagagang-3\.jpg$/),
    );
  });

  it('se fie à la taille réelle du fichier plutôt qu’à celle de la base', async () => {
    // La base annonce un paysage, le fichier est en réalité un portrait.
    mockLoadedSize.width = 1536;
    mockLoadedSize.height = 2048;
    await prepareForShare(photo, '1:1');
    expect(mockCrop).toHaveBeenCalledWith({ originX: 0, originY: 256, width: 1536, height: 1536 });
    expect(mockResize).toHaveBeenCalledWith({ width: 1080, height: 1080 });
  });

  it('n’agrandit pas une découpe plus petite que le format', async () => {
    await prepareForShare(photo, '9:16');
    expect(mockCrop).toHaveBeenCalledWith({ originX: 592, originY: 0, width: 864, height: 1536 });
    expect(mockResize).not.toHaveBeenCalled();
  });

  it('donne une adresse différente à chaque préparation', async () => {
    const first = await prepareForShare(photo, '1:1', 0);
    const second = await prepareForShare(photo, '4:5', 0);
    expect(first.fileName).toBe('bagagang-1.jpg');
    expect(second.fileName).toBe('bagagang-1.jpg');
    expect(first.uri).not.toBe(second.uri);
  });

  it('format original : même image, mais sans sa position cachée', async () => {
    const prepared = await prepareForShare({ ...photo, file: 'media/abc.png' }, 'original');
    expect(mockManipulate).not.toHaveBeenCalled();
    expect(prepared).toEqual({
      uri: expect.stringMatching(new RegExp(`^${SLOT}/bagagang-1\\.png$`)),
      mimeType: 'image/png',
      kind: 'photo',
      cropped: false,
      fileName: 'bagagang-1.png',
    });
    expect(mockFsLog).toContainEqual(
      expect.stringMatching(/^copy file:\/\/\/documents\/escale\/media\/abc\.png -> .*\/bagagang-1\.png$/),
    );
    // La COPIE est nettoyée, jamais le fichier rangé dans l'app.
    expect(mockFsLog.at(-1)).toBe(`sans position ${prepared.uri}`);
    expect(mockFsLog.join()).not.toContain('sans position file:///documents');
  });

  it('vidéo : jamais recadrée ni ré-encodée, même avec un format', async () => {
    const prepared = await prepareForShare(
      { kind: 'video', file: 'media/clip.mov', width: 1280, height: 720 },
      '9:16',
      1,
    );
    expect(mockManipulate).not.toHaveBeenCalled();
    expect(prepared).toMatchObject({
      mimeType: 'video/quicktime',
      kind: 'video',
      cropped: false,
      fileName: 'bagagang-2.mov',
    });
    expect(prepared.uri).toMatch(/\/bagagang-2\.mov$/);
    expect(mockFsLog.at(-1)).toBe(`sans position ${prepared.uri}`);
  });

  it('revient à la copie d’origine si le recadrage échoue', async () => {
    mockSaveAsync.mockRejectedValue(new Error('mémoire insuffisante'));
    const prepared = await prepareForShare(photo, '1:1');
    expect(prepared).toMatchObject({ cropped: false, fileName: 'bagagang-1.jpg', mimeType: 'image/jpeg' });
    expect(prepared.uri).toMatch(/\/bagagang-1\.jpg$/);
  });

  it('copie ou nettoyage impossible : erreur, jamais le fichier de l’app avec sa position', async () => {
    mockFsState.copyFails = true;
    await expect(prepareForShare(photo, 'original')).rejects.toThrow('disque plein');
    mockFsState.copyFails = false;
    jest.mocked(eraseLocationInCopy).mockRejectedValueOnce(new Error('vidéo lue en partie'));
    await expect(prepareForShare({ ...photo, kind: 'video', file: 'media/clip.mov' }, 'original')).rejects.toThrow('vidéo lue en partie');
  });

  it('lève une erreur si le média n’a pas de fichier', async () => {
    await expect(prepareForShare({ ...photo, file: '' }, '1:1')).rejects.toThrow('share/file-missing');
  });

  it('dans un navigateur : aucune copie, on garde les adresses blob:', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'web');
    try {
      const original = await prepareForShare(
        { kind: 'photo', file: 'blob:http://localhost:8081/photo', width: 800, height: 600 },
        'original',
      );
      expect(original).toEqual({
        uri: 'blob:http://localhost:8081/photo',
        mimeType: 'image/jpeg',
        kind: 'photo',
        cropped: false,
        fileName: 'bagagang-1.jpg',
      });

      mockSaveAsync.mockResolvedValue({ uri: 'blob:http://localhost:8081/crop', width: 600, height: 600 });
      const cropped = await prepareForShare(
        { kind: 'photo', file: 'blob:http://localhost:8081/photo', width: 800, height: 600 },
        '1:1',
      );
      expect(cropped).toMatchObject({ uri: 'blob:http://localhost:8081/crop', cropped: true });
      expect(mockFsLog).toEqual([]);
    } finally {
      platform.restore();
    }
  });
});

describe('shareFile', () => {
  it('ouvre la feuille de partage sans déclarer de type MIME sur iOS', async () => {
    const outcome = await shareFile(
      { uri: 'file:///cache/escale-partage/reseaux/a/bagagang-1.jpg', mimeType: 'image/jpeg' },
      { dialogTitle: 'Partager' },
    );
    expect(shareAsync).toHaveBeenCalledWith('file:///cache/escale-partage/reseaux/a/bagagang-1.jpg', {
      dialogTitle: 'Partager',
    });
    expect(outcome).toEqual({ status: 'shared' });
  });

  it('déclare le type MIME sur Android', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android');
    try {
      await shareFile({ uri: 'file:///cache/bagagang-1.mp4', mimeType: 'video/mp4' });
      expect(shareAsync).toHaveBeenCalledWith('file:///cache/bagagang-1.mp4', { mimeType: 'video/mp4' });
    } finally {
      platform.restore();
    }
  });

  it('renvoie « unavailable » si le partage n’existe pas sur l’appareil', async () => {
    isAvailable.mockResolvedValue(false);
    await expect(shareFile({ uri: 'file:///a.jpg', mimeType: 'image/jpeg' })).resolves.toEqual({
      status: 'unavailable',
    });
    expect(shareAsync).not.toHaveBeenCalled();
  });

  it('renvoie « error » sans lever d’exception', async () => {
    shareAsync.mockRejectedValue(new Error('File not readable'));
    await expect(shareFile({ uri: 'file:///a.jpg', mimeType: 'image/jpeg' })).resolves.toEqual({
      status: 'error',
      message: 'File not readable',
    });
  });

  it('navigateur sans partage de fichiers : « unavailable »', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'web');
    try {
      await expect(
        shareFile({ uri: 'blob:http://localhost:8081/photo', mimeType: 'image/jpeg' }),
      ).resolves.toEqual({ status: 'unavailable' });
      expect(shareAsync).not.toHaveBeenCalled();
    } finally {
      platform.restore();
    }
  });
});

describe('partage depuis un navigateur : la position cachée ne part pas', () => {
  const PLACE = 'exif:GPSLatitude="45,46.07N"';
  const share = jest.fn(async (_data: { files: File[] }) => undefined);
  const before = { fetch: global.fetch, navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator') };

  beforeEach(() => {
    jest.replaceProperty(Platform, 'OS', 'web');
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { share, canShare: () => true } });
  });
  afterEach(() => {
    jest.restoreAllMocks();
    global.fetch = before.fetch;
    if (before.navigator) Object.defineProperty(globalThis, 'navigator', before.navigator);
  });

  async function sentFor(start: string, type: string): Promise<{ text: string; type: string; name: string }> {
    global.fetch = jest.fn(async () => ({ blob: async () => new Blob([Buffer.from(`${start}${PLACE}`, 'latin1')], { type }) })) as never;
    await expect(shareFile({ uri: 'blob:x', mimeType: type, fileName: 'fichier' })).resolves.toEqual({ status: 'shared' });
    const [file] = share.mock.lastCall![0].files;
    return { text: Buffer.from(await file.arrayBuffer()).toString('latin1'), type: file.type, name: file.name };
  }

  it('photo : position effacée, image inchangée', async () => {
    const sent = await sentFor('\xff\xd8', 'image/jpeg');
    expect(sent).toEqual({ text: '\xff\xd8exif:GPSLatitude="00,00.00N"', type: 'image/jpeg', name: 'fichier' });
  });

  it('PDF : rendu tel quel', async () => {
    expect((await sentFor('%PDF-1.4 ', 'application/pdf')).text).toBe(`%PDF-1.4 ${PLACE}`);
  });
});

describe('copyCaption', () => {
  it('copie la légende dans le presse-papiers', async () => {
    await expect(copyCaption('📍 Rome · #Voyage')).resolves.toBe(true);
    expect(setString).toHaveBeenCalledWith('📍 Rome · #Voyage');
  });

  it('ne touche pas au presse-papiers pour une légende vide', async () => {
    await expect(copyCaption('')).resolves.toBe(false);
    expect(setString).not.toHaveBeenCalled();
  });

  it('renvoie false si la copie échoue', async () => {
    setString.mockRejectedValue(new Error('refusé'));
    await expect(copyCaption('texte')).resolves.toBe(false);
    setString.mockResolvedValue(false);
    await expect(copyCaption('texte')).resolves.toBe(false);
  });
});

describe('divers', () => {
  it('le partage direct en Story Instagram n’est pas disponible', () => {
    expect(isInstagramStoriesDirectShareAvailable()).toBe(false);
  });

  it('clearShareCache supprime le dossier des fichiers préparés', async () => {
    await clearShareCache();
    expect(mockFsLog).toEqual(['rmdir file:///cache/escale-partage/reseaux']);
  });

  it('clearShareCache ne fait rien si le dossier n’existe pas', async () => {
    mockFsState.directoryExists = false;
    await clearShareCache();
    expect(mockFsLog).toEqual([]);
  });
});
