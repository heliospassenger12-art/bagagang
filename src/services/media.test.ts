/**
 * Tests du service d'import avec des modules natifs simulés : on vérifie les
 * décisions (compression, copie, permissions), pas le rendu réel des images.
 */
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import {
  captureWithCamera,
  deleteImportedMedia,
  pickFromLibrary,
  saveToPhotoLibrary,
  saveUrisToPhotoLibrary,
} from './media';

const mockDeletedTemps: string[] = [];
const mockManipulate = jest.fn();
const mockSaveAsync = jest.fn();
const mockGenerateThumbnails = jest.fn();
const mockReplaceAsync = jest.fn();
const mockPlayerRelease = jest.fn();
const mockRequestSavePermission = jest.fn();
const mockCreateAsset = jest.fn();
const mockImportFile = jest.fn();
const mockDeleteFile = jest.fn();
const mockFileSize = jest.fn();
const mockDevice = { isDevice: true };

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  VideoExportPreset: { H264_1280x720: 6 },
  UIImagePickerPreferredAssetRepresentationMode: { Current: 'current' },
}));

jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' },
  ImageManipulator: {
    manipulate: (...args: unknown[]) => {
      mockManipulate(...args);
      return {
        renderAsync: async () => ({ saveAsync: mockSaveAsync, release: jest.fn() }),
        release: jest.fn(),
      };
    },
  },
}));

jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    exists = true;
    constructor(uri: string) {
      this.uri = uri;
    }
    delete() {
      mockDeletedTemps.push(this.uri);
    }
  },
}));

jest.mock('expo-device', () => ({
  __esModule: true,
  get isDevice() {
    return mockDevice.isDevice;
  },
}));

jest.mock('expo-video', () => ({
  createVideoPlayer: () => ({
    muted: false,
    replaceAsync: mockReplaceAsync,
    generateThumbnailsAsync: mockGenerateThumbnails,
    release: mockPlayerRelease,
  }),
}));

jest.mock('expo-media-library', () => ({
  requestPermissionsAsync: (...args: unknown[]) => mockRequestSavePermission(...args),
  Asset: { create: (...args: unknown[]) => mockCreateAsset(...args) },
}));

jest.mock(
  './files',
  () => ({
    importFile: (...args: unknown[]) => mockImportFile(...args),
    deleteFile: (...args: unknown[]) => mockDeleteFile(...args),
    fileSize: (...args: unknown[]) => mockFileSize(...args),
    uriFor: (path: string | null | undefined) => (path ? `file:///documents/escale/${path}` : null),
  }),
  { virtual: true },
);

const launchLibrary = ImagePicker.launchImageLibraryAsync as jest.Mock;
const launchCamera = ImagePicker.launchCameraAsync as jest.Mock;
const requestCamera = ImagePicker.requestCameraPermissionsAsync as jest.Mock;

const PICKER_DIR = 'file:///cache/ImagePicker';
const MANIPULATOR_DIR = 'file:///cache/ImageManipulator';

function picked(...assets: Partial<ImagePicker.ImagePickerAsset>[]) {
  return { canceled: false, assets };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockDeletedTemps.length = 0;
  mockDevice.isDevice = true;
  let counter = 0;
  mockImportFile.mockImplementation(
    async (_uri: string, folder: string, options?: { extension?: string }) => {
      counter += 1;
      return `${folder}/id-${counter}.${options?.extension ?? 'bin'}`;
    },
  );
  mockFileSize.mockResolvedValue(123_456);
  mockDeleteFile.mockResolvedValue(undefined);
  mockSaveAsync.mockResolvedValue({ uri: `${MANIPULATOR_DIR}/out.jpg`, width: 2048, height: 1536 });
  mockReplaceAsync.mockResolvedValue(undefined);
  mockGenerateThumbnails.mockResolvedValue([{ width: 640, height: 360, release: jest.fn() }]);
  mockRequestSavePermission.mockResolvedValue({ granted: true, canAskAgain: true });
  mockCreateAsset.mockResolvedValue({ id: 'asset' });
});

describe('pickFromLibrary', () => {
  it('renvoie « cancelled » quand l’utilisateur ferme le sélecteur', async () => {
    launchLibrary.mockResolvedValue({ canceled: true, assets: null });
    await expect(pickFromLibrary()).resolves.toEqual({ status: 'cancelled' });
    expect(mockImportFile).not.toHaveBeenCalled();
  });

  it('demande photos + vidéos en sélection multiple, sans recompression du sélecteur', async () => {
    launchLibrary.mockResolvedValue({ canceled: true, assets: null });
    await pickFromLibrary({ limit: 10 });
    expect(launchLibrary).toHaveBeenCalledWith(
      expect.objectContaining({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        selectionLimit: 10,
        orderedSelection: true,
        allowsEditing: false,
        quality: 1,
        exif: true,
        videoExportPreset: 6,
        preferredAssetRepresentationMode: 'current',
      }),
    );
  });

  it('peut se limiter à une seule photo', async () => {
    launchLibrary.mockResolvedValue({ canceled: true, assets: null });
    await pickFromLibrary({ allowVideos: false, multiple: false });
    const options = launchLibrary.mock.calls[0][0];
    expect(options.mediaTypes).toEqual(['images']);
    expect(options.allowsMultipleSelection).toBe(false);
    expect(options).not.toHaveProperty('selectionLimit');
  });

  it('réduit une grande photo à 2048 px en JPEG et la copie dans l’app', async () => {
    launchLibrary.mockResolvedValue(
      picked({
        uri: `${PICKER_DIR}/big.jpg`,
        type: 'image',
        width: 4032,
        height: 3024,
        fileSize: 5_000_000,
        mimeType: 'image/jpeg',
        exif: { DateTimeOriginal: '2027:05:12 18:03:22', OffsetTimeOriginal: '+02:00' },
      }),
    );

    const result = await pickFromLibrary();

    expect(mockManipulate).toHaveBeenCalledWith(`${PICKER_DIR}/big.jpg`, {
      maxWidth: 2048,
      maxHeight: 2048,
    });
    expect(mockSaveAsync).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.82 });
    expect(mockImportFile).toHaveBeenCalledWith(`${MANIPULATOR_DIR}/out.jpg`, 'media', {
      extension: 'jpg',
    });
    expect(result).toEqual({
      status: 'ok',
      items: [
        {
          kind: 'photo',
          file: 'media/id-1.jpg',
          thumbnailFile: null,
          width: 2048,
          height: 1536,
          durationMs: null,
          sizeBytes: 123_456,
          takenAt: '2027-05-12T16:03:22.000Z',
        },
      ],
    });
    // Les deux fichiers temporaires sont supprimés du cache.
    expect(mockDeletedTemps.sort()).toEqual([`${MANIPULATOR_DIR}/out.jpg`, `${PICKER_DIR}/big.jpg`]);
  });

  it('garde telle quelle une petite photo JPEG', async () => {
    launchLibrary.mockResolvedValue(
      picked({ uri: `${PICKER_DIR}/small.jpg`, type: 'image', width: 1600, height: 1200 }),
    );
    const result = await pickFromLibrary({ folder: 'chat' });
    expect(mockManipulate).not.toHaveBeenCalled();
    expect(mockImportFile).toHaveBeenCalledWith(`${PICKER_DIR}/small.jpg`, 'chat', {
      extension: 'jpg',
    });
    expect(result).toMatchObject({
      status: 'ok',
      items: [{ kind: 'photo', file: 'chat/id-1.jpg', width: 1600, height: 1200 }],
    });
  });

  it('convertit une petite photo HEIC en JPEG', async () => {
    mockSaveAsync.mockResolvedValue({ uri: `${MANIPULATOR_DIR}/c.jpg`, width: 1440, height: 1080 });
    launchLibrary.mockResolvedValue(
      picked({ uri: `${PICKER_DIR}/live.heic`, type: 'image', width: 1440, height: 1080 }),
    );
    const result = await pickFromLibrary();
    expect(mockManipulate).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      status: 'ok',
      items: [{ file: 'media/id-1.jpg', width: 1440, height: 1080 }],
    });
  });

  it('garde l’original si la retouche échoue', async () => {
    mockSaveAsync.mockRejectedValue(new Error('décodage impossible'));
    launchLibrary.mockResolvedValue(
      picked({ uri: `${PICKER_DIR}/raw.heic`, type: 'image', width: 4032, height: 3024, fileSize: 9 }),
    );
    mockFileSize.mockResolvedValue(null);
    const result = await pickFromLibrary();
    expect(mockImportFile).toHaveBeenCalledWith(`${PICKER_DIR}/raw.heic`, 'media', {
      extension: 'heic',
    });
    expect(result).toMatchObject({
      status: 'ok',
      items: [{ file: 'media/id-1.heic', width: 4032, height: 3024, sizeBytes: 9 }],
    });
  });

  it('copie une vidéo et fabrique sa miniature JPEG', async () => {
    mockSaveAsync.mockResolvedValue({ uri: `${MANIPULATOR_DIR}/thumb.jpg`, width: 640, height: 360 });
    launchLibrary.mockResolvedValue(
      picked({
        uri: `${PICKER_DIR}/clip.mp4`,
        type: 'video',
        width: 1280,
        height: 720,
        duration: 12_345.6,
        fileSize: 8_000_000,
      }),
    );

    const result = await pickFromLibrary();

    expect(mockImportFile).toHaveBeenNthCalledWith(1, `${PICKER_DIR}/clip.mp4`, 'media', {
      extension: 'mp4',
    });
    // La miniature est tirée du fichier déjà copié dans l'app, à 1 s du début.
    expect(mockReplaceAsync).toHaveBeenCalledWith('file:///documents/escale/media/id-1.mp4');
    expect(mockGenerateThumbnails).toHaveBeenCalledWith([1], { maxWidth: 640, maxHeight: 640 });
    expect(mockSaveAsync).toHaveBeenCalledWith({ format: 'jpeg', compress: 0.7 });
    expect(mockImportFile).toHaveBeenNthCalledWith(2, `${MANIPULATOR_DIR}/thumb.jpg`, 'thumbnails', {
      extension: 'jpg',
    });
    expect(mockPlayerRelease).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      status: 'ok',
      items: [
        {
          kind: 'video',
          file: 'media/id-1.mp4',
          thumbnailFile: 'thumbnails/id-2.jpg',
          width: 1280,
          height: 720,
          durationMs: 12_346,
          sizeBytes: 123_456,
        },
      ],
    });
  });

  it('importe quand même la vidéo si la miniature échoue', async () => {
    mockGenerateThumbnails.mockRejectedValue(new Error('vidéo illisible'));
    launchLibrary.mockResolvedValue(
      picked({ uri: `${PICKER_DIR}/clip.mov`, type: 'video', width: 1920, height: 1080, duration: 3000 }),
    );
    const result = await pickFromLibrary();
    expect(result).toMatchObject({
      status: 'ok',
      items: [{ kind: 'video', file: 'media/id-1.mov', thumbnailFile: null }],
    });
    expect(mockPlayerRelease).toHaveBeenCalledTimes(1);
  });

  it('ignore un élément en échec et garde les autres', async () => {
    mockImportFile.mockRejectedValueOnce(new Error('disque plein'));
    launchLibrary.mockResolvedValue(
      picked(
        { uri: `${PICKER_DIR}/a.jpg`, type: 'image', width: 800, height: 600 },
        { uri: `${PICKER_DIR}/b.png`, type: 'image', width: 800, height: 600 },
      ),
    );
    const result = await pickFromLibrary();
    expect(result).toMatchObject({ status: 'ok', items: [{ file: 'media/id-1.png' }] });
  });

  it('renvoie « error » si rien n’a pu être importé ou si le sélecteur échoue', async () => {
    mockImportFile.mockRejectedValue(new Error('disque plein'));
    launchLibrary.mockResolvedValue(
      picked({ uri: `${PICKER_DIR}/a.jpg`, type: 'image', width: 800, height: 600 }),
    );
    await expect(pickFromLibrary()).resolves.toEqual({ status: 'error', message: 'disque plein' });

    launchLibrary.mockRejectedValue(new Error('Failed to transcode picked video'));
    await expect(pickFromLibrary()).resolves.toEqual({
      status: 'error',
      message: 'Failed to transcode picked video',
    });
  });

  it('respecte la limite même si le sélecteur renvoie plus d’éléments (navigateur)', async () => {
    launchLibrary.mockResolvedValue(
      picked(
        { uri: `${PICKER_DIR}/a.jpg`, type: 'image', width: 800, height: 600 },
        { uri: `${PICKER_DIR}/b.jpg`, type: 'image', width: 800, height: 600 },
        { uri: `${PICKER_DIR}/c.jpg`, type: 'image', width: 800, height: 600 },
      ),
    );
    const result = await pickFromLibrary({ limit: 2 });
    expect(result.status === 'ok' && result.items).toHaveLength(2);
  });

  it('dans un navigateur : garde le fichier choisi, durée en secondes, date du fichier', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'web');
    try {
      launchLibrary.mockResolvedValue(
        picked(
          {
            uri: 'blob:http://localhost:8081/photo',
            type: 'image',
            width: 4032,
            height: 3024,
            mimeType: 'image/png',
            fileName: 'Plage.png',
            fileSize: 777,
            file: { lastModified: Date.UTC(2027, 4, 12, 10, 0, 0) } as File,
          },
          {
            uri: 'blob:http://localhost:8081/video',
            type: 'video',
            width: 1280,
            height: 720,
            mimeType: 'video/mp4',
            duration: 4.5,
          },
        ),
      );
      mockFileSize.mockResolvedValue(null);

      const result = await pickFromLibrary();

      expect(mockManipulate).not.toHaveBeenCalled();
      expect(mockGenerateThumbnails).not.toHaveBeenCalled();
      expect(mockDeletedTemps).toEqual([]);
      expect(mockImportFile).toHaveBeenNthCalledWith(1, 'blob:http://localhost:8081/photo', 'media', {
        extension: 'png',
      });
      expect(result).toMatchObject({
        status: 'ok',
        items: [
          { kind: 'photo', width: 4032, height: 3024, sizeBytes: 777, takenAt: '2027-05-12T10:00:00.000Z' },
          { kind: 'video', thumbnailFile: null, durationMs: 4500, sizeBytes: null },
        ],
      });
    } finally {
      platform.restore();
    }
  });
});

describe('captureWithCamera', () => {
  it('renvoie « denied » si la permission caméra est refusée', async () => {
    requestCamera.mockResolvedValue({ granted: false, canAskAgain: false });
    await expect(captureWithCamera()).resolves.toEqual({ status: 'denied', canAskAgain: false });
    expect(launchCamera).not.toHaveBeenCalled();
  });

  it('prend une photo et l’importe', async () => {
    requestCamera.mockResolvedValue({ granted: true, canAskAgain: true });
    launchCamera.mockResolvedValue(
      picked({ uri: `${PICKER_DIR}/shot.jpg`, type: 'image', width: 4032, height: 3024 }),
    );
    const result = await captureWithCamera();
    expect(launchCamera).toHaveBeenCalledWith(
      expect.objectContaining({ mediaTypes: ['images'], quality: 1, exif: true }),
    );
    expect(result).toMatchObject({ status: 'ok', items: [{ kind: 'photo', width: 2048, height: 1536 }] });
  });

  it('filme en mode vidéo avec l’export compressé', async () => {
    requestCamera.mockResolvedValue({ granted: true, canAskAgain: true });
    launchCamera.mockResolvedValue({ canceled: true, assets: null });
    await expect(captureWithCamera({ mode: 'video' })).resolves.toEqual({ status: 'cancelled' });
    expect(launchCamera).toHaveBeenCalledWith(
      expect.objectContaining({ mediaTypes: ['videos'], videoExportPreset: 6 }),
    );
  });

  it('est indisponible sur le simulateur iOS', async () => {
    mockDevice.isDevice = false;
    await expect(captureWithCamera()).resolves.toEqual({ status: 'unavailable' });
    mockDevice.isDevice = true;
    expect(requestCamera).not.toHaveBeenCalled();
  });

  it('dans un navigateur, ouvre la prise de vue tout de suite (sans demande d’autorisation)', async () => {
    launchCamera.mockResolvedValue({ canceled: true, assets: null });
    const platform = jest.replaceProperty(Platform, 'OS', 'web');
    try {
      await expect(captureWithCamera()).resolves.toEqual({ status: 'cancelled' });
    } finally {
      platform.restore();
    }
    expect(requestCamera).not.toHaveBeenCalled();
    expect(launchCamera).toHaveBeenCalled();
  });

  it('renvoie « error » si l’appareil photo échoue', async () => {
    requestCamera.mockResolvedValue({ granted: true, canAskAgain: true });
    launchCamera.mockRejectedValue(new Error('Missing camera or camera roll permission'));
    await expect(captureWithCamera()).resolves.toEqual({
      status: 'error',
      message: 'Missing camera or camera roll permission',
    });
  });
});

describe('enregistrement dans Photos', () => {
  it('demande la permission « ajout seulement » et enregistre un par un', async () => {
    const progress = jest.fn();
    const result = await saveToPhotoLibrary(['media/a.jpg', 'media/b.mp4'], progress);
    expect(mockRequestSavePermission).toHaveBeenCalledWith(true);
    expect(mockCreateAsset).toHaveBeenNthCalledWith(1, 'file:///documents/escale/media/a.jpg');
    expect(mockCreateAsset).toHaveBeenNthCalledWith(2, 'file:///documents/escale/media/b.mp4');
    expect(progress.mock.calls).toEqual([
      [1, 2],
      [2, 2],
    ]);
    expect(result).toEqual({ status: 'ok', saved: 2, failed: 0 });
  });

  it('renvoie « denied » sans rien enregistrer si la permission est refusée', async () => {
    mockRequestSavePermission.mockResolvedValue({ granted: false, canAskAgain: false });
    const result = await saveUrisToPhotoLibrary(['file:///cache/bagagang-1.jpg']);
    expect(result).toEqual({ status: 'denied', saved: 0, failed: 1 });
    expect(mockCreateAsset).not.toHaveBeenCalled();
  });

  it('compte les échecs sans s’arrêter', async () => {
    mockCreateAsset.mockRejectedValueOnce(new Error('format refusé'));
    const result = await saveUrisToPhotoLibrary(['file:///cache/a.jpg', 'file:///cache/b.jpg']);
    expect(result).toEqual({ status: 'ok', saved: 1, failed: 1 });
  });

  it('compte un chemin vide comme un échec', async () => {
    const result = await saveToPhotoLibrary(['', 'media/a.jpg']);
    expect(result).toEqual({ status: 'ok', saved: 1, failed: 1 });
    expect(mockCreateAsset).toHaveBeenCalledTimes(1);
  });

  it('ne demande aucune permission pour une liste vide', async () => {
    await expect(saveUrisToPhotoLibrary([])).resolves.toEqual({ status: 'ok', saved: 0, failed: 0 });
    expect(mockRequestSavePermission).not.toHaveBeenCalled();
  });

  it('une erreur dans le suivi de progression n’interrompt pas l’enregistrement', async () => {
    const result = await saveUrisToPhotoLibrary(['file:///cache/a.jpg', 'file:///cache/b.jpg'], () => {
      throw new Error('écran démonté');
    });
    expect(result).toEqual({ status: 'ok', saved: 2, failed: 0 });
  });

  it('Android : tente l’enregistrement même si la demande de permission échoue (Expo Go)', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'android');
    try {
      mockRequestSavePermission.mockRejectedValue(new Error('Expo Go can no longer provide full access'));
      await expect(saveUrisToPhotoLibrary(['file:///cache/a.jpg'])).resolves.toEqual({
        status: 'ok',
        saved: 1,
        failed: 0,
      });

      mockCreateAsset.mockRejectedValue(new Error('refusé'));
      await expect(saveUrisToPhotoLibrary(['file:///cache/a.jpg'])).resolves.toEqual({
        status: 'unavailable',
        saved: 0,
        failed: 1,
      });
    } finally {
      platform.restore();
    }
  });

  it('est indisponible dans un navigateur', async () => {
    const platform = jest.replaceProperty(Platform, 'OS', 'web');
    try {
      await expect(saveToPhotoLibrary(['media/a.jpg'])).resolves.toEqual({
        status: 'unavailable',
        saved: 0,
        failed: 1,
      });
      expect(mockRequestSavePermission).not.toHaveBeenCalled();
    } finally {
      platform.restore();
    }
  });
});

describe('deleteImportedMedia', () => {
  it('supprime le fichier et sa miniature, même si l’un des deux échoue', async () => {
    mockDeleteFile.mockRejectedValueOnce(new Error('absent'));
    await expect(
      deleteImportedMedia({ file: 'media/a.mp4', thumbnailFile: 'thumbnails/a.jpg' }),
    ).resolves.toBeUndefined();
    expect(mockDeleteFile).toHaveBeenCalledWith('media/a.mp4');
    expect(mockDeleteFile).toHaveBeenCalledWith('thumbnails/a.jpg');
  });
});
