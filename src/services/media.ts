/**
 * Import de photos et de vidéos (photothèque ou appareil photo) et
 * enregistrement dans l'app Photos du téléphone.
 *
 * Principes :
 * - chaque média choisi est COPIÉ dans le stockage de l'app (via files.ts) :
 *   plus rien ne dépend du fichier temporaire du sélecteur ;
 * - « compression intelligente » pour limiter la place prise (voir
 *   `planPhotoImport` dans mediaHelpers.ts et `VIDEO_EXPORT_PRESET` ci-dessous) ;
 * - aucune fonction n'affiche d'alerte ni ne lève d'erreur pour un cas prévu
 *   (refus de permission, annulation, navigateur) : elles renvoient un statut.
 */
import * as Device from 'expo-device';
import { File as FsFile } from 'expo-file-system';
import {
  ImageManipulator,
  SaveFormat,
  type ImageManipulatorContext,
  type ImageRef,
} from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import type { VideoPlayer, VideoThumbnail } from 'expo-video';
import { Platform } from 'react-native';

import { readJpegDates } from '@/domain/jpegExif';
import type { ISODateTime, MediaKind } from '@/domain/types';

import { deleteFile, fileSize, importFile, uriFor, type FileFolder } from './files';
import { shrinkPhoto } from './photoShrink';
import {
  MAX_PHOTO_EDGE,
  PHOTO_JPEG_QUALITY,
  THUMBNAIL_JPEG_QUALITY,
  THUMBNAIL_MAX_EDGE,
  assetKind,
  errorMessage,
  isDisposableTempUri,
  normalizeDurationMs,
  parseExifDate,
  planPhotoImport,
  resolveExtension,
  thumbnailTimeSeconds,
} from './mediaHelpers';

// ---------------------------------------------------------------------------
// Types publics
// ---------------------------------------------------------------------------

/** Un média copié dans l'app, prêt à être enregistré dans la table `media`. */
export interface ImportedMedia {
  kind: MediaKind;
  /** Chemin relatif du fichier (dossier `media` par défaut). */
  file: string;
  /** Miniature JPEG d'une vidéo (dossier `thumbnails`), sinon `null`. */
  thumbnailFile: string | null;
  width: number;
  height: number;
  durationMs: number | null;
  sizeBytes: number | null;
  takenAt: ISODateTime;
}

export type PickResult =
  | { status: 'ok'; items: ImportedMedia[] }
  | { status: 'cancelled' }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unavailable' }
  /** `message` est technique (journal), jamais à afficher tel quel. */
  | { status: 'error'; message: string };

export interface SaveResult {
  status: 'ok' | 'denied' | 'unavailable';
  saved: number;
  failed: number;
}

// ---------------------------------------------------------------------------
// Réglages
// ---------------------------------------------------------------------------

/**
 * Compression des vidéos (iOS uniquement).
 *
 * On ne peut pas ré-encoder une vidéo après coup dans Expo Go : c'est donc le
 * sélecteur lui-même qui l'exporte. `videoExportPreset: H264_1280x720` lui
 * demande une vidéo H.264 + son AAC limitée à 1280 × 720 (préréglage iOS
 * `AVAssetExportPreset1280x720`, le débit est choisi par iOS) : un .mp4 depuis
 * la photothèque, un .mov depuis l'appareil photo.
 * Pour des fichiers plus légers : `H264_960x540` ; pour une meilleure
 * qualité : `H264_1920x1080`.
 *
 * NB : l'option est marquée « deprecated » dans les types d'expo-image-picker
 * (sans remplaçant indiqué), mais le code natif du SDK 58 l'applique toujours
 * et c'est la SEULE option du sélecteur qui réduit réellement une vidéo de la
 * photothèque. À revoir à chaque montée de version d'Expo.
 * Sur Android et dans un navigateur, la vidéo d'origine est gardée telle quelle.
 */
const VIDEO_EXPORT_PRESET = ImagePicker.VideoExportPreset.H264_1280x720;

const THUMBNAIL_FOLDER: FileFolder = 'thumbnails';

// ---------------------------------------------------------------------------
// Petits utilitaires
// ---------------------------------------------------------------------------

interface Releasable {
  release(): void;
}

/** Libère la mémoire native d'une image ou d'un lecteur, sans jamais planter. */
function release(target: Releasable | null | undefined): void {
  try {
    target?.release();
  } catch {
    // déjà libéré : sans gravité
  }
}

/** Supprime un fichier temporaire du sélecteur ou de la retouche d'image. */
function discardTemp(uri: string | null | undefined): void {
  if (Platform.OS === 'web' || !uri || !isDisposableTempUri(uri)) return;
  try {
    const file = new FsFile(uri);
    if (file.exists) file.delete();
  } catch {
    // le cache est de toute façon nettoyé par le système
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type VideoModule = typeof import('expo-video');
type MediaLibraryModule = typeof import('expo-media-library');

/**
 * Chargement différé d'expo-video : le module n'est demandé que lorsqu'on
 * fabrique une miniature, et son absence ne peut pas empêcher l'app de démarrer.
 */
function loadVideoModule(): VideoModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- chargement différé volontaire
    return require('expo-video') as VideoModule;
  } catch {
    return null;
  }
}

/** Idem pour expo-media-library, dont l'accès est limité dans Expo Go. */
function loadMediaLibrary(): MediaLibraryModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- chargement différé volontaire
    return require('expo-media-library') as MediaLibraryModule;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Photos : réduction à 2048 px / conversion en JPEG
// ---------------------------------------------------------------------------

interface EncodedImage {
  uri: string;
  width: number;
  height: number;
}

/**
 * Ré-enregistre une photo en JPEG, plus grand côté limité à 2048 px.
 * La limite est appliquée dès le décodage (`maxWidth` / `maxHeight`) : la
 * photo en pleine taille n'est jamais chargée en mémoire. L'orientation EXIF
 * est appliquée par le module ; les autres données EXIF (dont le GPS) ne sont
 * pas recopiées dans le nouveau fichier.
 */
async function reencodePhoto(sourceUri: string): Promise<EncodedImage> {
  const context = ImageManipulator.manipulate(sourceUri, {
    maxWidth: MAX_PHOTO_EDGE,
    maxHeight: MAX_PHOTO_EDGE,
  });
  let image: ImageRef | null = null;
  try {
    image = await context.renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: PHOTO_JPEG_QUALITY });
    return { uri: saved.uri, width: saved.width, height: saved.height };
  } finally {
    release(image);
    release(context);
  }
}

async function importPhoto(
  asset: ImagePicker.ImagePickerAsset,
  folder: FileFolder,
): Promise<ImportedMedia> {
  const takenAt = (await webTakenAt(asset)) ?? takenAtOf(asset);
  let file: string | null = null;
  let width = asset.width;
  let height = asset.height;
  let reencoded = false;

  if (Platform.OS === 'web') {
    const shrunk = await shrinkPhoto(asset.uri, MAX_PHOTO_EDGE, PHOTO_JPEG_QUALITY);
    if (shrunk) {
      file = await importFile(shrunk.uri, folder, { extension: 'jpg' });
      // Gardée par le navigateur : la copie de travail ne sert plus.
      if (file !== shrunk.uri) URL.revokeObjectURL(shrunk.uri);
      return { kind: 'photo', file, thumbnailFile: null, width: shrunk.width, height: shrunk.height, durationMs: null, sizeBytes: shrunk.sizeBytes, takenAt };
    }
  }
  const plan = Platform.OS === 'web' ? null : planPhotoImport(asset);
  if (plan?.action === 'reencode') {
    let encoded: EncodedImage | null = null;
    try {
      encoded = await reencodePhoto(asset.uri);
      file = await importFile(encoded.uri, folder, { extension: 'jpg' });
      width = encoded.width || plan.expected?.width || width;
      height = encoded.height || plan.expected?.height || height;
      reencoded = true;
    } catch {
      // Retouche impossible (format exotique, mémoire) : on garde l'original.
      file = null;
    } finally {
      discardTemp(encoded?.uri);
    }
  }
  if (file === null) {
    file = await importFile(asset.uri, folder, { extension: resolveExtension(asset, 'photo') });
  }

  return {
    kind: 'photo',
    file,
    thumbnailFile: null,
    width,
    height,
    durationMs: null,
    sizeBytes: await sizeOf(file, reencoded ? null : asset.fileSize),
    takenAt,
  };
}

// ---------------------------------------------------------------------------
// Vidéos : copie + miniature
// ---------------------------------------------------------------------------

interface Thumbnail {
  file: string;
  width: number;
  height: number;
}

/**
 * Miniature JPEG d'une vidéo.
 * `expo-video-thumbnails` est déprécié au SDK 58 : on utilise son remplaçant
 * officiel, `player.generateThumbnailsAsync()` d'expo-video, puis
 * expo-image-manipulator pour écrire l'image obtenue dans un fichier JPEG.
 * Renvoie `null` si ce n'est pas possible (navigateur, vidéo illisible).
 */
async function createVideoThumbnail(videoUri: string, durationMs: number | null): Promise<Thumbnail | null> {
  if (Platform.OS === 'web') return null;
  const video = loadVideoModule();
  if (!video) return null;

  let player: VideoPlayer | null = null;
  let frames: VideoThumbnail[] = [];
  let context: ImageManipulatorContext | null = null;
  let image: ImageRef | null = null;
  let savedUri: string | null = null;
  try {
    player = video.createVideoPlayer(null);
    player.muted = true;
    await player.replaceAsync(videoUri);

    // La vidéo est attachée au lecteur un court instant après `replaceAsync` :
    // tant qu'elle ne l'est pas, la liste revient vide, donc on réessaie.
    let time = thumbnailTimeSeconds(durationMs);
    for (let attempt = 0; attempt < 6 && frames.length === 0; attempt += 1) {
      if (attempt > 0) await wait(150);
      try {
        frames = await player.generateThumbnailsAsync([time], {
          maxWidth: THUMBNAIL_MAX_EDGE,
          maxHeight: THUMBNAIL_MAX_EDGE,
        });
      } catch (error) {
        // Image illisible à cet instant : on retente une fois sur la toute première image.
        if (time === 0) throw error;
        time = 0;
      }
    }
    const frame = frames[0];
    if (!frame) return null;

    context = ImageManipulator.manipulate(frame);
    image = await context.renderAsync();
    const saved = await image.saveAsync({
      format: SaveFormat.JPEG,
      compress: THUMBNAIL_JPEG_QUALITY,
    });
    savedUri = saved.uri;
    const file = await importFile(saved.uri, THUMBNAIL_FOLDER, { extension: 'jpg' });
    return { file, width: saved.width, height: saved.height };
  } catch {
    return null;
  } finally {
    discardTemp(savedUri);
    release(image);
    release(context);
    frames.forEach(release);
    release(player);
  }
}

async function importVideo(
  asset: ImagePicker.ImagePickerAsset,
  folder: FileFolder,
): Promise<ImportedMedia> {
  const file = await importFile(asset.uri, folder, {
    extension: resolveExtension(asset, 'video'),
  });
  const durationMs = normalizeDurationMs(asset.duration, Platform.OS === 'web');
  const thumbnail = await createVideoThumbnail(uriFor(file) ?? asset.uri, durationMs);

  // Si le sélecteur n'a pas su lire la taille, celle de la miniature donne au
  // moins les bonnes proportions pour l'affichage.
  const sizeKnown = asset.width > 0 && asset.height > 0;
  return {
    kind: 'video',
    file,
    thumbnailFile: thumbnail?.file ?? null,
    width: sizeKnown ? asset.width : (thumbnail?.width ?? 0),
    height: sizeKnown ? asset.height : (thumbnail?.height ?? 0),
    durationMs,
    sizeBytes: await sizeOf(file, asset.fileSize),
    takenAt: takenAtOf(asset),
  };
}

// ---------------------------------------------------------------------------
// Import commun
// ---------------------------------------------------------------------------

/** Les dates sont au début du fichier : inutile de le lire en entier. */
const EXIF_HEAD_BYTES = 256 * 1024;

/** Site : le sélecteur ne donne pas la date de prise de vue, on la lit dans la photo avant de la réduire. */
async function webTakenAt(asset: ImagePicker.ImagePickerAsset): Promise<ISODateTime | null> {
  if (Platform.OS !== 'web' || !asset.file) return null;
  try {
    return parseExifDate(readJpegDates(new Uint8Array(await asset.file.slice(0, EXIF_HEAD_BYTES).arrayBuffer())));
  } catch {
    return null;
  }
}

/** Date de prise de vue : EXIF, sinon date du fichier (navigateur), sinon maintenant. */
function takenAtOf(asset: ImagePicker.ImagePickerAsset): ISODateTime {
  const fromExif = parseExifDate(asset.exif);
  if (fromExif) return fromExif;
  const lastModified = asset.file?.lastModified;
  if (typeof lastModified === 'number' && lastModified > 0) {
    return new Date(lastModified).toISOString();
  }
  return new Date().toISOString();
}

async function sizeOf(file: string, fallback: number | null | undefined): Promise<number | null> {
  try {
    const size = await fileSize(file);
    if (typeof size === 'number' && size > 0) return size;
  } catch {
    // on se rabat sur la taille annoncée par le sélecteur
  }
  return typeof fallback === 'number' && fallback > 0 ? fallback : null;
}

async function importAssets(
  assets: ImagePicker.ImagePickerAsset[],
  folder: FileFolder,
): Promise<PickResult> {
  const items: ImportedMedia[] = [];
  let lastError = 'import-failed';
  // L'un après l'autre : décoder plusieurs grandes photos à la fois sature la mémoire.
  for (const asset of assets) {
    try {
      const kind = assetKind(asset);
      if (kind === 'photo') items.push(await importPhoto(asset, folder));
      else if (kind === 'video') items.push(await importVideo(asset, folder));
      else lastError = 'unsupported-type';
    } catch (error) {
      lastError = errorMessage(error, 'import-failed');
    } finally {
      discardTemp(asset.uri);
    }
  }
  if (items.length === 0) return { status: 'error', message: lastError };
  return { status: 'ok', items };
}

// ---------------------------------------------------------------------------
// API publique : choisir / prendre
// ---------------------------------------------------------------------------

/**
 * Ouvre la photothèque du téléphone et copie les médias choisis dans l'app.
 *
 * Aucune permission n'est demandée : sur iOS le sélecteur système tourne en
 * dehors de l'app et ne lui donne que les éléments choisis.
 * Par défaut : photos ET vidéos, sélection multiple sans limite, dossier `media`.
 * Si certains éléments échouent, ils sont simplement absents de `items`.
 */
export async function pickFromLibrary(options?: {
  allowVideos?: boolean;
  multiple?: boolean;
  limit?: number;
  folder?: FileFolder;
}): Promise<PickResult> {
  const allowVideos = options?.allowVideos ?? true;
  const multiple = options?.multiple ?? true;
  const limit = Math.max(0, Math.floor(options?.limit ?? 0));
  const folder = options?.folder ?? 'media';

  try {
    // IMPORTANT (navigateur) : aucun `await` avant cet appel, sinon le
    // navigateur bloque l'ouverture de la fenêtre de choix de fichiers.
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: allowVideos ? ['images', 'videos'] : ['images'],
      allowsMultipleSelection: multiple,
      ...(multiple ? { selectionLimit: limit, orderedSelection: true } : null),
      allowsEditing: false,
      // Pas de recompression par le sélecteur : on reçoit l'original et on
      // décide nous-mêmes (voir `planPhotoImport`).
      quality: 1,
      exif: true,
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Current,
      videoExportPreset: VIDEO_EXPORT_PRESET,
    });
    if (result.canceled) return { status: 'cancelled' };
    const assets = result.assets ?? [];
    if (assets.length === 0) return { status: 'cancelled' };
    const maxCount = multiple ? limit : 1;
    return await importAssets(maxCount > 0 ? assets.slice(0, maxCount) : assets, folder);
  } catch (error) {
    return { status: 'error', message: errorMessage(error, 'picker-failed') };
  }
}

/**
 * Ouvre l'appareil photo du système (photo par défaut, ou vidéo) et copie le
 * résultat dans l'app. Demande la permission « Appareil photo » si besoin.
 * Sur le simulateur iOS : indisponible (pas de caméra). Dans un navigateur : champ fichier « appareil photo ».
 */
export async function captureWithCamera(options?: {
  mode?: 'photo' | 'video';
  folder?: FileFolder;
}): Promise<PickResult> {
  const mode = options?.mode ?? 'photo';
  const folder = options?.folder ?? 'media';

  // Ouvrir la caméra sur le simulateur iOS fait planter l'app.
  if (Platform.OS === 'ios' && !Device.isDevice) return { status: 'unavailable' };

  try {
    // Navigateur : pas d'`await` avant d'ouvrir (sinon bloqué) ; le champ fichier
    // ouvre l'appareil photo sur un téléphone.
    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        return { status: 'denied', canAskAgain: permission.canAskAgain };
      }
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: mode === 'video' ? ['videos'] : ['images'],
      allowsEditing: false,
      quality: 1,
      exif: true,
      videoExportPreset: VIDEO_EXPORT_PRESET,
    });
    if (result.canceled) return { status: 'cancelled' };
    const assets = result.assets ?? [];
    if (assets.length === 0) return { status: 'cancelled' };
    return await importAssets(assets.slice(0, 1), folder);
  } catch (error) {
    return { status: 'error', message: errorMessage(error, 'camera-failed') };
  }
}

// ---------------------------------------------------------------------------
// API publique : enregistrer dans Photos
// ---------------------------------------------------------------------------

async function saveResolvedUris(
  uris: (string | null)[],
  onProgress?: (done: number, total: number) => void,
): Promise<SaveResult> {
  const total = uris.length;
  if (Platform.OS === 'web') return { status: 'unavailable', saved: 0, failed: total };
  const library = loadMediaLibrary();
  if (!library) return { status: 'unavailable', saved: 0, failed: total };
  if (total === 0) return { status: 'ok', saved: 0, failed: 0 };

  // Permission « ajout seulement » : l'app ne peut PAS lire la photothèque.
  let granted = false;
  let permissionFailed = false;
  try {
    const permission = await library.requestPermissionsAsync(true);
    granted = permission.granted;
  } catch {
    // Expo Go sur Android refuse certaines demandes de permission.
    permissionFailed = true;
  }
  const refusal: SaveResult['status'] = permissionFailed ? 'unavailable' : 'denied';
  // Sur iOS rien n'est possible sans permission. Sur Android récent, l'ajout
  // d'un fichier ne demande aucune permission : on tente quand même.
  if (!granted && Platform.OS !== 'android') {
    return { status: refusal, saved: 0, failed: total };
  }

  let saved = 0;
  let failed = 0;
  for (const uri of uris) {
    try {
      if (!uri) throw new Error('file-missing');
      await library.Asset.create(uri);
      saved += 1;
    } catch {
      failed += 1;
    }
    try {
      onProgress?.(saved + failed, total);
    } catch {
      // une erreur d'affichage ne doit pas interrompre l'enregistrement
    }
  }
  if (!granted && saved === 0) return { status: refusal, saved, failed };
  return { status: 'ok', saved, failed };
}

/**
 * Enregistre des fichiers (URI absolues `file://`, par ex. ceux de
 * `prepareForShare`) dans l'app Photos. Un par un, avec progression.
 * `status: 'ok'` peut s'accompagner de `failed > 0` (échecs partiels).
 */
export async function saveUrisToPhotoLibrary(
  uris: string[],
  onProgress?: (done: number, total: number) => void,
): Promise<SaveResult> {
  return saveResolvedUris(uris, onProgress);
}

/** Enregistre des médias de l'app (chemins RELATIFS de la base) dans l'app Photos. */
export async function saveToPhotoLibrary(
  relativePaths: string[],
  onProgress?: (done: number, total: number) => void,
): Promise<SaveResult> {
  const uris = relativePaths.map((path) => {
    try {
      return uriFor(path);
    } catch {
      return null;
    }
  });
  return saveResolvedUris(uris, onProgress);
}

// ---------------------------------------------------------------------------
// API publique : supprimer
// ---------------------------------------------------------------------------

/** Supprime les fichiers d'un média importé (le fichier et sa miniature). */
export async function deleteImportedMedia(item: {
  file: string;
  thumbnailFile: string | null;
}): Promise<void> {
  for (const path of [item.file, item.thumbnailFile]) {
    try {
      await deleteFile(path);
    } catch {
      // fichier déjà absent : rien à faire
    }
  }
}
