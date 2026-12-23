/**
 * Codes-barres rangés dans un PDF, lus DANS LE NAVIGATEUR : rien n'est envoyé nulle part.
 * On sort les images du fichier (`extractPdfImages`) et on les donne au lecteur de codes.
 * Limite, à dire : un code DESSINÉ dans la page (traits ou police) n'est pas une image, il n'est pas vu.
 */
import { extractPdfImages, type PdfImage } from '@/domain/pdfText';

import { readImageBarcodes, type ImageBarcode } from './imageBarcode';
import { inflateBytes, MAX_PDF_BYTES, readBytes } from './pdfText';

/** Un petit code (un pixel par case) est agrandi pour être lisible, avec une marge blanche autour. */
const MIN_SIDE = 600;
const MAX_TRIED = 12;

function canvasOf(image: PdfImage): HTMLCanvasElement {
  const source = document.createElement('canvas');
  source.width = image.width;
  source.height = image.height;
  const pixels = new ImageData(image.width, image.height);
  for (let index = 0; index < image.data.length; index += 1) {
    const gray = image.data[index]!;
    pixels.data[index * 4] = gray;
    pixels.data[index * 4 + 1] = gray;
    pixels.data[index * 4 + 2] = gray;
    pixels.data[index * 4 + 3] = 255;
  }
  source.getContext('2d')?.putImageData(pixels, 0, 0);
  const scale = Math.max(1, Math.min(12, Math.ceil(MIN_SIDE / Math.max(image.width, image.height))));
  const margin = Math.round(Math.max(image.width, image.height) * scale * 0.08);
  const canvas = document.createElement('canvas');
  canvas.width = image.width * scale + margin * 2;
  canvas.height = image.height * scale + margin * 2;
  const context = canvas.getContext('2d');
  if (context) {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    // Agrandi sans lissage : les cases du code restent nettes.
    context.imageSmoothingEnabled = false;
    context.drawImage(source, margin, margin, image.width * scale, image.height * scale);
  }
  source.width = 0;
  return canvas;
}

async function urlOf(image: PdfImage): Promise<string> {
  if (image.kind === 'jpeg') return URL.createObjectURL(new Blob([image.data as BlobPart], { type: 'image/jpeg' }));
  const canvas = canvasOf(image);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  canvas.width = 0;
  if (!blob) throw new Error('codes: image illisible');
  return URL.createObjectURL(blob);
}

/** Codes trouvés dans les images du PDF (`uri` complète) : ceux de la première image qui en contient. */
export async function readPdfBarcodes(uri: string): Promise<ImageBarcode[]> {
  const bytes = await readBytes(uri);
  if (bytes.length === 0 || bytes.length > MAX_PDF_BYTES) return [];
  // Les petites images d'abord : un code-barres pèse peu, une photo de fond beaucoup.
  const images = extractPdfImages(bytes, inflateBytes)
    .sort((a, b) => a.width * a.height - b.width * b.height)
    .slice(0, MAX_TRIED);
  for (const image of images) {
    let url: string | null = null;
    try {
      url = await urlOf(image);
      const codes = (await readImageBarcodes(url)).filter((code) => code.data.length > 0);
      if (codes.length > 0) return codes;
    } catch {
      // image illisible : on essaie la suivante
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }
  return [];
}
