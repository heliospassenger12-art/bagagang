/**
 * Import et ouverture des documents de billets : PDF, images et passes
 * Wallet (.pkpass). Les fichiers choisis sont copiés dans le dossier
 * `tickets` de l'app (chemins relatifs, voir `files.ts`).
 *
 * Aucune fonction n'affiche d'interface ni ne lève d'erreur pour un cas
 * prévu (annulation, refus, plateforme non gérée) : l'écran lit `status`.
 */
import * as DocumentPicker from 'expo-document-picker';
import { File, type FilePreviewOptions } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import type { TicketBarcode, TicketFileKind } from '@/domain/types';
import { copyToCache, fileSize, importFile, uriFor } from '@/services/files';

import { readImageBarcodes } from './imageBarcode';
import { eraseLocationInCopy } from './locationFreeCopy';
import { readPdfBarcodes } from './pdfBarcode';
import {
  PDF_MIME,
  PKPASS_MIME,
  PKPASS_UTI,
  detectFileKind,
  displayFileName,
  mimeTypeForTicketFile,
  normalizeBarcodeFormat,
  shareFileName,
  ticketFileExtension,
} from './serviceHelpers';

export { detectFileKind } from './serviceHelpers';

export interface PickedDocument {
  /** Chemin relatif dans le dossier `tickets`. */
  file: string;
  fileKind: TicketFileKind;
  /** Nom d'origine du fichier, à afficher. */
  fileName: string;
  sizeBytes: number | null;
}

/**
 * Codes d'erreur de `DocumentResult` (`message`) :
 * - `unsupported_type` : le fichier choisi n'est ni un PDF, ni une image, ni un .pkpass
 * - `import_failed`    : la copie dans le dossier de l'app a échoué
 * - `picker_failed`    : le sélecteur système n'a pas pu s'ouvrir ou a échoué
 */
export type DocumentErrorCode = 'unsupported_type' | 'import_failed' | 'picker_failed';

export type DocumentResult =
  | { status: 'ok'; document: PickedDocument }
  | { status: 'cancelled' }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unavailable' }
  | { status: 'error'; message: string };

function failure(code: DocumentErrorCode, error?: unknown): DocumentResult {
  if (error !== undefined) console.warn(`[documents] ${code}`, error);
  return { status: 'error', message: code };
}

/**
 * Types proposés par le sélecteur de fichiers.
 * Sur iOS et Android on autorise tout (`*\/*`) puis on vérifie l'extension :
 * un filtre par type MIME grise souvent les .pkpass (annoncés en
 * `application/octet-stream` par beaucoup de fournisseurs de fichiers).
 */
// Navigateur : sans type image, l'iPhone ouvre directement Fichiers ; avec (`images`), il propose lui-même
// « Photothèque / Prendre une photo / Choisir le fichier » : un seul bouton suffit alors pour tout.
function pickerTypes(pdfOnly: boolean, images: boolean): string | string[] {
  if (Platform.OS === 'web' && images) return [PDF_MIME, '.pdf', 'image/*', PKPASS_MIME, '.pkpass'];
  if (Platform.OS === 'web') return pdfOnly ? [PDF_MIME, '.pdf'] : [PDF_MIME, '.pdf', PKPASS_MIME, '.pkpass'];
  return '*/*';
}

/** Copie temporaire d'un sélecteur système : `…/Caches/DocumentPicker/x.pdf`, `…/cache/ImagePicker/x.jpg`. */
const PICKER_TEMPORARY_FILE = /\/caches?\/(.*\/)?(DocumentPicker|ImagePicker)\/[^/]+$/i;

/** Supprime la copie temporaire laissée par le sélecteur (le fichier est déjà rangé dans l'app). */
function discardTemporaryCopy(uri: string): void {
  if (Platform.OS === 'web' || !PICKER_TEMPORARY_FILE.test(uri)) return;
  try {
    const temporary = new File(uri);
    if (temporary.exists) temporary.delete();
  } catch {
    // sans importance : iOS et Android vident le cache eux-mêmes
  }
}

/** Dossier où ranger le fichier choisi : billets, ou papiers d'identité (gardés sur le téléphone). */
export type DocumentFolder = 'tickets' | 'papers';

interface PickedSource {
  uri: string;
  name: string | null | undefined;
  mimeType: string | null | undefined;
  size: number | null | undefined;
  /** Nom de secours quand le système n'en donne pas. */
  fallbackBase: string;
}

/** Vérifie le type puis copie le fichier choisi dans le dossier `tickets` (ou `papers` : papiers d'identité). */
async function storePickedFile(source: PickedSource, folder: DocumentFolder): Promise<DocumentResult> {
  const fileKind =
    detectFileKind(source.name ?? '', source.mimeType) ?? detectFileKind(source.uri, source.mimeType);
  if (!fileKind) return failure('unsupported_type');

  const extension = ticketFileExtension(fileKind, source.uri, source.name, source.mimeType);
  let file: string;
  try {
    file = await importFile(source.uri, folder, { extension });
  } catch (error) {
    return failure('import_failed', error);
  }

  let sizeBytes: number | null = typeof source.size === 'number' && source.size > 0 ? source.size : null;
  if (sizeBytes === null) {
    try {
      sizeBytes = await fileSize(file);
    } catch {
      sizeBytes = null;
    }
  }
  discardTemporaryCopy(source.uri);

  return {
    status: 'ok',
    document: {
      file,
      fileKind,
      fileName: displayFileName(source.name, extension, source.fallbackBase),
      sizeBytes,
    },
  };
}

/** Ouvre le sélecteur de fichiers : PDF ou pass Wallet (.pkpass), et images (dans un navigateur : si `images`). */
export async function pickTicketDocument(folder: DocumentFolder = 'tickets', { images = false }: { images?: boolean } = {}): Promise<DocumentResult> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      // Papiers d'identité : PDF seulement (les photos passent par « Choisir une photo »).
      type: pickerTypes(folder === 'papers', images),
      copyToCacheDirectory: true,
      multiple: false,
      base64: false,
    });
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return { status: 'cancelled' };
    return await storePickedFile({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType,
      size: asset.size,
      fallbackBase: 'document',
    }, folder);
  } catch (error) {
    return failure('picker_failed', error);
  }
}

/** Choisit UNE image de billet dans la photothèque ou la prend avec l'appareil photo. */
export async function pickTicketImage(
  source: 'library' | 'camera',
  folder: DocumentFolder = 'tickets',
): Promise<DocumentResult> {
  try {
    // Navigateur : aucun `await` avant d'ouvrir la fenêtre (sinon elle est bloquée) ;
    // la prise de vue passe par le champ fichier, qui ouvre l'appareil photo sur un téléphone.
    if (source === 'camera' && Platform.OS !== 'web') {
      let permission = await ImagePicker.getCameraPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) {
        permission = await ImagePicker.requestCameraPermissionsAsync();
      }
      if (!permission.granted) return { status: 'denied', canAskAgain: permission.canAskAgain };
    }

    // Qualité 0,9 : image ré-encodée en JPEG (lisible partout), code-barres toujours net.
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      allowsEditing: false,
      allowsMultipleSelection: false,
      quality: 0.9,
      exif: false,
    };
    // La photothèque ne demande aucune autorisation (sélecteur système).
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return { status: 'cancelled' };

    return await storePickedFile({
      uri: asset.uri,
      name: asset.fileName,
      // Le sélecteur n'accepte que des images : type par défaut si le système n'en donne pas.
      mimeType: asset.mimeType ?? 'image/jpeg',
      size: asset.fileSize,
      fallbackBase: 'image',
    }, folder);
  } catch (error) {
    return failure('picker_failed', error);
  }
}

/** Plusieurs documents choisis d'un coup. */
export type DocumentsResult =
  | { status: 'ok'; documents: PickedDocument[]; /** Fichiers non gérés ou illisibles, laissés de côté. */ skipped: number }
  | { status: 'cancelled' }
  | { status: 'error'; message: DocumentErrorCode };

/** Au-delà, un téléphone peine à tout lire : on demande de s'y reprendre à deux fois. */
export const MAX_DOCUMENTS_AT_ONCE = 30;

async function storeAll(sources: readonly PickedSource[]): Promise<DocumentsResult> {
  const documents: PickedDocument[] = [];
  let skipped = Math.max(0, sources.length - MAX_DOCUMENTS_AT_ONCE);
  let issue: DocumentErrorCode = 'unsupported_type';
  for (const source of sources.slice(0, MAX_DOCUMENTS_AT_ONCE)) {
    const result = await storePickedFile(source, 'tickets');
    if (result.status === 'ok') documents.push(result.document);
    else {
      skipped += 1;
      if (result.status === 'error' && result.message === 'import_failed') issue = 'import_failed';
    }
  }
  return documents.length ? { status: 'ok', documents, skipped } : { status: 'error', message: issue };
}

/**
 * Choisit PLUSIEURS documents d'un coup : PDF, images, cartes Wallet. Dans un navigateur, l'iPhone propose
 * lui-même « Photothèque / Prendre une photo / Choisir le fichier », chacun à choix multiple.
 */
export async function pickDocuments(): Promise<DocumentsResult> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: pickerTypes(false, true),
      copyToCacheDirectory: true,
      multiple: true,
      base64: false,
    });
    if (result.canceled || !result.assets.length) return { status: 'cancelled' };
    return await storeAll(
      result.assets.map((asset) => ({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType, size: asset.size, fallbackBase: 'document' })),
    );
  } catch (error) {
    console.warn('[documents] picker_failed', error);
    return { status: 'error', message: 'picker_failed' };
  }
}

/** Choisit PLUSIEURS photos ou captures dans la photothèque (dans l'app ; le navigateur a `pickDocuments`). */
export async function pickImages(): Promise<DocumentsResult> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_DOCUMENTS_AT_ONCE,
      quality: 0.9,
      exif: false,
    });
    if (result.canceled || !result.assets.length) return { status: 'cancelled' };
    return await storeAll(
      result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.fileName,
        mimeType: asset.mimeType ?? 'image/jpeg',
        size: asset.fileSize,
        fallbackBase: 'image',
      })),
    );
  } catch (error) {
    console.warn('[documents] picker_failed', error);
    return { status: 'error', message: 'picker_failed' };
  }
}

/**
 * Cherche un code-barres dans une image de billet et renvoie le premier
 * trouvé, ou `null` (aucun code, fichier non image, plateforme non gérée).
 * Limite d'iOS : seuls les QR codes sont reconnus dans une image ; pour un
 * code Aztec ou PDF417, proposer le scan en direct avec la caméra.
 */
export async function scanBarcodeFromImage(relativePath: string, known?: 'pdf' | 'image'): Promise<TicketBarcode | null> {
  try {
    // Dans un navigateur, le fichier n'a pas de nom (adresse « blob: ») : l'appelant dit ce que c'est.
    const kind = known ?? detectFileKind(relativePath);
    if (kind === 'pkpass') return null;
    const uri = uriFor(relativePath);
    if (!uri) return null;
    // PDF : on cherche dans les images rangées dans le fichier (sur le site seulement).
    const results = kind === 'pdf' ? await readPdfBarcodes(uri) : await readImageBarcodes(uri);
    const found = results.find((result) => typeof result.data === 'string' && result.data.length > 0);
    if (!found) return null;
    return { format: normalizeBarcodeFormat(found.type), value: found.data };
  } catch {
    return null;
  }
}

/**
 * Ouvre l'aperçu système du document (Quick Look sur iOS : PDF, images, et
 * pass Wallet quand iOS sait l'afficher). Renvoie `false` si l'aperçu n'est
 * pas possible (web, fichier absent, type non géré) : proposer alors `shareDocument`.
 * `title` = titre affiché en haut de l'aperçu (sinon le nom technique du fichier).
 */
export async function previewDocument(relativePath: string, title?: string): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const uri = uriFor(relativePath);
    if (!uri) return false;
    const file = new File(uri);
    if (!file.exists) return false;
    // Le type MIME ne sert qu'à Android (choix de l'app qui ouvre le fichier).
    const mimeType = mimeTypeForTicketFile(detectFileKind(relativePath), relativePath);
    const options: FilePreviewOptions = {};
    if (mimeType) options.mimeType = mimeType;
    if (!(await file.canPreview(mimeType ? { mimeType } : undefined))) return false;
    if (title && title.trim().length > 0) options.title = title.trim();
    await file.preview(options);
    return true;
  } catch (error) {
    console.warn('[documents] aperçu impossible', error);
    return false;
  }
}

/**
 * Ouvre la feuille de partage (« Ouvrir avec… ») sur une copie du document
 * portant un nom lisible. Renvoie `true` quand la feuille a été affichée
 * (que l'utilisateur ait partagé ou refermé), `false` si le partage est impossible.
 */
export async function shareDocument(relativePath: string, fileName: string): Promise<boolean> {
  // Le web ne sait pas partager un fichier local.
  if (Platform.OS === 'web') return false;
  try {
    if (!(await Sharing.isAvailableAsync())) return false;
    const uri = await copyToCache(relativePath, shareFileName(fileName, relativePath));
    const kind = detectFileKind(relativePath);
    // Billet pris en photo : la position cachée (souvent la maison) ne part pas avec lui. Le code-barres ne change pas.
    if (kind === 'image') await eraseLocationInCopy(new File(uri));
    const options: Sharing.SharingOptions = {};
    if (Platform.OS === 'android') {
      const mimeType = mimeTypeForTicketFile(kind, relativePath);
      if (mimeType) options.mimeType = mimeType;
    } else if (kind === 'pkpass') {
      // iOS se fie à l'extension ; on précise le type pour que Wallet soit proposé.
      options.UTI = PKPASS_UTI;
    }
    await Sharing.shareAsync(uri, options);
    return true;
  } catch (error) {
    console.warn('[documents] partage impossible', error);
    return false;
  }
}
