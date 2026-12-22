/**
 * Codes-barres d'une image, dans l'app : le lecteur du téléphone (jumeau web : `imageBarcode.web.ts`).
 * iOS ne lit QUE les QR codes dans une image.
 */
import { scanFromURLAsync, type BarcodeType } from 'expo-camera';

export interface ImageBarcode {
  type: string;
  data: string;
}

const SCAN_TYPES: BarcodeType[] = ['qr', 'aztec', 'pdf417', 'code128', 'datamatrix', 'code39', 'ean13'];

/** Codes trouvés dans l'image (`uri` complète). Peut lever une erreur (image illisible). */
export async function readImageBarcodes(uri: string): Promise<ImageBarcode[]> {
  const found = await scanFromURLAsync(uri, SCAN_TYPES);
  return found.map((code) => ({ type: String(code.type), data: code.data }));
}
