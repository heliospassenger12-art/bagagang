/**
 * Calculs PURS utilisés par l'import de médias (media.ts) et le partage
 * (share.ts) : tailles, extensions, types MIME, noms de fichiers, recadrage.
 *
 * Aucun module natif ici : tout est testé dans mediaHelpers.test.ts.
 */
import { computeCenterCrop, type CropRect, type SocialFormat } from '@/domain/social';
import type { ISODateTime, MediaKind } from '@/domain/types';

// ---------------------------------------------------------------------------
// Réglages de la « compression intelligente »
// ---------------------------------------------------------------------------

/** Plus grand côté conservé pour une photo importée, en pixels. */
export const MAX_PHOTO_EDGE = 2048;
/** Qualité JPEG des photos réduites ou converties (0 à 1). */
export const PHOTO_JPEG_QUALITY = 0.82;
/** Plus grand côté d'une miniature de vidéo, en pixels. */
export const THUMBNAIL_MAX_EDGE = 640;
/** Qualité JPEG des miniatures de vidéo. */
export const THUMBNAIL_JPEG_QUALITY = 0.7;
/** Qualité JPEG des photos recadrées pour les réseaux sociaux. */
export const SHARE_JPEG_QUALITY = 0.9;
/** Préfixe des fichiers préparés pour le partage : `bagagang-1.jpg`. */
export const SHARE_FILE_PREFIX = 'bagagang';

export interface Size {
  width: number;
  height: number;
}

// ---------------------------------------------------------------------------
// Tailles
// ---------------------------------------------------------------------------

export interface FittedSize extends Size {
  /** `true` si l'image dépassait la limite et doit être réduite. */
  resized: boolean;
}

/**
 * Taille d'une image une fois son plus grand côté ramené à `maxEdge`
 * (proportions conservées, jamais d'agrandissement).
 * Ex. 4032 × 3024 → 2048 × 1536. Une taille inconnue (0) est renvoyée telle quelle.
 */
export function fitWithinLongEdge(
  width: number,
  height: number,
  maxEdge: number = MAX_PHOTO_EDGE,
): FittedSize {
  const w = Number.isFinite(width) ? Math.max(0, Math.round(width)) : 0;
  const h = Number.isFinite(height) ? Math.max(0, Math.round(height)) : 0;
  if (w === 0 || h === 0 || !Number.isFinite(maxEdge) || maxEdge <= 0) {
    return { width: w, height: h, resized: false };
  }
  const longEdge = Math.max(w, h);
  if (longEdge <= maxEdge) return { width: w, height: h, resized: false };
  const scale = maxEdge / longEdge;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
    resized: true,
  };
}

// ---------------------------------------------------------------------------
// Extensions et types MIME
// ---------------------------------------------------------------------------

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
  avif: 'image/avif',
  bmp: 'image/bmp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  dng: 'image/x-adobe-dng',
  mp4: 'video/mp4',
  m4v: 'video/x-m4v',
  mov: 'video/quicktime',
  webm: 'video/webm',
  '3gp': 'video/3gpp',
  mkv: 'video/x-matroska',
  avi: 'video/x-msvideo',
};

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/pjpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/heic-sequence': 'heic',
  'image/heif-sequence': 'heif',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
  'image/tiff': 'tiff',
  'image/x-adobe-dng': 'dng',
  'video/mp4': 'mp4',
  'video/x-m4v': 'm4v',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/3gpp': '3gp',
  'video/x-matroska': 'mkv',
  'video/x-msvideo': 'avi',
};

/** Formats d'image que tous les réseaux et messageries acceptent tels quels. */
const SHAREABLE_PHOTO_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif']);

/** Met une extension au propre : sans point, en minuscules (`.JPG` → `jpg`). */
export function normalizeExtension(extension: string | null | undefined): string | null {
  if (!extension) return null;
  const clean = extension.trim().replace(/^\.+/, '').toLowerCase();
  return /^[a-z0-9]{1,5}$/.test(clean) ? clean : null;
}

/**
 * Extension d'un nom de fichier ou d'une URI, sans point et en minuscules.
 * Renvoie `null` s'il n'y en a pas (ex. `blob:…`). Une URI `data:` donne
 * l'extension de son type MIME.
 */
export function extensionFromName(uriOrName: string | null | undefined): string | null {
  if (!uriOrName) return null;
  const value = uriOrName.trim();
  if (/^data:/i.test(value)) {
    const mime = /^data:([^;,]+)/i.exec(value)?.[1];
    return extensionFromMime(mime);
  }
  if (/^blob:/i.test(value)) return null;
  // On retire ce qui suit `?` ou `#`, puis on garde le dernier segment du chemin.
  const path = value.split(/[?#]/)[0];
  const lastSegment = path.substring(path.lastIndexOf('/') + 1);
  const dot = lastSegment.lastIndexOf('.');
  if (dot <= 0) return null;
  return normalizeExtension(lastSegment.substring(dot + 1));
}

/** Type MIME d'une extension connue (`jpg` → `image/jpeg`), sinon `null`. */
export function mimeFromExtension(extension: string | null | undefined): string | null {
  const clean = normalizeExtension(extension);
  return clean ? (MIME_BY_EXTENSION[clean] ?? null) : null;
}

/** Extension d'un type MIME connu (`video/quicktime` → `mov`), sinon `null`. */
export function extensionFromMime(mimeType: string | null | undefined): string | null {
  if (!mimeType) return null;
  const clean = mimeType.split(';')[0].trim().toLowerCase();
  return EXTENSION_BY_MIME[clean] ?? null;
}

export interface FileHints {
  uri?: string | null;
  fileName?: string | null;
  mimeType?: string | null;
}

/**
 * Meilleure extension connue pour un fichier : celle de l'URI (le fichier
 * réel), sinon celle du type MIME, sinon celle du nom d'origine, sinon une
 * valeur par défaut selon le type de média (`jpg` ou `mp4`).
 */
export function resolveExtension(hints: FileHints, kind: MediaKind): string {
  const candidates = [
    extensionFromName(hints.uri),
    extensionFromMime(hints.mimeType),
    extensionFromName(hints.fileName),
  ];
  for (const candidate of candidates) {
    if (candidate && MIME_BY_EXTENSION[candidate]) return candidate;
  }
  return kind === 'video' ? 'mp4' : 'jpg';
}

/** Type MIME d'un fichier, avec repli sur `image/jpeg` ou `video/mp4`. */
export function resolveMimeType(hints: FileHints, kind: MediaKind): string {
  return mimeFromExtension(resolveExtension(hints, kind)) ?? (kind === 'video' ? 'video/mp4' : 'image/jpeg');
}

/** Photo ou vidéo ? `null` si le sélecteur a renvoyé autre chose. */
export function assetKind(asset: FileHints & { type?: string | null }): MediaKind | null {
  if (asset.type === 'image' || asset.type === 'livePhoto') return 'photo';
  if (asset.type === 'video' || asset.type === 'pairedVideo') return 'video';
  const mime =
    asset.mimeType?.trim().toLowerCase() ||
    mimeFromExtension(extensionFromName(asset.uri)) ||
    mimeFromExtension(extensionFromName(asset.fileName));
  if (mime?.startsWith('image/')) return 'photo';
  if (mime?.startsWith('video/')) return 'video';
  return null;
}

// ---------------------------------------------------------------------------
// Décision de compression d'une photo
// ---------------------------------------------------------------------------

export type PhotoImportPlan =
  /** La photo est copiée telle quelle. */
  | { action: 'keep'; extension: string }
  /**
   * La photo est ré-enregistrée en JPEG, plus grand côté limité à `maxEdge`.
   * `expected` = taille attendue quand elle est calculable.
   */
  | {
      action: 'reencode';
      reason: 'too-large' | 'format' | 'unknown-size';
      maxEdge: number;
      expected: Size | null;
    };

/**
 * Règle de « compression intelligente » :
 * - plus grand côté > 2048 px → réduite à 2048 px en JPEG ;
 * - format peu répandu (HEIC, HEIF, AVIF, WebP, TIFF, RAW…) → convertie en JPEG ;
 * - taille inconnue → ré-enregistrée par sécurité (cela borne aussi la taille) ;
 * - sinon (JPEG, PNG ou GIF de taille raisonnable) → gardée telle quelle.
 */
export function planPhotoImport(
  asset: FileHints & Size,
  maxEdge: number = MAX_PHOTO_EDGE,
): PhotoImportPlan {
  const extension = resolveExtension(asset, 'photo');
  const fitted = fitWithinLongEdge(asset.width, asset.height, maxEdge);
  if (fitted.width === 0 || fitted.height === 0) {
    return { action: 'reencode', reason: 'unknown-size', maxEdge, expected: null };
  }
  const expected: Size = { width: fitted.width, height: fitted.height };
  if (fitted.resized) return { action: 'reencode', reason: 'too-large', maxEdge, expected };
  if (!SHAREABLE_PHOTO_EXTENSIONS.has(extension)) {
    return { action: 'reencode', reason: 'format', maxEdge, expected };
  }
  return { action: 'keep', extension };
}

// ---------------------------------------------------------------------------
// Date de prise de vue, durée, miniature
// ---------------------------------------------------------------------------

function exifString(exif: Record<string, unknown>, key: string): string | null {
  const value = exif[key];
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/**
 * Date de prise de vue lue dans les données EXIF (`2027:05:12 18:03:22`).
 * Avec `OffsetTimeOriginal` (`+02:00`) l'instant est exact ; sans décalage,
 * l'heure est interprétée dans le fuseau du téléphone. `null` si absente ou invalide.
 */
export function parseExifDate(exif: Record<string, unknown> | null | undefined): ISODateTime | null {
  if (!exif || typeof exif !== 'object') return null;
  const sources: [dateKey: string, offsetKey: string][] = [
    ['DateTimeOriginal', 'OffsetTimeOriginal'],
    ['DateTimeDigitized', 'OffsetTimeDigitized'],
    ['DateTime', 'OffsetTime'],
  ];
  for (const [dateKey, offsetKey] of sources) {
    const raw = exifString(exif, dateKey);
    if (!raw) continue;
    const match = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(raw);
    if (!match) continue;
    const [year, month, day, hour, minute, second] = match.slice(1).map(Number);
    if (year < 1970 || month < 1 || month > 12 || day < 1 || day > 31) continue;
    if (hour > 23 || minute > 59 || second > 59) continue;

    const offset = /^([+-])(\d{2}):?(\d{2})$/.exec(exifString(exif, offsetKey) ?? '');
    let time: number;
    if (offset) {
      const sign = offset[1] === '-' ? -1 : 1;
      const offsetMinutes = sign * (Number(offset[2]) * 60 + Number(offset[3]));
      time = Date.UTC(year, month - 1, day, hour, minute, second) - offsetMinutes * 60_000;
    } else {
      time = new Date(year, month - 1, day, hour, minute, second).getTime();
    }
    if (Number.isFinite(time)) return new Date(time).toISOString();
  }
  return null;
}

/**
 * Durée d'une vidéo en millisecondes entières.
 * Le sélecteur renvoie des millisecondes sur iOS/Android mais des SECONDES
 * dans un navigateur (`inSeconds = true`).
 */
export function normalizeDurationMs(
  duration: number | null | undefined,
  inSeconds = false,
): number | null {
  if (typeof duration !== 'number' || !Number.isFinite(duration) || duration <= 0) return null;
  return Math.round(inSeconds ? duration * 1000 : duration);
}

/**
 * Instant (en secondes) où l'on prend l'image de la miniature : 1 s après le
 * début (les toutes premières images sont souvent noires), ou le milieu pour
 * une vidéo de moins de 2 s. Toujours strictement avant la fin.
 */
export function thumbnailTimeSeconds(durationMs: number | null | undefined): number {
  if (typeof durationMs !== 'number' || !Number.isFinite(durationMs) || durationMs <= 0) return 0;
  return Math.floor(Math.min(1000, durationMs / 2)) / 1000;
}

// ---------------------------------------------------------------------------
// Partage : noms de fichiers, recadrage, options de la feuille de partage
// ---------------------------------------------------------------------------

/**
 * Nom lisible d'un fichier préparé pour le partage.
 * `index` commence à 0 : `shareFileName(0, 'jpg')` → `bagagang-1.jpg`.
 */
export function shareFileName(
  index: number,
  extension: string,
  prefix: string = SHARE_FILE_PREFIX,
): string {
  const position = Number.isFinite(index) ? Math.max(0, Math.floor(index)) + 1 : 1;
  const clean = normalizeExtension(extension) ?? 'jpg';
  return `${prefix}-${position}.${clean === 'jpeg' ? 'jpg' : clean}`;
}

export interface ShareCropPlan {
  /** Rectangle à découper dans la photo d'origine. */
  crop: CropRect;
  /** Taille finale du fichier. */
  output: Size;
  /** `false` si le rectangle découpé a déjà la taille finale. */
  needsResize: boolean;
}

/**
 * Recadrage centré d'une photo pour un format social, puis mise à la taille
 * du format (ex. 1080 × 1350). On n'agrandit jamais : une photo trop petite
 * garde la taille du rectangle découpé (le bon ratio suffit aux réseaux).
 * Renvoie `null` pour le format « original » ou si la taille est inconnue.
 */
export function planShareCrop(
  srcWidth: number,
  srcHeight: number,
  format: Pick<SocialFormat, 'ratio' | 'width' | 'height'>,
): ShareCropPlan | null {
  const { ratio } = format;
  if (ratio === null || !Number.isFinite(ratio) || ratio <= 0) return null;
  if (!Number.isFinite(srcWidth) || !Number.isFinite(srcHeight)) return null;
  if (srcWidth < 1 || srcHeight < 1) return null;

  const crop = computeCenterCrop(srcWidth, srcHeight, ratio);
  const targetWidth = format.width ?? crop.width;
  const targetHeight = format.height ?? Math.max(1, Math.round(targetWidth / ratio));
  if (crop.width > targetWidth) {
    return { crop, output: { width: targetWidth, height: targetHeight }, needsResize: true };
  }
  return { crop, output: { width: crop.width, height: crop.height }, needsResize: false };
}

export interface NativeShareOptions {
  mimeType?: string;
  dialogTitle?: string;
}

/**
 * Options passées à expo-sharing.
 * Sur iOS, déclarer un type MIME fait AJOUTER l'extension « officielle » au nom
 * du fichier (`bagagang-1.jpg` deviendrait `bagagang-1.jpg.jpeg`) : on ne le
 * déclare donc que si l'extension du fichier n'est pas reconnue. Sur Android,
 * le type MIME est toujours utile (il choisit les apps proposées).
 */
export function sharingOptionsFor(
  platform: string,
  uri: string,
  mimeType: string,
  dialogTitle?: string,
): NativeShareOptions {
  const options: NativeShareOptions = {};
  const extensionIsKnown = mimeFromExtension(extensionFromName(uri)) !== null;
  if (mimeType && (platform !== 'ios' || !extensionIsKnown)) options.mimeType = mimeType;
  if (dialogTitle) options.dialogTitle = dialogTitle;
  return options;
}

/**
 * `true` pour un fichier temporaire créé par le sélecteur de photos ou par le
 * module de retouche d'image (dans le cache de l'app) : on peut le supprimer
 * sans risque une fois copié. Tout autre fichier est laissé intact.
 */
export function isDisposableTempUri(uri: string | null | undefined): boolean {
  if (!uri || !/^file:\/\//i.test(uri)) return false;
  return /\/(ImagePicker|ImageManipulator)\/[^/]+$/.test(uri.split(/[?#]/)[0]);
}

/** Message technique d'une erreur (pour les journaux, jamais affiché tel quel). */
export function errorMessage(error: unknown, fallback = 'unknown'): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return fallback;
}
