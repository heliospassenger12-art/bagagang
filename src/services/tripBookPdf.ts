/**
 * Le livre du voyage en PDF, sur téléphone : la page HTML (`tripBookHtml`) passe par l'imprimante du système.
 * Dans un navigateur : `tripBookPdf.web.ts`. Rien n'est envoyé : le fichier reste ici jusqu'à « Partager ».
 */
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Print from 'expo-print';

import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';

import { jpegDataUri } from '@/domain/postcardPrint';
import { BOOK_PAGE, bookFileName, PRINT_PAPER, type BookPage } from '@/domain/tripBook';
import { tripBookHtml } from '@/domain/tripBookHtml';
import type { ID } from '@/domain/types';
import { STICKER_PICTURES } from '@/ui/stickers';

import { renamePdf } from './tripBooklet';

export interface TripBookJob {
  pages: readonly BookPage[];
  /** Adresse de chaque photo sur l'appareil. */
  photos: ReadonlyMap<ID, string>;
  /** L'illustration du voyage. */
  cover: number;
  /** Vide pour l'imprimeur : le fichier ne dit pas de quel voyage il vient. */
  tripName: string;
  title: string;
  /** Pour un imprimeur (`printerBook`) : A4 exact et images plus fines. */
  printer: boolean;
}

/** Plus grand côté des photos glissées dans la page : net sur A4, sans saturer la mémoire. */
const PHOTO_EDGE = 1200;
/** Chez un imprimeur, une photo pleine page demande plus de détails : tout ce que l'app garde. */
const PRINTER_EDGE = 2048;

async function photoData(uri: string, edge: number): Promise<string | null> {
  const context = ImageManipulator.manipulate(uri, { maxWidth: edge, maxHeight: edge });
  const image = await context.renderAsync();
  try {
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    if (saved.base64) return jpegDataUri(saved.base64);
    return null;
  } finally {
    image.release();
    context.release();
  }
}

async function assetData(source: number, mime: string): Promise<string | null> {
  const asset = await Asset.fromModule(source).downloadAsync();
  return asset.localUri ? `data:${mime};base64,${await new File(asset.localUri).base64()}` : null;
}

/** Fabrique le PDF et rend son adresse, ou `null`. */
export async function makeTripBook(job: TripBookJob, onProgress: (done: number, total: number) => void): Promise<string | null> {
  try {
    const pictures = new Map<string, string | null>();
    const wanted = new Map<string, () => Promise<string | null>>();
    for (const element of job.pages.flatMap((page) => page.elements)) {
      if (element.kind === 'photo') wanted.set(element.mediaId, async () => (job.photos.has(element.mediaId) ? photoData(job.photos.get(element.mediaId)!, job.printer ? PRINTER_EDGE : PHOTO_EDGE) : null));
      if (element.kind === 'sticker') wanted.set(element.sticker, () => assetData(STICKER_PICTURES[element.sticker] as number, 'image/webp'));
      if (element.kind === 'cover') wanted.set('cover', () => assetData(job.cover, 'image/webp'));
    }
    let done = 0;
    // L'une après l'autre : décoder plusieurs grandes photos à la fois sature la mémoire.
    for (const [key, read] of wanted) {
      pictures.set(key, await read().catch(() => null));
      onProgress((done += 1), wanted.size + 1);
    }
    const html = tripBookHtml(job.pages, {
      font: await assetData(Fredoka_700Bold as number, 'font/ttf').catch(() => null),
      of: (element) => pictures.get(element.kind === 'photo' ? element.mediaId : element.kind === 'sticker' ? element.sticker : 'cover') ?? null,
    });
    const printed = await Print.printToFileAsync({ html, ...(job.printer ? PRINT_PAPER : BOOK_PAGE), margins: { top: 0, right: 0, bottom: 0, left: 0 } });
    return await renamePdf(printed.uri, bookFileName(job.tripName, job.title));
  } catch (error) {
    console.warn('[livre] PDF impossible', error instanceof Error ? error.message : '');
    return null;
  }
}

/** Oublie un livre devenu inutile (sur téléphone, le système vide lui-même son cache). */
export function dropTripBook(uri: string): void {
  void uri;
}
