/**
 * Fichiers des voyages chiffrés (photos, vidéos, billets) : chiffrés sur le téléphone avant de partir,
 * déchiffrés à l'arrivée. AES-256-GCM du téléphone (rapide, même pour une vidéo), une clé par fichier.
 * Seulement sur iPhone et Android : le site n'échange pas de fichiers.
 */
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

import { newId } from '@/data/ids';

const FOLDER = 'escale-envoi';

function temporaryFile(): File {
  const directory = new Directory(Paths.cache, FOLDER);
  directory.create({ intermediates: true, idempotent: true });
  return new File(directory, `${newId()}.bin`);
}

/** Copie chiffrée, temporaire : à effacer après l'envoi. */
export async function sealedCopyOf(source: File, key: Uint8Array): Promise<File> {
  const sealed = await (await aesEncryptAsync(await source.bytes(), await AESEncryptionKey.import(key))).combined();
  const copy = temporaryFile();
  try {
    copy.create();
    await copy.write(sealed);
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
