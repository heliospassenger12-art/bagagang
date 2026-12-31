/**
 * Fichiers des voyages chiffrés (photos, vidéos, billets) : chiffrés sur le téléphone avant de partir,
 * déchiffrés à l'arrivée. AES-256-GCM du téléphone (rapide, même pour une vidéo), une clé par fichier.
 * Pour iPhone et Android ; le site a sa propre version, au même format (`fileTransport.web.ts`).
 */
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

import { newId } from '@/data/ids';
import { eraseHiddenLocation } from '@/domain/hiddenLocation';

const FOLDER = 'escale-envoi';

function temporaryFile(): File {
  const directory = new Directory(Paths.cache, FOLDER);
  directory.create({ intermediates: true, idempotent: true });
  return new File(directory, `${newId()}.bin`);
}

/**
 * Copie temporaire à envoyer (à effacer ensuite) : sans la position cachée des photos et vidéos, chiffrée si `key`.
 * `null` : voyage en clair. Clé OUBLIÉE (`undefined`) : rien ne part, au lieu d'un fichier lisible par le serveur.
 */
export async function outgoingCopyOf(source: File, key: Uint8Array | null | undefined): Promise<File> {
  if (key === undefined) throw new Error('clé du fichier non précisée');
  const bytes = await source.bytes();
  eraseHiddenLocation(bytes);
  const content = key ? await (await aesEncryptAsync(bytes, await AESEncryptionKey.import(key))).combined() : bytes;
  const copy = temporaryFile();
  try {
    copy.create();
    await copy.write(content);
    return copy;
  } catch (error) {
    if (copy.exists) copy.delete();
    throw error;
  }
}

/** Télécharge, déchiffre et range. `false` : illisible avec cette clé (rien n'est rangé). */
export async function openDownloadedFile(url: string, target: File, key: Uint8Array): Promise<boolean> {
  const received = temporaryFile();
  let plain: Uint8Array;
  try {
    await File.downloadFileAsync(url, received);
    const sealed = await received.bytes();
    try {
      plain = await aesDecryptAsync(AESSealedData.fromCombined(sealed), await AESEncryptionKey.import(key));
    } catch {
      return false;
    }
  } finally {
    if (received.exists) received.delete();
  }
  try {
    target.create();
    await target.write(plain);
  } catch (error) {
    // Un fichier à moitié écrit passerait pour déjà reçu.
    if (target.exists) target.delete();
    throw error;
  }
  return true;
}
