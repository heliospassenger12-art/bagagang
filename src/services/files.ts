/**
 * Stockage des fichiers de l'app (photos, vidéos, billets, pièces du chat).
 *
 * Règle : on n'enregistre JAMAIS une adresse complète en base, seulement un
 * chemin relatif du type `media/1234.jpg`. Sur iPhone, le dossier de l'app
 * change d'adresse à chaque mise à jour : un chemin complet deviendrait faux.
 * `uriFor` reconstruit l'adresse complète au moment de l'affichage.
 *
 * Dans un navigateur (tests automatiques), il n'y a pas de dossier d'app :
 * on garde l'adresse d'origine (blob:, data:, http:) telle quelle.
 *
 * Demain, avec le backend, ces fonctions enverront aussi le fichier vers le
 * stockage en ligne ; les écrans n'auront rien à changer.
 */
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { newId } from '@/data/ids';

export type FileFolder = 'media' | 'thumbnails' | 'tickets' | 'chat' | 'exports' | 'postcards' | 'montages' | 'papers';

const ROOT = 'escale';
const SHARE_CACHE = 'escale-partage';
const isWeb = Platform.OS === 'web';

/** Vrai pour une adresse complète (et non un chemin relatif de l'app). */
function isAbsoluteUri(value: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(value) || value.startsWith('/');
}

function rootDirectory(): Directory {
  return new Directory(Paths.document, ROOT);
}

function ensureDirectory(directory: Directory): Directory {
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return directory;
}

function fileFor(relativePath: string): File {
  return new File(Paths.document, ROOT, relativePath);
}

/** Extension en minuscules d'un nom de fichier ou d'une adresse (« jpg »), sinon la valeur de secours. */
export function extensionOf(uriOrName: string, fallback: string): string {
  const withoutQuery = uriOrName.split(/[?#]/)[0];
  const lastSegment = withoutQuery.split('/').pop() ?? '';
  const dot = lastSegment.lastIndexOf('.');
  if (dot <= 0 || dot === lastSegment.length - 1) return fallback;
  const extension = lastSegment.slice(dot + 1).toLowerCase();
  return /^[a-z0-9]{1,8}$/.test(extension) ? extension : fallback;
}

/**
 * Copie un fichier dans le dossier de l'app et renvoie son chemin RELATIF
 * (`dossier/identifiant.extension`). Le fichier d'origine n'est pas touché.
 */
export async function importFile(
  sourceUri: string,
  folder: FileFolder,
  options: { extension?: string } = {},
): Promise<string> {
  if (isWeb) return sourceUri;
  const extension = (options.extension ?? extensionOf(sourceUri, 'bin')).replace(/^\./, '').toLowerCase();
  const directory = ensureDirectory(new Directory(Paths.document, ROOT, folder));
  const name = `${newId()}.${extension}`;
  const destination = new File(directory, name);
  await new File(sourceUri).copy(destination);
  return `${folder}/${name}`;
}

/**
 * Adresse complète utilisable par une image, une vidéo ou le partage. `null` s'il n'y a pas de
 * fichier, ou s'il n'est pas (encore) sur ce téléphone : photo d'un autre participant en cours de
 * réception. L'écran montre alors son icône habituelle plutôt qu'une image vide.
 */
export function uriFor(relativePath: string | null | undefined): string | null {
  if (!relativePath) return null;
  if (isAbsoluteUri(relativePath)) return relativePath;
  // Navigateur : ses propres fichiers sont des adresses complètes (blob:) ; un chemin relatif est
  // le fichier d'un autre participant, resté sur son téléphone.
  if (isWeb) return null;
  try {
    const file = fileFor(relativePath);
    return file.exists ? file.uri : null;
  } catch {
    return null;
  }
}

/** Vrai si le fichier est bien sur ce téléphone. */
export function hasLocalFile(relativePath: string): boolean {
  if (isWeb || isAbsoluteUri(relativePath)) return false;
  try {
    return fileFor(relativePath).exists;
  } catch {
    return false;
  }
}

/**
 * Le fichier de l'app à ce chemin relatif, son dossier créé (pour y recevoir une copie venue
 * d'un autre téléphone). `null` dans un navigateur.
 */
export function localFileAt(relativePath: string): File | null {
  if (isWeb || isAbsoluteUri(relativePath)) return null;
  const [folder] = relativePath.split('/');
  ensureDirectory(new Directory(Paths.document, ROOT, folder));
  return fileFor(relativePath);
}

/** Supprime un fichier de l'app. Ne lève jamais d'erreur (fichier déjà absent, navigateur…). */
export async function deleteFile(relativePath: string | null | undefined): Promise<void> {
  if (!relativePath || isWeb || isAbsoluteUri(relativePath)) return;
  try {
    const file = fileFor(relativePath);
    if (file.exists) file.delete();
  } catch {
    // Rien à faire : le fichier n'existe plus ou n'est pas accessible.
  }
}

/** Taille en octets, ou `null` si elle est inconnue. */
export async function fileSize(relativePath: string): Promise<number | null> {
  if (!relativePath || isWeb || isAbsoluteUri(relativePath)) return null;
  try {
    const file = fileFor(relativePath);
    return file.exists ? file.size : null;
  } catch {
    return null;
  }
}

/** Nettoie un nom de fichier pour qu'il soit accepté partout (pas de « / », « : »…). */
function safeFileName(fileName: string): string {
  const cleaned = fileName
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned === '' || cleaned === '.' || cleaned === '..' ? 'fichier' : cleaned.slice(0, 120);
}

/**
 * Copie un fichier de l'app dans le dossier temporaire avec un nom lisible
 * (« Billet Rome.pdf ») et renvoie l'adresse de la copie. Sert à la feuille
 * de partage : le destinataire voit un vrai nom, pas un identifiant.
 */
export async function copyToCache(relativePath: string, fileName: string): Promise<string> {
  if (isWeb || isAbsoluteUri(relativePath)) return relativePath;
  const directory = ensureDirectory(new Directory(Paths.cache, SHARE_CACHE));
  const destination = new File(directory, safeFileName(fileName));
  if (destination.exists) destination.delete();
  await fileFor(relativePath).copy(destination);
  return destination.uri;
}

/** Supprime tous les fichiers de l'app (réinitialisation). Ne lève jamais d'erreur. */
export async function deleteAllFiles(): Promise<void> {
  if (isWeb) return;
  for (const directory of [rootDirectory(), new Directory(Paths.cache, SHARE_CACHE)]) {
    try {
      if (directory.exists) directory.delete();
    } catch {
      // On continue : un dossier verrouillé ne doit pas bloquer la réinitialisation.
    }
  }
}
