/**
 * Où l'app range la session du compte (ce qui prouve au serveur qui vous êtes).
 *
 * - iPhone / Android : dans le coffre du téléphone (Trousseau iOS, Keystore Android), chiffré par
 *   le système. Réglage « cet appareil seulement » : la session ne part ni dans une sauvegarde ni
 *   vers un autre téléphone.
 * - Navigateur : le stockage du site (il n'existe pas de coffre).
 *
 * Le coffre conseille de petites valeurs : la session est découpée en morceaux
 * (`<clé>.0`, `<clé>.1`… et `<clé>.n` = leur nombre). Une session rangée par une ancienne version
 * (stockage ordinaire) est déplacée dans le coffre à la première lecture.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Taille d'un morceau, en caractères (au pire 3 octets chacun : sous les 2048 octets conseillés). */
const CHUNK = 600;
/** Garde-fou : une session ne fait jamais autant de morceaux. */
const MAX_CHUNKS = 64;

export interface SessionStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

function options(): SecureStore.SecureStoreOptions {
  return { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
}

/** Le coffre n'accepte que lettres, chiffres, point, tiret et tiret bas dans ses noms. */
function vaultKey(key: string): string {
  return key.replace(/[^A-Za-z0-9._-]/g, '_');
}

/** Découpe sans jamais couper un caractère en deux (émoji…). */
export function splitForVault(value: string, size = CHUNK): string[] {
  const parts: string[] = [];
  let start = 0;
  while (start < value.length) {
    let end = Math.min(start + size, value.length);
    const last = value.charCodeAt(end - 1);
    if (end < value.length && last >= 0xd800 && last <= 0xdbff) end -= 1;
    parts.push(value.slice(start, end));
    start = end;
  }
  return parts;
}

async function countOf(name: string): Promise<number> {
  const raw = await SecureStore.getItemAsync(`${name}.n`, options());
  const count = raw === null ? 0 : Number(raw);
  return Number.isInteger(count) && count > 0 && count <= MAX_CHUNKS ? count : 0;
}

async function readVault(name: string): Promise<string | null> {
  const count = await countOf(name);
  if (count === 0) return null;
  const parts = await Promise.all(
    Array.from({ length: count }, (_, index) => SecureStore.getItemAsync(`${name}.${index}`, options())),
  );
  // Un morceau manquant : valeur inutilisable, on fait comme s'il n'y avait rien.
  return parts.every((part): part is string => typeof part === 'string') ? parts.join('') : null;
}

async function clearVault(name: string, from = 0): Promise<void> {
  const count = await countOf(name);
  for (let index = from; index < count; index += 1) {
    await SecureStore.deleteItemAsync(`${name}.${index}`, options());
  }
  if (from === 0) await SecureStore.deleteItemAsync(`${name}.n`, options());
}

async function writeVault(name: string, value: string): Promise<void> {
  const parts = splitForVault(value);
  if (parts.length > MAX_CHUNKS) throw new Error('valeur trop longue pour le coffre');
  const before = await countOf(name);
  for (let index = 0; index < parts.length; index += 1) {
    await SecureStore.setItemAsync(`${name}.${index}`, parts[index], options());
  }
  await SecureStore.setItemAsync(`${name}.n`, String(parts.length), options());
  for (let index = parts.length; index < before; index += 1) {
    await SecureStore.deleteItemAsync(`${name}.${index}`, options());
  }
}

/** Rangement dans le coffre du téléphone, avec reprise de l'ancien rangement. */
export const vaultStorage: SessionStorage = {
  async getItem(key) {
    const name = vaultKey(key);
    try {
      const stored = await readVault(name);
      if (stored !== null) return stored;
      // Session rangée par une ancienne version : on la déplace dans le coffre.
      const legacy = await AsyncStorage.getItem(key);
      if (legacy === null) return null;
      await writeVault(name, legacy);
      await AsyncStorage.removeItem(key);
      return legacy;
    } catch (error) {
      console.warn('[session] coffre illisible', error instanceof Error ? error.message : '');
      return AsyncStorage.getItem(key);
    }
  },
  async setItem(key, value) {
    const name = vaultKey(key);
    try {
      await writeVault(name, value);
      await AsyncStorage.removeItem(key);
    } catch (error) {
      // Coffre indisponible : on garde la connexion plutôt que de bloquer la personne.
      console.warn('[session] coffre indisponible', error instanceof Error ? error.message : '');
      await AsyncStorage.setItem(key, value);
    }
  },
  async removeItem(key) {
    const name = vaultKey(key);
    try {
      await clearVault(name);
    } catch (error) {
      console.warn('[session] coffre indisponible', error instanceof Error ? error.message : '');
    }
    await AsyncStorage.removeItem(key);
  },
};

/** Le rangement de la session pour cet appareil. */
export function sessionStorage(): SessionStorage {
  return Platform.OS === 'web' ? AsyncStorage : vaultStorage;
}
