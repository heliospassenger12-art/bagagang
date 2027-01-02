import { scanFromURLAsync } from 'expo-camera';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import * as files from '@/services/files';

import {
  detectFileKind,
  pickTicketDocument,
  pickTicketImage,
  previewDocument,
  scanBarcodeFromImage,
  shareDocument,
} from './documents';

// Faux système de fichiers : on note ce qui est prévisualisé ou supprimé.
import { eraseLocationInCopy } from './locationFreeCopy';

const mockFs: {
  existing: Set<string>;
  canPreview: boolean;
  previewed: { uri: string; options: unknown }[];
  deleted: string[];
} = { existing: new Set(), canPreview: true, previewed: [], deleted: [] };

jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    constructor(uri: string) {
      this.uri = uri;
    }
    get exists(): boolean {
      return mockFs.existing.has(this.uri);
    }
    delete(): void {
      mockFs.deleted.push(this.uri);
      mockFs.existing.delete(this.uri);
    }
    async canPreview(): Promise<boolean> {
      return mockFs.canPreview;
    }
    async preview(options: unknown): Promise<void> {
      mockFs.previewed.push({ uri: this.uri, options });
    }
  },
}));

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-image-picker', () => ({
  getCameraPermissionsAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));
jest.mock('expo-camera', () => ({ scanFromURLAsync: jest.fn() }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn() }));

const mockErased: string[] = [];
jest.mock('./locationFreeCopy', () => ({
  eraseLocationInCopy: jest.fn(async (copy: { uri: string }) => void mockErased.push(copy.uri)),
}));

jest.mock('@/services/files', () => ({
  importFile: jest.fn(async (_uri: string, folder: string, options?: { extension?: string }) => `${folder}/uuid.${options?.extension}`),
  uriFor: jest.fn((relativePath: string | null | undefined) => (relativePath ? `file:///app/escale/${relativePath}` : null)),
  fileSize: jest.fn(async () => 4321),
  copyToCache: jest.fn(async (_relativePath: string, fileName: string) => `file:///cache/escale-partage/${fileName}`),
}));

const documentPicker = jest.mocked(DocumentPicker);
const imagePicker = jest.mocked(ImagePicker);
const sharing = jest.mocked(Sharing);
const scan = jest.mocked(scanFromURLAsync);
const mockedFiles = jest.mocked(files);

const GRANTED = { granted: true, canAskAgain: true, status: 'granted', expires: 'never' } as ImagePicker.PermissionResponse;
const UNDETERMINED = { granted: false, canAskAgain: true, status: 'undetermined', expires: 'never' } as ImagePicker.PermissionResponse;
const DENIED = { granted: false, canAskAgain: false, status: 'denied', expires: 'never' } as ImagePicker.PermissionResponse;

function pickedDocument(asset: Partial<DocumentPicker.DocumentPickerAsset>): DocumentPicker.DocumentPickerResult {
  return { canceled: false, assets: [{ name: 'fichier', uri: 'file:///x', lastModified: 0, ...asset }] };
}

function pickedImage(asset: Partial<ImagePicker.ImagePickerAsset>): ImagePicker.ImagePickerResult {
  return { canceled: false, assets: [{ uri: 'file:///x.jpg', width: 100, height: 100, ...asset }] };
}

const originalOS = Platform.OS;
function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFs.existing = new Set();
  mockFs.canPreview = true;
  mockFs.previewed = [];
  mockFs.deleted = [];
  mockErased.length = 0;
  setPlatform(originalOS);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  setPlatform(originalOS);
});

describe('detectFileKind (ré-export)', () => {
  it('reconnaît PDF, image et pkpass', () => {
    expect(detectFileKind('billet.pdf')).toBe('pdf');
    expect(detectFileKind('photo.HEIC')).toBe('image');
    expect(detectFileKind('pass.pkpass', 'application/octet-stream')).toBe('pkpass');
    expect(detectFileKind('notes.txt', 'text/plain')).toBeNull();
  });
});

describe('pickTicketDocument', () => {
  it('importe un PDF dans le dossier tickets et supprime la copie temporaire', async () => {
    const temporary = 'file:///var/mobile/Library/Caches/DocumentPicker/ABC.pdf';
    mockFs.existing.add(temporary);
    documentPicker.getDocumentAsync.mockResolvedValue(
      pickedDocument({ name: 'Billet Paris-Lyon.pdf', uri: temporary, mimeType: 'application/pdf', size: 120_000 }),
    );
    const result = await pickTicketDocument();
    expect(result).toEqual({
      status: 'ok',
      document: { file: 'tickets/uuid.pdf', fileKind: 'pdf', fileName: 'Billet Paris-Lyon.pdf', sizeBytes: 120_000 },
    });
    expect(mockedFiles.importFile).toHaveBeenCalledWith(temporary, 'tickets', { extension: 'pdf' });
    expect(mockFs.deleted).toEqual([temporary]);
  });

  it('laisse choisir tous les fichiers sur iOS pour que les .pkpass soient sélectionnables', async () => {
    documentPicker.getDocumentAsync.mockResolvedValue({ canceled: true, assets: null });
    await pickTicketDocument();
    expect(documentPicker.getDocumentAsync).toHaveBeenCalledWith(
      expect.objectContaining({ type: '*/*', copyToCacheDirectory: true, multiple: false }),
    );
  });

  it('accepte un .pkpass annoncé avec un type générique', async () => {
    documentPicker.getDocumentAsync.mockResolvedValue(
      pickedDocument({
        name: 'BoardingPass.pkpass',
        uri: 'file:///cache/DocumentPicker/1.pkpass',
        mimeType: 'application/octet-stream',
      }),
    );
    const result = await pickTicketDocument();
    expect(result).toEqual({
      status: 'ok',
      document: { file: 'tickets/uuid.pkpass', fileKind: 'pkpass', fileName: 'BoardingPass.pkpass', sizeBytes: 4321 },
    });
  });

  it('signale l’annulation', async () => {
    documentPicker.getDocumentAsync.mockResolvedValue({ canceled: true, assets: null });
    expect(await pickTicketDocument()).toEqual({ status: 'cancelled' });
  });

  it('refuse un type non géré sans rien importer', async () => {
    documentPicker.getDocumentAsync.mockResolvedValue(
      pickedDocument({ name: 'notes.docx', uri: 'file:///cache/DocumentPicker/2.docx', mimeType: 'application/msword' }),
    );
    expect(await pickTicketDocument()).toEqual({ status: 'error', message: 'unsupported_type' });
    expect(mockedFiles.importFile).not.toHaveBeenCalled();
  });

  it('renvoie un code d’erreur si la copie ou le sélecteur échoue', async () => {
    documentPicker.getDocumentAsync.mockResolvedValue(pickedDocument({ name: 'a.pdf', uri: 'file:///cache/a.pdf' }));
    mockedFiles.importFile.mockRejectedValueOnce(new Error('disque plein'));
    expect(await pickTicketDocument()).toEqual({ status: 'error', message: 'import_failed' });

    documentPicker.getDocumentAsync.mockRejectedValue(new Error('pas de contrôleur'));
    expect(await pickTicketDocument()).toEqual({ status: 'error', message: 'picker_failed' });
  });

  it('sur le web, filtre par types et garde l’URL blob telle quelle', async () => {
    setPlatform('web');
    documentPicker.getDocumentAsync.mockResolvedValue(
      pickedDocument({ name: 'billet.pdf', uri: 'blob:http://localhost:8081/1', mimeType: 'application/pdf', size: 10 }),
    );
    const result = await pickTicketDocument();
    expect(result.status).toBe('ok');
    const options = documentPicker.getDocumentAsync.mock.calls[0]?.[0];
    // Pas d'images : l'iPhone ouvre alors directement Fichiers.
    expect(options?.type).toEqual(['application/pdf', '.pdf', 'application/vnd.apple.pkpass', '.pkpass']);
    expect(mockFs.deleted).toEqual([]);
  });

  it('sur le web, les papiers d’identité ne proposent que des PDF', async () => {
    setPlatform('web');
    documentPicker.getDocumentAsync.mockResolvedValue({ canceled: true, assets: null });
    await pickTicketDocument('papers');
    expect(documentPicker.getDocumentAsync.mock.calls[0]?.[0]?.type).toEqual(['application/pdf', '.pdf']);
  });
});

describe('pickTicketImage', () => {
  it('prend une photo après avoir obtenu l’autorisation', async () => {
    imagePicker.getCameraPermissionsAsync.mockResolvedValue(UNDETERMINED);
    imagePicker.requestCameraPermissionsAsync.mockResolvedValue(GRANTED);
    imagePicker.launchCameraAsync.mockResolvedValue(
      pickedImage({ uri: 'file:///cache/ImagePicker/p1.jpg', fileName: null, mimeType: 'image/jpeg', fileSize: 900_000 }),
    );
    const result = await pickTicketImage('camera');
    expect(result).toEqual({
      status: 'ok',
      document: { file: 'tickets/uuid.jpg', fileKind: 'image', fileName: 'image.jpg', sizeBytes: 900_000 },
    });
    expect(imagePicker.launchCameraAsync).toHaveBeenCalledWith(
      expect.objectContaining({ mediaTypes: ['images'], allowsMultipleSelection: false }),
    );
  });

  it('signale le refus de la caméra sans ouvrir l’appareil photo', async () => {
    imagePicker.getCameraPermissionsAsync.mockResolvedValue(DENIED);
    expect(await pickTicketImage('camera')).toEqual({ status: 'denied', canAskAgain: false });
    expect(imagePicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
    expect(imagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('choisit dans la photothèque sans demander d’autorisation, extension réelle du fichier', async () => {
    imagePicker.launchImageLibraryAsync.mockResolvedValue(
      // photo HEIC ré-encodée en JPEG par le sélecteur
      pickedImage({ uri: 'file:///cache/ImagePicker/p2.jpg', fileName: 'IMG_0042.HEIC', mimeType: 'image/jpeg' }),
    );
    const result = await pickTicketImage('library');
    expect(result).toEqual({
      status: 'ok',
      document: { file: 'tickets/uuid.jpg', fileKind: 'image', fileName: 'IMG_0042.jpg', sizeBytes: 4321 },
    });
    expect(imagePicker.getCameraPermissionsAsync).not.toHaveBeenCalled();
  });

  it('signale l’annulation et les erreurs', async () => {
    imagePicker.launchImageLibraryAsync.mockResolvedValue({ canceled: true, assets: null });
    expect(await pickTicketImage('library')).toEqual({ status: 'cancelled' });
    imagePicker.launchImageLibraryAsync.mockRejectedValue(new Error('simulateur'));
    expect(await pickTicketImage('library')).toEqual({ status: 'error', message: 'picker_failed' });
  });

  it('sur le web, ouvre la prise de vue tout de suite (sans demande d’autorisation)', async () => {
    setPlatform('web');
    imagePicker.launchCameraAsync.mockResolvedValue({ canceled: true, assets: null });
    expect(await pickTicketImage('camera')).toEqual({ status: 'cancelled' });
    expect(imagePicker.getCameraPermissionsAsync).not.toHaveBeenCalled();
    expect(imagePicker.launchCameraAsync).toHaveBeenCalled();
  });
});

describe('scanBarcodeFromImage', () => {
  it('renvoie le premier code trouvé, format uniformisé', async () => {
    scan.mockResolvedValue([
      { type: 'qr', data: '' },
      { type: 'org.iso.Aztec', data: 'M1DUPONT/CLAIRE' },
    ] as Awaited<ReturnType<typeof scanFromURLAsync>>);
    expect(await scanBarcodeFromImage('tickets/a.jpg')).toEqual({ format: 'aztec', value: 'M1DUPONT/CLAIRE' });
    expect(scan).toHaveBeenCalledWith('file:///app/escale/tickets/a.jpg', expect.arrayContaining(['qr', 'aztec', 'pdf417', 'code128']));
  });

  it('renvoie null sans code, en cas d’erreur ou pour un fichier non image', async () => {
    scan.mockResolvedValue([]);
    expect(await scanBarcodeFromImage('tickets/a.jpg')).toBeNull();
    scan.mockRejectedValue(new Error('image illisible'));
    expect(await scanBarcodeFromImage('tickets/a.jpg')).toBeNull();
    scan.mockClear();
    expect(await scanBarcodeFromImage('tickets/a.pdf')).toBeNull();
    expect(await scanBarcodeFromImage('tickets/a.pkpass')).toBeNull();
    expect(await scanBarcodeFromImage('')).toBeNull();
    expect(scan).not.toHaveBeenCalled();
  });
});

describe('previewDocument', () => {
  it('ouvre l’aperçu système avec un titre lisible', async () => {
    mockFs.existing.add('file:///app/escale/tickets/a.pkpass');
    expect(await previewDocument('tickets/a.pkpass', 'Carte d’embarquement')).toBe(true);
    expect(mockFs.previewed).toEqual([
      {
        uri: 'file:///app/escale/tickets/a.pkpass',
        options: { mimeType: 'application/vnd.apple.pkpass', title: 'Carte d’embarquement' },
      },
    ]);
  });

  it('renvoie false si le fichier manque, n’est pas prévisualisable, ou sur le web', async () => {
    expect(await previewDocument('tickets/absent.pdf')).toBe(false);
    mockFs.existing.add('file:///app/escale/tickets/a.pdf');
    mockFs.canPreview = false;
    expect(await previewDocument('tickets/a.pdf')).toBe(false);
    mockFs.canPreview = true;
    setPlatform('web');
    expect(await previewDocument('tickets/a.pdf')).toBe(false);
    expect(mockFs.previewed).toEqual([]);
  });
});

describe('shareDocument', () => {
  it('partage une copie au nom lisible, avec le type Wallet pour un .pkpass sur iOS', async () => {
    sharing.isAvailableAsync.mockResolvedValue(true);
    expect(await shareDocument('tickets/a.pkpass', 'Vol AE 274')).toBe(true);
    expect(mockedFiles.copyToCache).toHaveBeenCalledWith('tickets/a.pkpass', 'Vol AE 274.pkpass');
    expect(sharing.shareAsync).toHaveBeenCalledWith('file:///cache/escale-partage/Vol AE 274.pkpass', {
      UTI: 'com.apple.pkpass',
    });
  });

  it('ne force aucun type pour une image sur iOS, et donne le type MIME sur Android', async () => {
    sharing.isAvailableAsync.mockResolvedValue(true);
    await shareDocument('tickets/a.jpg', 'IMG_0042.HEIC');
    expect(sharing.shareAsync).toHaveBeenLastCalledWith('file:///cache/escale-partage/IMG_0042.jpg', {});
    setPlatform('android');
    await shareDocument('tickets/a.pdf', 'Billet.pdf');
    expect(sharing.shareAsync).toHaveBeenLastCalledWith('file:///cache/escale-partage/Billet.pdf', {
      mimeType: 'application/pdf',
    });
  });

  it('billet en image : la copie perd sa position cachée avant de partir ; un PDF n’est pas touché', async () => {
    sharing.isAvailableAsync.mockResolvedValue(true);
    sharing.shareAsync.mockImplementationOnce(async () => {
      // Effacée AVANT l'ouverture de la feuille de partage.
      expect(mockErased).toEqual(['file:///cache/escale-partage/Billet.jpg']);
    });
    expect(await shareDocument('tickets/a.jpg', 'Billet.jpg')).toBe(true);
    await shareDocument('tickets/a.pdf', 'Billet.pdf');
    expect(mockErased).toHaveLength(1);
  });

  it('position impossible à effacer : rien ne part', async () => {
    sharing.isAvailableAsync.mockResolvedValue(true);
    sharing.shareAsync.mockClear();
    jest.mocked(eraseLocationInCopy).mockRejectedValueOnce(new Error('disque plein'));
    expect(await shareDocument('tickets/a.jpg', 'Billet.jpg')).toBe(false);
    expect(sharing.shareAsync).not.toHaveBeenCalled();
  });

  it('renvoie false quand le partage est indisponible, échoue, ou sur le web', async () => {
    sharing.isAvailableAsync.mockResolvedValue(false);
    expect(await shareDocument('tickets/a.pdf', 'Billet.pdf')).toBe(false);
    sharing.isAvailableAsync.mockResolvedValue(true);
    sharing.shareAsync.mockRejectedValueOnce(new Error('échec'));
    expect(await shareDocument('tickets/a.pdf', 'Billet.pdf')).toBe(false);
    setPlatform('web');
    sharing.shareAsync.mockClear();
    expect(await shareDocument('tickets/a.pdf', 'Billet.pdf')).toBe(false);
    expect(sharing.shareAsync).not.toHaveBeenCalled();
  });
});
