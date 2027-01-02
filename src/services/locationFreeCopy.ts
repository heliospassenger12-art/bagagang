/**
 * Une photo ou une vidéo qui va quitter BagaGang (feuille de partage) perd sa position cachée : l'adresse de la maison, de l'hôtel…
 * On travaille toujours sur une COPIE temporaire : le fichier rangé dans l'app n'est jamais modifié.
 *
 * Règle d'or : si la position n'a pas pu être effacée, rien ne part. La copie est supprimée et l'erreur remonte à l'écran.
 */
import { FileMode, type File } from 'expo-file-system';

import { eraseHiddenLocation, eraseVideoNotes, looksLikeVideo, readVideoBlock, VIDEO_BLOCK_HEADER } from '@/domain/hiddenLocation';

/** Au-delà, une vidéo n'est plus lue d'un coup (mémoire du téléphone) : seuls ses blocs de description le sont. */
const READ_WHOLE = 50 * 1024 * 1024;

/** Longue vidéo : on saute les images et le son, on corrige le reste à sa place. */
async function eraseInLongVideo(copy: File): Promise<void> {
  const handle = copy.open(FileMode.ReadWrite);
  try {
    const total = handle.size ?? 0;
    for (let at = 0; at + 8 <= total; ) {
      handle.offset = at;
      const block = readVideoBlock(await handle.readBytes(VIDEO_BLOCK_HEADER), total - at);
      const size = block?.size ?? total - at;
      if (!block?.heavy) {
        if (size > READ_WHOLE) throw new Error('description de vidéo trop lourde');
        handle.offset = at;
        const part = await handle.readBytes(size);
        if (part.length !== size) throw new Error('vidéo lue en partie');
        eraseVideoNotes(part);
        handle.offset = at;
        await handle.writeBytes(part);
      }
      at += size;
    }
  } finally {
    handle.close();
  }
}

async function startsLikeVideo(copy: File): Promise<boolean> {
  const handle = copy.open(FileMode.ReadOnly);
  try {
    return looksLikeVideo(await handle.readBytes(12));
  } finally {
    handle.close();
  }
}

/** Efface la position cachée dans `copy`, modifiée sur place. Lève une erreur, et supprime la copie, si ce n'est pas possible. */
export async function eraseLocationInCopy(copy: File): Promise<void> {
  try {
    if (copy.size > READ_WHOLE && (await startsLikeVideo(copy))) return await eraseInLongVideo(copy);
    const bytes = await copy.bytes();
    eraseHiddenLocation(bytes);
    await copy.write(bytes);
  } catch (error) {
    try {
      if (copy.exists) copy.delete();
    } catch {
      // Le dossier temporaire est de toute façon vidé plus tard.
    }
    throw error;
  }
}
