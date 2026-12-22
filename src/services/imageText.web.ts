/**
 * Texte d'une capture d'écran ou d'une photo, lu DANS LE NAVIGATEUR : l'image n'est envoyée nulle part.
 * Le lecteur (Tesseract, licence Apache 2.0) est hébergé avec l'app, dans `public/ocr/` ; il n'est
 * chargé (environ 5 Mo) qu'à la première image, puis gardé par le navigateur.
 */
import { uriFor } from './files';

export const CAN_READ_IMAGE_TEXT = true;

/** Au-delà, la lecture est plus lente sans être meilleure, et un iPhone manque vite de mémoire. */
const MAX_WIDTH = 1600;
const MAX_PIXELS = 6_000_000;
/** Une image qui bloque ne doit pas retenir toutes les autres. */
const TIMEOUT_MS = 60_000;
/** Lecteur inutilisé : on rend la mémoire au téléphone. */
const IDLE_MS = 20_000;

interface OcrWorker {
  recognize(image: HTMLCanvasElement): Promise<{ data: { text: string } }>;
  terminate(): Promise<unknown>;
}

interface OcrLibrary {
  createWorker(language: string, engine: number, options: Record<string, unknown>): Promise<OcrWorker>;
}

declare global {
  interface Window {
    Tesseract?: OcrLibrary;
  }
}

/** Dossier du lecteur, sous l'adresse du site (« /bagagang » sur GitHub Pages). */
function assetsUrl(): string {
  const script = document.querySelector<HTMLScriptElement>('script[src*="/_expo/"]');
  const base = script ? script.src.slice(0, script.src.indexOf('/_expo/')) : window.location.origin;
  return `${base}/ocr`;
}

let library: Promise<OcrLibrary> | null = null;

function loadLibrary(): Promise<OcrLibrary> {
  library ??= new Promise<OcrLibrary>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `${assetsUrl()}/tesseract.min.js`;
    script.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('ocr: lecteur absent')));
    script.onerror = () => reject(new Error('ocr: lecteur non chargé'));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    // Réseau coupé : on réessaiera à la prochaine image.
    library = null;
    throw error;
  });
  return library;
}

let worker: Promise<OcrWorker> | null = null;
let idle: ReturnType<typeof setTimeout> | undefined;

function openWorker(): Promise<OcrWorker> {
  worker ??= loadLibrary()
    .then((ocr) => {
      const base = assetsUrl();
      // Tout vient de notre site : sans ces adresses, le lecteur irait chercher ses fichiers ailleurs.
      return ocr.createWorker('fra', 1, {
        workerPath: `${base}/worker.min.js`,
        workerBlobURL: false,
        corePath: `${base}/tesseract-core-simd-lstm.wasm.js`,
        langPath: base,
        gzip: true,
        errorHandler: (error: unknown) => console.warn('[ocr]', error),
      });
    })
    .catch((error: unknown) => {
      worker = null;
      throw error;
    });
  return worker;
}

function closeWorker(): void {
  const current = worker;
  worker = null;
  void current?.then((open) => open.terminate()).catch(() => undefined);
}

function withTimeout<T>(task: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('ocr: trop long')), TIMEOUT_MS);
    task.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

/** Image à une taille raisonnable ; un écran en mode sombre est inversé (texte noir sur fond clair). */
async function prepare(uri: string): Promise<HTMLCanvasElement> {
  const image = new Image();
  image.src = uri;
  await image.decode();
  const { naturalWidth: width, naturalHeight: height } = image;
  const scale = Math.min(1, MAX_WIDTH / width, Math.sqrt(MAX_PIXELS / (width * height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('ocr: dessin impossible');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  let light = 0;
  let counted = 0;
  for (let i = 0; i < data.length; i += 4 * 97) {
    light += 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2];
    counted += 1;
  }
  if (light / counted < 100) {
    for (let i = 0; i < data.length; i += 4) {
      data[i] = 255 - data[i];
      data[i + 1] = 255 - data[i + 1];
      data[i + 2] = 255 - data[i + 2];
    }
    context.putImageData(pixels, 0, 0);
  }
  return canvas;
}

let queue: Promise<unknown> = Promise.resolve();

async function read(relativePath: string): Promise<string> {
  const uri = uriFor(relativePath);
  if (!uri) return '';
  clearTimeout(idle);
  try {
    const canvas = await prepare(uri);
    const { data } = await withTimeout(openWorker().then((open) => open.recognize(canvas)));
    // Rend tout de suite la mémoire de l'image (Safari la garde longtemps sinon).
    canvas.width = 0;
    canvas.height = 0;
    return data.text;
  } catch (error) {
    console.warn('[ocr] lecture impossible', error);
    closeWorker();
    return '';
  } finally {
    idle = setTimeout(closeWorker, IDLE_MS);
  }
}

/** Texte lu dans une image rangée dans l'app (une à la fois). Vide si rien n'est lisible ; ne lève jamais d'erreur. */
export function readImageText(relativePath: string): Promise<string> {
  const next = queue.then(() => read(relativePath));
  queue = next;
  return next;
}
