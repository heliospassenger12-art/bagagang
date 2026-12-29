/**
 * Le livre du voyage en PDF, dans un navigateur : chaque page est dessinée (`<canvas>`), puis rangée dans un PDF écrit à
 * la main (`pdfWriter.ts`). Tout se passe sur l'appareil : rien n'est envoyé.
 */
import { Asset } from 'expo-asset';

import { imagePdf, type PdfImagePage } from '@/domain/pdfWriter';
import { BOOK_BLEED, BOOK_COLORS, BOOK_PAGE, raysPath, type BookElement, type BookPage } from '@/domain/tripBook';
import { brand } from '@/ui/brand';
import { STICKER_PICTURES } from '@/ui/stickers';

import { loadImage, wrap } from './canvasTools';
import type { TripBookJob } from './tripBookPdf';

export type { TripBookJob };

/** 200 points par pouce : net chez soi. Un imprimeur en demande 300, et prévient en dessous. */
const HOME_SCALE = 200 / 72;
const PRINTER_SCALE = 300 / 72;
const JPEG_QUALITY = 0.86;

type Pictures = (element: Extract<BookElement, { kind: 'photo' | 'cover' | 'sticker' }>) => Promise<HTMLImageElement | null>;

function drawCovering(ctx: CanvasRenderingContext2D, image: HTMLImageElement, w: number, h: number): void {
  const zoom = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const [sw, sh] = [w / zoom, h / zoom];
  ctx.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
}

async function drawElement(ctx: CanvasRenderingContext2D, element: BookElement, pictures: Pictures): Promise<void> {
  const { x, y, w, h } = element;
  const image = element.kind === 'photo' || element.kind === 'cover' || element.kind === 'sticker' ? await pictures(element) : null;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(((element.tilt ?? 0) * Math.PI) / 180);
  ctx.translate(-w / 2, -h / 2);
  switch (element.kind) {
    case 'rect':
      ctx.globalAlpha = element.opacity ?? 1;
      ctx.fillStyle = element.color;
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, element.radius ?? 0);
      ctx.fill();
      break;
    case 'rays': {
      const light = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      light.addColorStop(0, element.color);
      light.addColorStop(1, `${element.color}00`);
      ctx.globalAlpha = element.strength;
      ctx.fillStyle = light;
      ctx.fill(new Path2D(raysPath(w)));
      break;
    }
    case 'code':
      ctx.scale(w / element.cells, h / element.cells);
      ctx.fillStyle = element.color;
      ctx.fill(new Path2D(element.path));
      break;
    case 'text': {
      ctx.font = `700 ${element.size}px ${brand.fontFamily}, sans-serif`;
      ctx.fillStyle = element.color;
      ctx.textBaseline = 'middle';
      ctx.textAlign = element.align;
      wrap(ctx, element.text, w, element.lines).forEach((line, index) => ctx.fillText(line, element.align === 'center' ? w / 2 : 0, (index + 0.5) * element.size * 1.2));
      break;
    }
    default:
      if (image) {
        if (element.kind === 'sticker') ctx.drawImage(image, 0, 0, w, h);
        else drawCovering(ctx, image, w, h);
      } else if (element.kind === 'photo') {
        ctx.fillStyle = BOOK_COLORS.cream;
        ctx.fillRect(0, 0, w, h);
      }
  }
  ctx.restore();
}

async function drawPage(canvas: HTMLCanvasElement, page: BookPage, scale: number, pictures: Pictures): Promise<PdfImagePage> {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas indisponible');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = page.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  for (const element of page.elements) await drawElement(ctx, element, pictures);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
  if (!blob) throw new Error('page non dessinée');
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
}

/** Fabrique le PDF et rend son adresse `blob:` (à libérer avec `dropTripBook`), ou `null`. */
export async function makeTripBook(job: TripBookJob, onProgress: (done: number, total: number) => void): Promise<string | null> {
  // Une seule toile, réutilisée : Safari limite la mémoire des canvas.
  const canvas = document.createElement('canvas');
  const sheet = job.sheet ?? BOOK_PAGE;
  const scale = job.sheet ? PRINTER_SCALE : HOME_SCALE;
  canvas.width = Math.round(sheet.width * scale);
  canvas.height = Math.round(sheet.height * scale);
  const drawings = new Map<string, Promise<HTMLImageElement | null>>();
  const drawing = (key: string, source: number) => {
    const known = drawings.get(key) ?? loadImage(Asset.fromModule(source).uri).catch(() => null);
    drawings.set(key, known);
    return known;
  };
  const pictures: Pictures = async (element) => {
    if (element.kind === 'sticker') return drawing(element.sticker, STICKER_PICTURES[element.sticker] as number);
    if (element.kind === 'cover') return drawing('cover', job.cover);
    // Les photos ne sont pas gardées d'une page à l'autre.
    const uri = job.photos.get(element.mediaId);
    return uri ? loadImage(uri).catch(() => null) : null;
  };
  try {
    await document.fonts.load(`700 40px ${brand.fontFamily}`).catch(() => undefined);
    const drawn: PdfImagePage[] = [];
    for (const page of job.pages) {
      drawn.push(await drawPage(canvas, page, scale, pictures));
      onProgress(drawn.length, job.pages.length);
    }
    return URL.createObjectURL(new Blob(imagePdf(drawn, sheet, `${job.tripName} - ${job.title}`, job.sheet ? BOOK_BLEED : 0) as BlobPart[], { type: 'application/pdf' }));
  } catch (error) {
    console.warn('[livre] PDF impossible', error instanceof Error ? error.message : '');
    return null;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export function dropTripBook(uri: string): void {
  URL.revokeObjectURL(uri);
}
