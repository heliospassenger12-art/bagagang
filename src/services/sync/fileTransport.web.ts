/**
 * Un fichier, du site vers le stockage en ligne et retour. Même format et même clé que sur téléphone (`fileSeal.ts`) :
 * AES-256-GCM, une clé par fichier, chiffré ICI avant de partir et ouvert ici à l'arrivée. Deux différences :
 * - le site ne dépose que des photos et des billets, en plus petit (`domain/sharedFiles.ts`) ;
 * - il ne dépose RIEN pour un voyage en clair (d'avant le chiffrement).
 */
import { cipherFromKey } from '@/data/cipher.web';
import type { Cipher } from '@/data/cipherTypes';
import { eraseHiddenLocation } from '@/domain/hiddenLocation';
import { sendPlanOf, typeOfBytes, type SendPlan } from '@/domain/sharedFiles';
import { mimeTypeOf } from '@/domain/sync';
import { shrinkPhoto } from '@/services/photoShrink';
import { webFiles } from '@/services/webFiles';

import type { FileBucket } from './fileTransport';
import { RemoteFailure, statusOf } from './remoteFailure';

export type { FileBucket };

/** Au-delà, la connexion est tenue pour coupée : on réessaiera. */
const TIMEOUT_MS = 90_000;

async function cipherOf(key: Uint8Array): Promise<Cipher> {
  return cipherFromKey(await crypto.subtle.importKey('raw', key as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt']));
}

/** Une demande et sa réponse entière. Coupure ou délai dépassé : échec sans code, donc à réessayer. */
async function exchange(url: string, init: RequestInit): Promise<Uint8Array> {
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(), TIMEOUT_MS);
  let answer: Response;
  let bytes: Uint8Array;
  try {
    // Ni cookie, ni adresse de page ; le contenu chiffré n'est pas gardé une deuxième fois par le navigateur.
    answer = await fetch(url, { ...init, signal: control.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
    bytes = new Uint8Array(await answer.arrayBuffer());
  } catch (failure) {
    throw new RemoteFailure(failure instanceof Error ? failure.message : String(failure));
  } finally {
    clearTimeout(timer);
  }
  if (!answer.ok) throw new RemoteFailure(`${init.method} ${answer.status}`, null, answer.status);
  return bytes;
}

/** La photo redessinée plus petite, ou `null` si le navigateur ne sait pas la lire. */
async function redrawn(bytes: Uint8Array, type: string, plan: SendPlan): Promise<Uint8Array | null> {
  const source = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  try {
    const shrunk = await shrinkPhoto(source, plan.maxEdge!, plan.quality!);
    if (!shrunk) return null;
    try {
      return new Uint8Array(await (await fetch(shrunk.uri)).arrayBuffer());
    } finally {
      URL.revokeObjectURL(shrunk.uri);
    }
  } finally {
    URL.revokeObjectURL(source);
  }
}

async function lightened(bytes: Uint8Array, type: string, plan: SendPlan): Promise<Uint8Array> {
  const small = plan.maxEdge && bytes.length > (plan.keepBelow ?? 0) ? await redrawn(bytes, type, plan) : null;
  const chosen = small && small.length < bytes.length ? small : bytes;
  // Même réponse que le stockage pour un fichier trop lourd : il reste ici, et l'écran le dit.
  if (chosen.length > plan.maxBytes) throw new RemoteFailure('file too heavy', null, 413);
  return chosen;
}

/** Dépose une photo ou un billet, chiffré. `false` : pas ici, d'un genre qui ne part pas du site, ou voyage en clair. */
export async function sendFile(
  bucket: FileBucket,
  storagePath: string,
  relativePath: string,
  mimeType: string,
  key: Uint8Array | null | undefined,
): Promise<boolean> {
  if (key === undefined) throw new Error('clé du fichier non précisée');
  const plan = sendPlanOf(relativePath);
  if (key === null || !plan) return false;
  const kept = await webFiles.read(relativePath);
  if (!kept) return false;
  const bytes = await lightened(kept.bytes, kept.type, plan);
  eraseHiddenLocation(bytes);
  const sealed = await (await cipherOf(key)).sealBytes(bytes);
  const { data, error } = await bucket.createSignedUploadUrl(storagePath, { upsert: true });
  if (error) throw new RemoteFailure(error.message, null, statusOf(error));
  await exchange(data.signedUrl, { method: 'PUT', body: sealed as BodyInit, headers: { 'content-type': mimeType, 'x-upsert': 'true' } });
  return true;
}

/** Va chercher un fichier, l'ouvre avec `key` et le range chiffré dans le navigateur. `false` : il y était déjà. */
export async function receiveFile(
  bucket: FileBucket,
  storagePath: string,
  relativePath: string,
  key: Uint8Array | null | undefined,
): Promise<boolean> {
  if ((await webFiles.present()).has(relativePath)) return false;
  const { data, error } = await bucket.createSignedUrl(storagePath, 300);
  if (error) throw new RemoteFailure(error.message, null, statusOf(error));
  const received = await exchange(data.signedUrl, { method: 'GET' });
  let bytes = received;
  if (key) {
    try {
      bytes = await (await cipherOf(key)).openBytes(received);
    } catch {
      // Abîmé, ou pas chiffré avec cette clé : il n'est pas rangé.
      throw new RemoteFailure('unreadable file', null, 422);
    }
  }
  await webFiles.receive(relativePath, bytes, typeOfBytes(bytes) ?? mimeTypeOf(relativePath));
  return true;
}
