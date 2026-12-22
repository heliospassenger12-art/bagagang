/**
 * Codes-barres d'une image, lus DANS LE NAVIGATEUR : l'image n'est envoyée nulle part.
 * Le lecteur (ZXing, licence MIT) est hébergé avec l'app, dans `public/codes/` ; il n'est chargé
 * (environ 1 Mo) qu'à la première image. Celui d'expo-camera irait le chercher sur un autre site,
 * ce que la liste blanche du site interdit.
 */
import { siteUrl } from './siteUrl';

export interface ImageBarcode {
  type: string;
  data: string;
}

/** Noms de ZXing → ceux du reste de l'app. */
const FORMATS: Readonly<Record<string, string>> = {
  QRCode: 'qr',
  QRCodeModel2: 'qr',
  Aztec: 'aztec',
  AztecCode: 'aztec',
  PDF417: 'pdf417',
  Code128: 'code128',
  DataMatrix: 'datamatrix',
  Code39: 'code39',
  Code39Std: 'code39',
  EAN13: 'ean13',
};
const WANTED = ['QRCode', 'Aztec', 'PDF417', 'Code128', 'DataMatrix', 'Code39', 'EAN13'];

/** Un code reste lisible à cette taille, et un iPhone manque vite de mémoire. */
const MAX_SIDE = 2400;
const TIMEOUT_MS = 20_000;
/** Lecteur inutilisé : on rend la mémoire au téléphone. */
const IDLE_MS = 20_000;

let worker: Worker | null = null;
let idle: ReturnType<typeof setTimeout> | undefined;
let nextId = 0;

function closeWorker(): void {
  worker?.terminate();
  worker = null;
}

async function pixelsOf(uri: string): Promise<ImageData> {
  const image = new Image();
  image.src = uri;
  await image.decode();
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('codes: dessin impossible');
  // Fond blanc : un code noir sur fond transparent deviendrait noir sur noir.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  canvas.width = 0;
  canvas.height = 0;
  return pixels;
}

function ask(image: ImageData): Promise<ImageBarcode[]> {
  const open = (worker ??= new Worker(siteUrl('codes/worker.js')));
  const id = (nextId += 1);
  return new Promise((resolve, reject) => {
    const end = () => {
      clearTimeout(timer);
      open.removeEventListener('message', onMessage);
      open.removeEventListener('error', onError);
    };
    const fail = (reason: string) => {
      end();
      closeWorker();
      reject(new Error(`codes: ${reason}`));
    };
    const onError = () => fail('lecteur non chargé');
    const onMessage = (event: MessageEvent<{ id: number; codes?: ImageBarcode[]; error?: string }>) => {
      if (event.data.id !== id) return;
      if (event.data.error || !event.data.codes) return fail(event.data.error ?? 'réponse vide');
      end();
      resolve(event.data.codes.map((code) => ({ type: FORMATS[code.type] ?? code.type, data: code.data })));
    };
    const timer = setTimeout(() => fail('trop long'), TIMEOUT_MS);
    open.addEventListener('message', onMessage);
    open.addEventListener('error', onError);
    open.postMessage({ id, image, formats: WANTED }, [image.data.buffer]);
  });
}

let queue: Promise<unknown> = Promise.resolve();

/** Codes trouvés dans l'image (`uri` complète), une image à la fois. Peut lever une erreur (image illisible). */
export function readImageBarcodes(uri: string): Promise<ImageBarcode[]> {
  const next = queue.then(async () => {
    clearTimeout(idle);
    try {
      return await ask(await pixelsOf(uri));
    } catch (error) {
      console.warn('[codes] lecture impossible', error);
      throw error;
    } finally {
      idle = setTimeout(closeWorker, IDLE_MS);
    }
  });
  queue = next.catch(() => undefined);
  return next;
}
