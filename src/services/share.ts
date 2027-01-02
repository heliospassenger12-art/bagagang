/**
 * Partage d'un média vers les autres apps (Instagram, TikTok, Messages…).
 *
 * Déroulé prévu côté écran :
 * 1. `prepareForShare` fabrique un fichier propre dans le cache (recadré au
 *    format choisi pour les photos, nom lisible `bagagang-1.jpg`), SANS la
 *    position cachée (adresse de la maison, de l'hôtel…) ;
 * 2. `copyCaption` copie la légende dans le presse-papiers : la plupart des
 *    réseaux IGNORENT le texte envoyé avec un fichier ;
 * 3. `shareFile` ouvre la feuille de partage du système, UN fichier par appel
 *    (limite d'expo-sharing). Pour un carrousel : partager les fichiers l'un
 *    après l'autre, ou les enregistrer dans Photos (`saveUrisToPhotoLibrary`
 *    de media.ts) puis les choisir depuis Instagram.
 */
import * as Clipboard from 'expo-clipboard';
import { Directory, File as FsFile, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { eraseHiddenLocation } from '@/domain/hiddenLocation';
import { getSocialFormat, type SocialFormatId } from '@/domain/social';
import type { MediaKind } from '@/domain/types';

import { localUri } from './files';
import { eraseLocationInCopy } from './locationFreeCopy';
import {
  SHARE_JPEG_QUALITY,
  errorMessage,
  extensionFromMime,
  extensionFromName,
  planShareCrop,
  resolveExtension,
  resolveMimeType,
  shareFileName,
  sharingOptionsFor,
} from './mediaHelpers';

// ---------------------------------------------------------------------------
// Types publics
// ---------------------------------------------------------------------------

/**
 * `shared` = la feuille de partage s'est ouverte puis refermée. iOS ne dit
 * pas si l'utilisateur a réellement publié ou s'il a annulé.
 */
export type ShareOutcome =
  | { status: 'shared' }
  | { status: 'unavailable' }
  /** `message` est technique (journal), jamais à afficher tel quel. */
  | { status: 'error'; message: string };

export interface PreparedShare {
  /** URI absolue du fichier prêt à partager (dans le cache de l'app). */
  uri: string;
  mimeType: string;
  kind: MediaKind;
  /** `true` si la photo a été recadrée au format demandé. */
  cropped: boolean;
  /** Nom lisible, ex. `bagagang-1.jpg`. */
  fileName: string;
}

// ---------------------------------------------------------------------------
// Dossier de travail dans le cache
// ---------------------------------------------------------------------------

/**
 * Dossier du cache qui contient tous les fichiers préparés ici.
 * Il est rangé DANS le dossier de partage de files.ts (`escale-partage`) pour
 * être vidé lui aussi par `deleteAllFiles()` lors d'une réinitialisation.
 */
const SHARE_DIRECTORY = ['escale-partage', 'reseaux'] as const;

let slotCounter = 0;
/** Adresses `blob:` créées dans un navigateur, à libérer dans `clearShareCache`. */
const webObjectUrls = new Set<string>();

/**
 * Chaque fichier préparé reçoit son propre sous-dossier : le nom reste propre
 * (`bagagang-1.jpg`) et l'adresse est unique, donc aucun aperçu périmé n'est
 * affiché quand on prépare deux fois le même numéro.
 */
function newSlot(): Directory {
  slotCounter += 1;
  const slot = new Directory(
    Paths.cache,
    ...SHARE_DIRECTORY,
    `${Date.now().toString(36)}-${slotCounter}`,
  );
  slot.create({ intermediates: true, idempotent: true });
  return slot;
}

interface Releasable {
  release(): void;
}

function release(target: Releasable | null | undefined): void {
  try {
    target?.release();
  } catch {
    // déjà libéré : sans gravité
  }
}

// ---------------------------------------------------------------------------
// Préparation
// ---------------------------------------------------------------------------

/** Recadre une photo au format demandé et l'écrit en JPEG. `null` si rien à recadrer. */
async function cropPhoto(
  sourceUri: string,
  storedSize: { width: number; height: number },
  formatId: SocialFormatId,
  index: number,
): Promise<PreparedShare | null> {
  const format = getSocialFormat(formatId);
  const context = ImageManipulator.manipulate(sourceUri);
  let original: ImageRef | null = null;
  let rendered: ImageRef | null = null;
  try {
    // On lit la taille RÉELLE du fichier (orientation appliquée) plutôt que
    // celle de la base : un rectangle qui dépasse ferait échouer le recadrage.
    original = await context.renderAsync();
    const plan = planShareCrop(
      original.width || storedSize.width,
      original.height || storedSize.height,
      format,
    );
    if (!plan) return null;

    context.crop(plan.crop);
    if (plan.needsResize) context.resize(plan.output);
    rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: SHARE_JPEG_QUALITY,
    });

    const fileName = shareFileName(index, 'jpg');
    let uri = saved.uri;
    if (Platform.OS === 'web') {
      if (uri.startsWith('blob:')) webObjectUrls.add(uri);
    } else {
      const destination = new FsFile(newSlot(), fileName);
      await new FsFile(saved.uri).move(destination);
      uri = destination.uri;
    }
    return { uri, mimeType: 'image/jpeg', kind: 'photo', cropped: true, fileName };
  } finally {
    release(original);
    release(rendered);
    release(context);
  }
}

/**
 * Copie le fichier d'origine dans le cache sous un nom lisible, puis efface la position cachée de la copie.
 * Copie impossible (place manquante…) : erreur. On ne se rabat JAMAIS sur le fichier de l'app, qui dit où la photo a été prise.
 */
async function copyOriginal(
  sourceUri: string,
  media: { kind: MediaKind; file: string },
  index: number,
): Promise<PreparedShare> {
  const hints = { uri: media.file };
  const fileName = shareFileName(index, resolveExtension(hints, media.kind));
  const prepared: PreparedShare = {
    uri: sourceUri,
    mimeType: resolveMimeType(hints, media.kind),
    kind: media.kind,
    cropped: false,
    fileName,
  };
  // Dans un navigateur il n'y a pas de fichiers : on part de l'adresse d'origine, et `shareOnWeb` efface la position.
  if (Platform.OS === 'web') return prepared;
  const destination = new FsFile(newSlot(), fileName);
  await new FsFile(sourceUri).copy(destination);
  await eraseLocationInCopy(destination);
  return { ...prepared, uri: destination.uri };
}

/**
 * Prépare un média pour le partage.
 *
 * - Photo + format `1:1`, `4:5` ou `9:16` : recadrage centré puis mise à la
 *   taille du format (sans jamais agrandir), en JPEG → `cropped: true`.
 * - Format `original` : même image, sans sa position cachée → `cropped: false`.
 * - Vidéo : jamais ré-encodée ni recadrée, même traitement → `cropped: false`.
 *
 * `index` commence à 0 et numérote le fichier : 0 → `bagagang-1.jpg`.
 * Si le recadrage échoue, on revient à la copie d'origine (`cropped: false`).
 * Erreurs levées : fichier du média introuvable (`share/file-missing`), ou copie sans position impossible à faire.
 */
export async function prepareForShare(
  media: { kind: MediaKind; file: string; width: number; height: number },
  formatId: SocialFormatId,
  index = 0,
): Promise<PreparedShare> {
  const sourceUri = await localUri(media.file);
  if (!sourceUri) throw new Error('share/file-missing');

  if (media.kind === 'photo' && formatId !== 'original') {
    try {
      const cropped = await cropPhoto(sourceUri, media, formatId, index);
      if (cropped) return cropped;
    } catch {
      // on se rabat sur le fichier d'origine
    }
  }
  return copyOriginal(sourceUri, media, index);
}

// ---------------------------------------------------------------------------
// Feuille de partage
// ---------------------------------------------------------------------------

/** Photo ou vidéo : la même, sans sa position cachée. Tout autre fichier (PDF…) : rendu tel quel. */
async function withoutLocation(blob: Blob, type: string): Promise<Blob> {
  if (!/^(image|video)\//.test(type)) return blob;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  eraseHiddenLocation(bytes);
  return new Blob([bytes], { type });
}

/** Partage dans un navigateur, quand il sait partager des fichiers (surtout sur mobile). */
async function shareOnWeb(
  prepared: { uri: string; mimeType: string; fileName?: string },
  dialogTitle?: string,
): Promise<ShareOutcome> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return { status: 'unavailable' };
  }
  try {
    const response = await fetch(prepared.uri);
    const blob = await response.blob();
    const name =
      prepared.fileName ??
      shareFileName(0, extensionFromMime(prepared.mimeType) ?? extensionFromName(prepared.uri) ?? 'jpg');
    const type = prepared.mimeType || blob.type;
    const file = new File([await withoutLocation(blob, type)], name, { type });
    const data: ShareData = { files: [file] };
    if (dialogTitle) data.title = dialogTitle;
    if (typeof navigator.canShare !== 'function' || !navigator.canShare(data)) {
      return { status: 'unavailable' };
    }
    await navigator.share(data);
    return { status: 'shared' };
  } catch (error) {
    // Fenêtre refermée par l'utilisateur : même issue que sur iOS.
    if (error instanceof Error && error.name === 'AbortError') return { status: 'shared' };
    return { status: 'error', message: errorMessage(error, 'share-failed') };
  }
}

/**
 * Ouvre la feuille de partage du système pour UN fichier.
 * Accepte directement le résultat de `prepareForShare`.
 * `dialogTitle` n'est affiché que sur Android et dans un navigateur.
 */
export async function shareFile(
  prepared: { uri: string; mimeType: string; fileName?: string },
  options?: { dialogTitle?: string },
): Promise<ShareOutcome> {
  if (Platform.OS === 'web') return shareOnWeb(prepared, options?.dialogTitle);
  try {
    if (!(await Sharing.isAvailableAsync())) return { status: 'unavailable' };
    await Sharing.shareAsync(
      prepared.uri,
      sharingOptionsFor(Platform.OS, prepared.uri, prepared.mimeType, options?.dialogTitle),
    );
    return { status: 'shared' };
  } catch (error) {
    return { status: 'error', message: errorMessage(error, 'share-failed') };
  }
}

/**
 * Copie la légende dans le presse-papiers. À appeler AVANT `shareFile` :
 * Instagram, TikTok et la plupart des réseaux ignorent le texte joint à un
 * fichier, l'utilisateur n'a plus qu'à « Coller ». Renvoie `true` si c'est fait.
 */
export async function copyCaption(text: string): Promise<boolean> {
  // Une légende vide n'efface pas ce que l'utilisateur avait déjà copié.
  if (!text) return false;
  try {
    return await Clipboard.setStringAsync(text);
  } catch {
    return false;
  }
}

/**
 * Partage direct vers une Story Instagram : pas encore possible.
 *
 * Ce qu'il faudra le jour où l'app aura son propre « development build » :
 * - un identifiant d'application Meta (compte développeur Facebook), à passer
 *   dans `source_application` ;
 * - déclarer le schéma d'URL `instagram-stories` dans `LSApplicationQueriesSchemes`
 *   (app.json → `ios.infoPlist`), ce qui demande de recompiler l'app : c'est
 *   impossible dans Expo Go, dont le fichier Info.plist ne nous appartient pas ;
 * - un module natif pour déposer l'image dans le presse-papiers iOS sous la clé
 *   `com.instagram.sharedSticker.backgroundImage`, puis ouvrir
 *   `instagram-stories://share?source_application=<identifiant>` ;
 *   sur Android : l'intention `com.instagram.share.ADD_TO_STORY` avec une
 *   adresse `content://`.
 * En attendant, l'écran affiche le bouton avec le badge « Bientôt ».
 */
export function isInstagramStoriesDirectShareAvailable(): boolean {
  return false;
}

/** Supprime tous les fichiers préparés pour le partage (libère le cache). */
export async function clearShareCache(): Promise<void> {
  if (Platform.OS === 'web') {
    webObjectUrls.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // adresse déjà libérée
      }
    });
    webObjectUrls.clear();
    return;
  }
  try {
    const directory = new Directory(Paths.cache, ...SHARE_DIRECTORY);
    if (directory.exists) directory.delete();
  } catch {
    // le cache est de toute façon nettoyé par le système
  }
}

/** Texte copié par la personne (mail de réservation…), ou '' si rien ou si le téléphone refuse. */
export async function readClipboardText(): Promise<string> {
  try {
    return (await Clipboard.getStringAsync()) ?? '';
  } catch {
    return '';
  }
}
