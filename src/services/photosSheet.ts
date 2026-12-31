/**
 * Du SITE vers l'app Photos du téléphone. Un navigateur n'y a pas accès : le chemin passe par la feuille de partage du téléphone
 * (« Enregistrer les images »), en DEUX touchers : préparer les fichiers, puis ouvrir la feuille, que Safari n'accepte que juste
 * après un geste. Rien ne part en ligne : les fichiers passent d'une app à l'autre, sur l'appareil.
 */
import { eraseHiddenLocation } from '@/domain/hiddenLocation';

import { extensionOf, localUri } from './files';
import { mimeFromExtension, shareFileName } from './mediaHelpers';
import { siteOnAndroid } from './webApp';

export interface SheetLimits {
  files: number;
  bytes: number;
}

const MB = 1024 * 1024;

/** Ce qu'une feuille accepte d'un coup. Chrome sur Android refuse au-delà de 10 fichiers ou 50 Mo ; Safari n'annonce rien : on reste mesuré. */
export function sheetLimits(): SheetLimits {
  return siteOnAndroid() ? { files: 10, bytes: 50 * MB } : { files: 30, bytes: 200 * MB };
}

/** Vrai si ce navigateur sait donner des fichiers à la feuille de partage : un téléphone, presque jamais un ordinateur. */
export function canUseSheet(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false;
  try {
    return navigator.canShare({ files: [new File(['.'], shareFileName(0, 'jpg'), { type: 'image/jpeg' })] });
  } catch {
    return false;
  }
}

async function bytesOf(relativePath: string): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    const uri = await localUri(relativePath);
    return uri ? new Uint8Array(await (await fetch(uri)).arrayBuffer()) : null;
  } catch {
    return null;
  }
}

/**
 * Lit les fichiers, dans l'ordre donné. À la place d'un fichier illisible, absent d'ici, ou en trop pour un seul envoi : `null`.
 * La position cachée dans une photo est effacée : la feuille mène aussi vers les messages et les réseaux.
 */
export async function readForSheet(
  paths: readonly string[],
  onProgress?: (done: number, total: number) => void,
): Promise<(File | null)[]> {
  const most = sheetLimits();
  const files: (File | null)[] = [];
  let count = 0;
  let weight = 0;
  for (const path of paths) {
    const bytes = count < most.files ? await bytesOf(path) : null;
    if (bytes && bytes.length > 0 && weight + bytes.length <= most.bytes) {
      eraseHiddenLocation(bytes);
      const extension = extensionOf(path, 'jpg');
      files.push(new File([bytes], shareFileName(count, extension), { type: mimeFromExtension(extension) ?? 'image/jpeg' }));
      count += 1;
      weight += bytes.length;
    } else {
      files.push(null);
    }
    onProgress?.(files.length, paths.length);
  }
  return files;
}

/** `shared` : la feuille s'est refermée après un choix ; le navigateur ne dit pas lequel. */
export type SheetResult = 'shared' | 'dismissed' | 'error';

/** Ouvre la feuille. Rien à attendre entre le toucher et cet appel. */
export async function openPhotosSheet(files: readonly File[]): Promise<SheetResult> {
  try {
    await navigator.share({ files: [...files] });
    return 'shared';
  } catch (error) {
    // `InvalidStateError` : la feuille précédente n'a jamais dit qu'elle était refermée (anciens iPhone).
    const name = error instanceof Error ? error.name : '';
    return name === 'AbortError' || name === 'InvalidStateError' ? 'dismissed' : 'error';
  }
}
