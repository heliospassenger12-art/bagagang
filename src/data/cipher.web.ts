/**
 * Chiffrement dans un navigateur (voir `cipherTypes.ts`). La clé est fabriquée par le navigateur comme
 * « non exportable » et rangée dans sa base (IndexedDB) : le site peut chiffrer et déchiffrer avec, mais
 * personne ne peut la lire ni la copier, pas même le code de la page. Ce n'est pas le coffre d'un
 * téléphone : un programme qui prendrait la main sur la page pourrait encore s'en servir.
 */
import { base64ToBytes, bytesToBase64, utf8Decode, utf8Encode } from '@/domain/bytes';

import { SEALED_PREFIX, type Cipher, type CipherLookup, type CipherName } from './cipherTypes';

const DB_NAME = 'bagagang-coffre';
const STORE = 'cles';
const KEY_ID: Record<CipherName, string> = { data: 'donnees.v1', papers: 'papiers.v1' };
/** Au-delà, on considère que le navigateur ne répond pas (onglet privé, base bloquée…). */
const TIMEOUT_MS = 4000;
const IV_BYTES = 12;

/** Un chiffreur à partir d'une clé du navigateur (exporté pour les tests). */
export function cipherFromKey(key: CryptoKey): Cipher {
  const sealBytes = async (bytes: Uint8Array) => {
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes as BufferSource));
    const out = new Uint8Array(IV_BYTES + sealed.length);
    out.set(iv, 0);
    out.set(sealed, IV_BYTES);
    return out;
  };
  const openBytes = async (sealed: Uint8Array) => {
    if (sealed.length <= IV_BYTES) throw new Error('contenu chiffré trop court');
    const iv = sealed.subarray(0, IV_BYTES);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, sealed.subarray(IV_BYTES) as BufferSource));
  };
  return {
    sealBytes,
    openBytes,
    seal: async (text) => SEALED_PREFIX + bytesToBase64(await sealBytes(utf8Encode(text))),
    open: async (sealed) => {
      const bytes = base64ToBytes(sealed.slice(SEALED_PREFIX.length));
      if (!bytes) throw new Error('contenu chiffré abîmé');
      return utf8Decode(await openBytes(bytes));
    },
  };
}

function timeout<T>(work: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('délai dépassé')), TIMEOUT_MS);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('base du navigateur indisponible'));
    request.onblocked = () => reject(new Error('base du navigateur bloquée'));
  });
}

/**
 * Lit la clé ; avec `fresh`, range celle-ci s'il n'y en a pas encore. Lecture et écriture dans UNE
 * transaction : deux onglets ouverts en même temps gardent forcément la même clé.
 */
async function readOrStore(name: CipherName, fresh: CryptoKey | null): Promise<CryptoKey | null> {
  const db = await openDb();
  try {
    return await new Promise<CryptoKey | null>((resolve, reject) => {
      const transaction = db.transaction(STORE, fresh ? 'readwrite' : 'readonly');
      const store = transaction.objectStore(STORE);
      let result: CryptoKey | null = null;
      const read = store.get(KEY_ID[name]);
      read.onsuccess = () => {
        const found = read.result as CryptoKey | undefined;
        if (found) result = found;
        else if (fresh) {
          store.put(fresh, KEY_ID[name]);
          result = fresh;
        }
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error ?? new Error('écriture refusée'));
      transaction.onabort = () => reject(transaction.error ?? new Error('écriture annulée'));
    });
  } finally {
    db.close();
  }
}

const ready = new Map<CipherName, Cipher>();
const creating = new Map<CipherName, Promise<CipherLookup>>();

async function lookup(name: CipherName, create: boolean): Promise<CipherLookup> {
  if (typeof indexedDB === 'undefined' || typeof crypto === 'undefined' || !crypto.subtle) return { status: 'off' };
  try {
    let key = await timeout(readOrStore(name, null));
    if (!key) {
      if (!create) return { status: 'missing' };
      // `false` = non exportable : la clé ne peut plus jamais être lue, seulement utilisée.
      const fresh = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      key = await timeout(readOrStore(name, fresh));
    }
    if (!key) return { status: 'unavailable' };
    const cipher = cipherFromKey(key);
    ready.set(name, cipher);
    return { status: 'ready', cipher };
  } catch (error) {
    console.warn('[chiffrement] navigateur indisponible', error instanceof Error ? error.message : '');
    return { status: 'unavailable' };
  }
}

/** La clé `name` ; `create` la fabrique si elle n'existe pas encore. Ne lève jamais d'erreur. */
export async function loadCipher(name: CipherName, create: boolean): Promise<CipherLookup> {
  const known = ready.get(name);
  if (known) return { status: 'ready', cipher: known };
  if (!create) return lookup(name, false);
  let pending = creating.get(name);
  if (!pending) {
    pending = lookup(name, true).finally(() => creating.delete(name));
    creating.set(name, pending);
  }
  return pending;
}

/** Réinitialisation : oublie les clés (ce qui était chiffré avec devient définitivement illisible). */
export async function forgetCiphers(): Promise<void> {
  ready.clear();
  if (typeof indexedDB === 'undefined') return;
  try {
    await timeout(
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.deleteDatabase(DB_NAME);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error ?? new Error('suppression refusée'));
        request.onblocked = () => resolve();
      }),
    );
  } catch {
    // Rien de plus à faire.
  }
}
