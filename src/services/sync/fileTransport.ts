/**
 * Un fichier, du téléphone vers le stockage en ligne et retour (`Remote.uploadFile` / `downloadFile`). Le site a son jumeau
 * (`fileTransport.web.ts`) : mêmes fonctions, même chiffrement.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { File, UploadType } from 'expo-file-system';

import { localFileAt } from '@/services/files';

import { openDownloadedFile, outgoingCopyOf } from './fileSeal';
import { RemoteFailure, statusOf } from './remoteFailure';

export type FileBucket = Pick<ReturnType<SupabaseClient['storage']['from']>, 'createSignedUploadUrl' | 'createSignedUrl'>;

/** Dépose un fichier du téléphone, chiffré avec `key`. `false` : il n'est pas sur ce téléphone. */
export async function sendFile(
  bucket: FileBucket,
  storagePath: string,
  relativePath: string,
  mimeType: string,
  key: Uint8Array | null | undefined,
): Promise<boolean> {
  const source = localFileAt(relativePath);
  if (!source?.exists) return false;
  const file = await outgoingCopyOf(source, key);
  const { data, error } = await bucket.createSignedUploadUrl(storagePath, { upsert: true });
  if (error) {
    file.delete();
    throw new RemoteFailure(error.message, null, statusOf(error));
  }
  let result;
  try {
    result = await file.upload(data.signedUrl, {
      httpMethod: 'PUT',
      uploadType: UploadType.BINARY_CONTENT,
      headers: { 'content-type': mimeType, 'x-upsert': 'true' },
    });
  } catch (failure) {
    throw new RemoteFailure(failure instanceof Error ? failure.message : String(failure));
  } finally {
    if (file.exists) file.delete();
  }
  if (result.status >= 300) throw new RemoteFailure(`upload ${result.status}`, null, result.status);
  return true;
}

/** Copie un fichier en ligne sur le téléphone, déchiffré avec `key`. `false` : il y était déjà. */
export async function receiveFile(
  bucket: FileBucket,
  storagePath: string,
  relativePath: string,
  key: Uint8Array | null | undefined,
): Promise<boolean> {
  const file = localFileAt(relativePath);
  if (!file || file.exists) return false;
  const { data, error } = await bucket.createSignedUrl(storagePath, 300);
  if (error) throw new RemoteFailure(error.message, null, statusOf(error));
  if (key) {
    // Fichier abîmé ou pas chiffré avec cette clé : il n'est pas rangé, on réessaiera plus tard.
    if (!(await openDownloadedFile(data.signedUrl, file, key))) throw new RemoteFailure('unreadable file', null, 422);
    return true;
  }
  try {
    await File.downloadFileAsync(data.signedUrl, file);
  } catch (failure) {
    throw new RemoteFailure(failure instanceof Error ? failure.message : String(failure));
  }
  return true;
}
