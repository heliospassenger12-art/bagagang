/**
 * Les fichiers de l'app dans un navigateur (photos, billets, images des cartes). Une adresse `blob:` meurt quand la page
 * se ferme : on garde donc le fichier dans la base du navigateur (IndexedDB), CHIFFRÉ avec la clé des données
 * (`cipher.web.ts`), sous le même chemin relatif que sur téléphone. Il ne quitte pas l'appareil.
 *
 * Lire et déchiffrer prend un instant : `peek` rend l'adresse si elle est prête, sinon lance la lecture et `onReady`
 * prévient quand le fichier est là. « Mes papiers » ne passent pas par ici (rien n'en est gardé sur le site).
 */
import { loadCipher } from '@/data/cipher';
import type { Cipher } from '@/data/cipherTypes';

/** Au-delà, chiffrer d'un bloc saturerait la mémoire d'un téléphone : le fichier ne reste que le temps de la page. */
export const MAX_KEPT_BYTES = 60 * 1024 * 1024;

export interface KeptFile {
  sealed: Uint8Array;
  type: string;
}

/** Le rangement, remplaçable dans les tests. */
export interface FileBox {
  get(path: string): Promise<KeptFile | undefined>;
  put(path: string, file: KeptFile): Promise<void>;
  remove(path: string): Promise<void>;
  clear(): Promise<void>;
}

interface Tools {
  box: FileBox;
  cipher: () => Promise<Cipher | null>;
  toUrl: (bytes: Uint8Array, type: string) => string;
  dropUrl: (url: string) => void;
  onReady: () => void;
}

export function createWebFiles({ box, cipher, toUrl, dropUrl, onReady }: Tools) {
  const urls = new Map<string, string>();
  const loading = new Map<string, Promise<string | null>>();
  /** Chemins sans fichier ici (photo restée sur le téléphone d'un autre) : on ne les cherche qu'une fois. */
  const absent = new Set<string>();
  /** Change quand tout est effacé : une lecture commencée avant ne remet rien à l'écran. */
  let age = 0;

  async function read(path: string): Promise<string | null> {
    const born = age;
    const kept = await box.get(path);
    if (!kept) {
      absent.add(path);
      return null;
    }
    const key = await cipher();
    if (!key) return null;
    const bytes = await key.openBytes(kept.sealed);
    if (born !== age || absent.has(path)) return null;
    const url = toUrl(bytes, kept.type);
    urls.set(path, url);
    onReady();
    return url;
  }

  /** L'adresse du fichier, une fois lu ; `null` s'il n'est pas ici ou ne se lit pas. */
  function load(path: string): Promise<string | null> {
    const known = urls.get(path);
    if (known) return Promise.resolve(known);
    if (absent.has(path)) return Promise.resolve(null);
    let work = loading.get(path);
    if (!work) {
      work = read(path)
        .catch((error: unknown) => {
          console.warn('[fichiers] lecture impossible', error instanceof Error ? error.message : '');
          absent.add(path);
          return null;
        })
        .finally(() => loading.delete(path));
      loading.set(path, work);
    }
    return work;
  }

  return {
    load,
    peek(path: string): string | null {
      const known = urls.get(path);
      if (!known) void load(path);
      return known ?? null;
    },
    /** Garde un fichier. `false` : pas de place, trop lourd, ou navigateur qui refuse. */
    async keep(path: string, bytes: Uint8Array, type: string): Promise<boolean> {
      if (bytes.length === 0 || bytes.length > MAX_KEPT_BYTES) return false;
      try {
        const born = age;
        const key = await cipher();
        // Jamais en clair : sans clé, le fichier ne reste que le temps de la page.
        if (!key) return false;
        await box.put(path, { sealed: await key.sealBytes(bytes), type });
        if (born !== age) {
          await box.remove(path);
          return false;
        }
        absent.delete(path);
        urls.set(path, toUrl(bytes, type));
        return true;
      } catch (error) {
        console.warn('[fichiers] fichier non gardé', error instanceof Error ? error.message : '');
        return false;
      }
    },
    async remove(path: string): Promise<void> {
      absent.add(path);
      const url = urls.get(path);
      urls.delete(path);
      if (url) dropUrl(url);
      await box.remove(path);
    },
    async clear(): Promise<void> {
      age += 1;
      urls.forEach(dropUrl);
      urls.clear();
      absent.clear();
      await box.clear();
    },
  };
}

const DB_NAME = 'bagagang-fichiers';
const STORE = 'fichiers';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('base du navigateur indisponible'));
    request.onblocked = () => reject(new Error('base du navigateur bloquée'));
  });
}

async function transact<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const request = work(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error ?? new Error('base du navigateur en erreur'));
      transaction.onabort = () => reject(transaction.error ?? new Error('plus de place'));
    });
  } finally {
    database.close();
  }
}

const browserBox: FileBox = {
  get: (path) => transact<KeptFile | undefined>('readonly', (store) => store.get(path)),
  put: async (path, file) => {
    await transact('readwrite', (store) => store.put(file, path));
  },
  remove: async (path) => {
    await transact('readwrite', (store) => store.delete(path));
  },
  clear: async () => {
    await transact('readwrite', (store) => store.clear());
  },
};

const readyListeners = new Set<() => void>();
let announced = false;
let version = 0;

/** Prévient quand des fichiers viennent d'être lus (plusieurs d'un coup : un seul signal). */
export function onWebFilesReady(listener: () => void): () => void {
  readyListeners.add(listener);
  return () => readyListeners.delete(listener);
}

/** Change à chaque arrivée de fichiers. */
export const webFilesVersion = (): number => version;

export const webFiles = createWebFiles({
  box: browserBox,
  cipher: async () => {
    const found = await loadCipher('data', true);
    return found.status === 'ready' ? found.cipher : null;
  },
  toUrl: (bytes, type) => URL.createObjectURL(new Blob([bytes as BlobPart], { type })),
  dropUrl: (url) => URL.revokeObjectURL(url),
  onReady: () => {
    if (announced) return;
    announced = true;
    setTimeout(() => {
      announced = false;
      version += 1;
      readyListeners.forEach((listener) => listener());
    }, 30);
  },
});

/** Demande au navigateur de ne pas faire le ménage tout seul dans ce qui est gardé (il peut refuser). */
export function askToStay(): void {
  if (typeof navigator !== 'undefined') void navigator.storage?.persist?.().catch(() => undefined);
}
