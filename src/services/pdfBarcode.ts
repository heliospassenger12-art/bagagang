/**
 * Codes-barres rangés dans un PDF, dans l'app : pas encore lus (il faudrait dessiner l'image, ce que
 * seul le navigateur sait faire sans module natif). Jumeau web : `pdfBarcode.web.ts`.
 */
import type { ImageBarcode } from './imageBarcode';

export async function readPdfBarcodes(_uri: string): Promise<ImageBarcode[]> {
  return [];
}
