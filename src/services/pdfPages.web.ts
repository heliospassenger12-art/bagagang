/**
 * Un PDF dessiné page par page DANS LE NAVIGATEUR : le billet n'est envoyé nulle part. Un onglet à part ne va pas : une app
 * posée sur l'écran d'accueil d'un iPhone n'en ouvre pas de fiable, et le site refuse tout cadre (`web-security.mjs`).
 * Le lecteur (pdf.js de Mozilla, Apache 2.0) est hébergé avec l'app, dans `public/pdf/`. Il est chargé au premier PDF, puis
 * gardé sur le téléphone (`sw.js`) : le billet s'ouvre aussi dans une gare sans réseau.
 */
import { drawingScale } from '@/domain/pageZoom';

import type { PdfDrawing, PdfJob, PdfPage } from './pdfPages';
import { siteUrl } from './siteUrl';

export type { PdfDrawing, PdfJob, PdfPage } from './pdfPages';

const PDF_VERSION = '6.5.438';
/** Un billet tient en quelques pages ; au-delà (un guide de 200 pages), « Partager ou enregistrer » donne le reste. */
const MAX_PAGES = 30;
/** Navigateur trop ancien pour ce lecteur : il ne répond jamais. */
const LOAD_TIMEOUT_MS = 20_000;

interface Viewport {
  width: number;
  height: number;
}

interface PdfDocument {
  numPages: number;
  getPage(number: number): Promise<{
    getViewport(options: { scale: number }): Viewport;
    render(options: { canvas: HTMLCanvasElement; viewport: Viewport; background: string }): { promise: Promise<void> };
    cleanup(): void;
  }>;
}

interface PdfLibrary {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(options: Record<string, unknown>): { promise: Promise<PdfDocument>; destroy(): Promise<void> };
}

declare global {
  interface Window {
    bagagangPdf?: PdfLibrary;
  }
}

const folder = () => siteUrl(`pdf/${PDF_VERSION}`);

let library: Promise<PdfLibrary> | null = null;

function loadLibrary(): Promise<PdfLibrary> {
  library ??= new Promise<PdfLibrary>((resolve, reject) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = `${folder()}/lecteur.js`;
    const timer = setTimeout(() => reject(new Error('pdf: lecteur sans réponse')), LOAD_TIMEOUT_MS);
    script.onload = () => {
      clearTimeout(timer);
      if (window.bagagangPdf) resolve(window.bagagangPdf);
      else reject(new Error('pdf: navigateur trop ancien'));
    };
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error('pdf: lecteur non chargé'));
    };
    document.head.appendChild(script);
  })
    .then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = `${folder()}/pdf.worker.js`;
      return pdfjs;
    })
    .catch((error: unknown) => {
      // Réseau coupé : on réessaiera au prochain billet.
      library = null;
      throw error;
    });
  return library;
}

let kept = false;

export function keepPdfReader(): void {
  if (kept || typeof navigator === 'undefined' || !navigator.onLine) return;
  kept = true;
  // Un instant plus tard : la page du billet s'affiche d'abord.
  setTimeout(() => {
    for (const name of ['lecteur.js', 'pdf.js', 'pdf.worker.js']) {
      void fetch(`${folder()}/${name}`).catch(() => {
        kept = false;
      });
    }
  }, 1500);
}

function toImage(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export async function drawPdf(uri: string, { onPage, stopped }: PdfJob): Promise<PdfDrawing> {
  let task: ReturnType<PdfLibrary['getDocument']> | null = null;
  try {
    const [pdfjs, data] = await Promise.all([loadLibrary(), fetch(uri).then((response) => response.arrayBuffer())]);
    if (stopped()) return 'done';
    const base = folder();
    // Tout vient de notre site, et rien de ce que le PDF voudrait lancer ne s'exécute.
    task = pdfjs.getDocument({
      data: new Uint8Array(data),
      cMapUrl: `${base}/cmaps/`,
      iccUrl: `${base}/iccs/`,
      standardFontDataUrl: `${base}/standard_fonts/`,
      wasmUrl: `${base}/wasm/`,
      disableWorkerRendering: true,
      enableXfa: false,
      verbosity: 0,
    });
    const pdf = await task.promise;
    const total = Math.min(pdf.numPages, MAX_PAGES);
    for (let number = 1; number <= total && !stopped(); number += 1) {
      const page = await pdf.getPage(number);
      const size = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: drawingScale(size, Math.min(window.innerWidth, 900), window.devicePixelRatio) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      await page.render({ canvas, viewport, background: '#ffffff' }).promise;
      const image = await toImage(canvas);
      // Un iPhone ne rend la mémoire d'un dessin que s'il n'a plus de taille.
      canvas.width = 0;
      canvas.height = 0;
      page.cleanup();
      if (!image) return 'failed';
      if (!stopped()) onPage({ uri: URL.createObjectURL(image), width: size.width, height: size.height }, total);
    }
    return 'done';
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') return 'locked';
    console.warn('[pdf] affichage impossible', error instanceof Error ? error.message : '');
    return 'failed';
  } finally {
    void task?.destroy().catch(() => undefined);
  }
}

export function dropPages(pages: readonly PdfPage[]): void {
  pages.forEach((page) => URL.revokeObjectURL(page.uri));
}
