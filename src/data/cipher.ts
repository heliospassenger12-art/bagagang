/**
 * Chiffrement sur iPhone et Android (voir `cipherTypes.ts`). La clé est tirée au sort par le téléphone
 * et rangée dans son coffre ; elle n'est jamais écrite ailleurs ni envoyée.
 */
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { utf8Decode, utf8Encode } from '@/domain/bytes';

import { SEALED_PREFIX, type Cipher, type CipherLookup, type CipherName } from './cipherTypes';

const KEY_NAME: Record<CipherName, string> = { data: 'escale.cle.donnees.v1', papers: 'escale.cle.papiers.v1' };

function options(name: CipherName): SecureStore.SecureStoreOptions {
  // Données : la clé suit un transfert chiffré vers un nouveau téléphone (sinon les voyages jamais mis en
  // ligne seraient perdus). Papiers : « cet appareil seulement », ni sauvegarde ni autre téléphone, et seulement
  // téléphone DÉVERROUILLÉ. Pas `requireAuthentication` : impossible dans Expo Go, et la clé serait perdue (donc les
  // papiers illisibles) dès qu'on ajoute un visage ou un doigt. À revoir avec un « development build ».
  return { keychainAccessible: name === 'papers' ? SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY : SecureStore.AFTER_FIRST_UNLOCK };
}

function cipherFor(key: AESEncryptionKey): Cipher {
  const sealBytes = async (bytes: Uint8Array) => (await aesEncryptAsync(bytes, key)).combined();
  const openBytes = async (sealed: Uint8Array) => aesDecryptAsync(AESSealedData.fromCombined(sealed), key);
  return {
    sealBytes,
    openBytes,
    seal: async (text) => SEALED_PREFIX + (await (await aesEncryptAsync(utf8Encode(text), key)).combined('base64')),
    open: async (sealed) => utf8Decode(await aesDecryptAsync(AESSealedData.fromCombined(sealed.slice(SEALED_PREFIX.length)), key)),
  };
}

const ready = new Map<CipherName, Cipher>();
const creating = new Map<CipherName, Promise<CipherLookup>>();

/** Clés que ce téléphone n'a pas su fabriquer : inutile de réessayer à chaque écriture. */
const off = new Set<CipherName>();

async function lookup(name: CipherName, create: boolean): Promise<CipherLookup> {
  // Module de chiffrement absent (tests automatiques, très vieille version d'Expo Go).
  if (off.has(name) || typeof AESEncryptionKey?.generate !== 'function') return { status: 'off' };
  let stored: string | null;
  try {
    stored = (await SecureStore.getItemAsync(KEY_NAME[name], options(name))) ?? null;
  } catch (error) {
    console.warn('[chiffrement] coffre indisponible', error instanceof Error ? error.message : '');
    return { status: 'unavailable' };
  }
  if (stored) {
    try {
      const cipher = cipherFor(await AESEncryptionKey.import(stored, 'base64'));
      ready.set(name, cipher);
      return { status: 'ready', cipher };
    } catch (error) {
      console.warn('[chiffrement] clé inutilisable', error instanceof Error ? error.message : '');
      return { status: 'unavailable' };
    }
  }
  if (!create) return { status: 'missing' };
  try {
    const key = await AESEncryptionKey.generate(256);
    await SecureStore.setItemAsync(KEY_NAME[name], await key.encoded('base64'), options(name));
    const cipher = cipherFor(key);
    ready.set(name, cipher);
    return { status: 'ready', cipher };
  } catch (error) {
    // Pas de chiffrement possible ici : l'app continue d'enregistrer comme avant plutôt que de bloquer.
    console.warn('[chiffrement] clé non créée', error instanceof Error ? error.message : '');
    off.add(name);
    return { status: 'off' };
  }
}

/** La clé `name` ; `create` la fabrique si elle n'existe pas encore. Ne lève jamais d'erreur. */
export async function loadCipher(name: CipherName, create: boolean): Promise<CipherLookup> {
  const known = ready.get(name);
  if (known) return { status: 'ready', cipher: known };
  if (!create) return lookup(name, false);
  // Une seule fabrication à la fois : deux écritures simultanées ne doivent pas tirer deux clés.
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
  off.clear();
  for (const name of ['data', 'papers'] as const) {
    try {
      await SecureStore.deleteItemAsync(KEY_NAME[name], options(name));
    } catch {
      // Coffre indisponible : rien de plus à faire.
    }
  }
}
