/**
 * « Mes papiers » chiffrés sur le téléphone : la photo du passeport n'est plus un fichier lisible dans
 * le dossier de l'app, mais un fichier `.bgc` que seule la clé « papiers » sait ouvrir. Cette clé est
 * dans le coffre du téléphone, réglée « cet appareil seulement » : elle ne part ni dans une sauvegarde
 * ni vers un autre téléphone (un papier restauré ailleurs est illisible, il faut le ranger à nouveau).
 *
 * - Ranger : le fichier est chiffré, relu pour vérification, puis l'original est effacé.
 * - Regarder : une copie en clair est écrite dans le dossier TEMPORAIRE, montrée, puis effacée dès que
 *   l'app passe en arrière-plan (et au démarrage suivant).
 * - Si le téléphone ne sait pas chiffrer, le papier reste rangé comme avant (jamais perdu), et l'écran le dit (`isExposedPaper`).
 * Dans un navigateur, il n'y a pas de fichier d'app : rien n'est fait ici.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { loadCipher } from '@/data/cipher';
import { session } from '@/data/session';
import { bytesToBase64 } from '@/domain/bytes';

import { previewDocument } from './documents';
import { extensionOf, localFileAt, uriFor } from './files';

const SEALED_EXTENSION = '.bgc';
/** Copies en clair le temps de les regarder. */
const VIEW_CACHE = 'escale-papiers';
const isWeb = Platform.OS === 'web';

const IMAGE_TYPES: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', gif: 'image/gif' };

export function isSealedPaper(relativePath: string): boolean {
  return relativePath.endsWith(SEALED_EXTENSION);
}

/** Papier rangé sur ce téléphone SANS avoir pu être chiffré : l'écran le dit, et l'app réessaie à chaque démarrage. */
export function isExposedPaper(relativePath: string): boolean {
  return !isWeb && relativePath.startsWith('papers/') && !isSealedPaper(relativePath);
}

/** Nom d'origine d'un papier chiffré (`papers/a.jpg.bgc` → `a.jpg`). */
function plainName(relativePath: string): string {
  const name = relativePath.split('/').pop() ?? 'papier';
  return isSealedPaper(name) ? name.slice(0, -SEALED_EXTENSION.length) : name;
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) return false;
  return true;
}

/**
 * Chiffre un fichier du dossier `papers` et renvoie son nouveau chemin (`….bgc`). En cas d'échec, le
 * fichier d'origine est laissé intact et son chemin est renvoyé : un papier n'est jamais perdu.
 */
export async function sealPaperFile(relativePath: string): Promise<string> {
  if (isWeb || !relativePath.startsWith('papers/') || isSealedPaper(relativePath)) return relativePath;
  let target: File | null = null;
  try {
    const source = localFileAt(relativePath);
    if (!source || !source.exists) return relativePath;
    const found = await loadCipher('papers', true);
    if (found.status !== 'ready') return relativePath;
    const plain = await source.bytes();
    const sealed = await found.cipher.sealBytes(plain);
    target = localFileAt(relativePath + SEALED_EXTENSION);
    if (!target) return relativePath;
    if (target.exists) target.delete();
    target.create();
    await target.write(sealed);
    // On n'efface l'original qu'après avoir relu ET rouvert la copie chiffrée.
    if (!sameBytes(await found.cipher.openBytes(await target.bytes()), plain)) throw new Error('relecture différente');
    source.delete();
    return relativePath + SEALED_EXTENSION;
  } catch (error) {
    console.warn('[papiers] chiffrement impossible', error instanceof Error ? error.message : '');
    try {
      if (target?.exists) target.delete();
    } catch {
      // Rien de plus à faire.
    }
    return relativePath;
  }
}

/** Contenu en clair d'un papier chiffré, ou `null` (clé absente : autre téléphone ; fichier manquant). */
async function openSealed(relativePath: string): Promise<Uint8Array | null> {
  try {
    const file = localFileAt(relativePath);
    if (!file || !file.exists) return null;
    const found = await loadCipher('papers', false);
    if (found.status !== 'ready') return null;
    return await found.cipher.openBytes(await file.bytes());
  } catch (error) {
    console.warn('[papiers] ouverture impossible', error instanceof Error ? error.message : '');
    return null;
  }
}

/** Efface les copies en clair faites pour regarder un papier. Ne lève jamais d'erreur. */
export function clearOpenedPapers(): void {
  if (isWeb) return;
  try {
    const directory = new Directory(Paths.cache, VIEW_CACHE);
    if (directory.exists) directory.delete();
  } catch {
    // Dossier déjà absent ou verrouillé : on réessaiera au prochain passage.
  }
}

/**
 * Montre un papier dans l'aperçu du téléphone (plein écran, zoom). Renvoie `false` si ce n'est pas
 * possible : l'écran affiche alors l'image lui-même (`paperImageUri`).
 */
export async function previewPaper(relativePath: string, title: string): Promise<boolean> {
  if (!isSealedPaper(relativePath)) return previewDocument(relativePath, title);
  if (isWeb) return false;
  const bytes = await openSealed(relativePath);
  if (!bytes) return false;
  try {
    clearOpenedPapers();
    const directory = new Directory(Paths.cache, VIEW_CACHE);
    directory.create({ intermediates: true, idempotent: true });
    const copy = new File(directory, plainName(relativePath));
    copy.create();
    await copy.write(bytes);
    if (!(await copy.canPreview())) {
      clearOpenedPapers();
      return false;
    }
    await copy.preview({ title });
    return true;
  } catch (error) {
    console.warn('[papiers] aperçu impossible', error instanceof Error ? error.message : '');
    clearOpenedPapers();
    return false;
  }
}

/** Adresse d'image à afficher dans l'app pour ce papier (gardée en mémoire seulement), ou `null`. */
export async function paperImageUri(relativePath: string): Promise<string | null> {
  if (!isSealedPaper(relativePath)) return uriFor(relativePath);
  const type = IMAGE_TYPES[extensionOf(plainName(relativePath), '')];
  if (!type) return null;
  const bytes = await openSealed(relativePath);
  return bytes ? `data:${type};base64,${bytesToBase64(bytes)}` : null;
}

/**
 * Au démarrage : chiffre les papiers rangés en clair par une ancienne version de l'app, et efface les
 * copies de lecture oubliées. Renvoie le nombre de papiers chiffrés.
 */
export async function sealStoredPapers(): Promise<number> {
  if (isWeb) return 0;
  clearOpenedPapers();
  let sealed = 0;
  for (const userId of Object.keys(session.get().papersByUser ?? {})) {
    for (const paper of session.get().papersByUser?.[userId] ?? []) {
      if (isSealedPaper(paper.file) || !paper.file.startsWith('papers/')) continue;
      const file = await sealPaperFile(paper.file);
      if (file === paper.file) continue;
      // Relu à l'instant d'écrire : la liste a pu changer pendant le chiffrement.
      const current = session.get().papersByUser?.[userId] ?? [];
      if (!current.some((item) => item.id === paper.id && item.file === paper.file)) continue;
      session.set({ papersByUser: { ...session.get().papersByUser, [userId]: current.map((item) => (item.id === paper.id ? { ...item, file } : item)) } });
      sealed += 1;
    }
  }
  return sealed;
}
