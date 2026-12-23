/**
 * Lecture du texte d'un PDF rangé dans l'app (billet, confirmation de réservation). Tout se passe
 * SUR LE TÉLÉPHONE : le fichier n'est envoyé nulle part. La lecture elle-même est dans
 * `src/domain/pdfText.ts` ; ici on lit le fichier et on fournit la décompression.
 */
import { File } from 'expo-file-system';
import { Inflate } from 'pako';
import { Platform } from 'react-native';

import { extractPdfText, type PdfText } from '@/domain/pdfText';

import { uriFor } from './files';

/** Une confirmation pèse quelques centaines de Ko : au-delà, c'est un scan (sans texte à lire). */
export const MAX_PDF_BYTES = 8 * 1024 * 1024;
/** Taille maximale d'un flux une fois décompressé (protège d'un fichier piégé). */
const MAX_INFLATED_BYTES = 8 * 1024 * 1024;

const TOO_BIG = 'pdf: flux trop gros';

/** Décompresse un flux zlib ; si sa fin est abîmée, on garde ce qui a été lu. */
export function inflateBytes(data: Uint8Array): Uint8Array {
  const chunks: Uint8Array[] = [];
  let total = 0;
  const inflator = new Inflate();
  inflator.onData = (chunk) => {
    total += chunk.length;
    if (total > MAX_INFLATED_BYTES) throw new Error(TOO_BIG);
    chunks.push(chunk);
  };
  try {
    inflator.push(data, true);
  } catch (error) {
    if (!(error instanceof Error) || error.message !== TOO_BIG) throw error;
  }
  const out = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/** Octets du fichier (dans un navigateur, le « chemin » est une adresse blob:). */
export async function readBytes(uri: string): Promise<Uint8Array> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    return new Uint8Array(await response.arrayBuffer());
  }
  return new File(uri).bytes();
}

const UNREADABLE: PdfText = { text: '', pages: 0, failure: 'no-text' };

/**
 * Texte d'un PDF rangé dans l'app. Ne lève jamais d'erreur : fichier absent, trop gros, scanné ou
 * protégé → texte vide et la raison dans `failure`.
 */
export async function readPdfText(relativePath: string): Promise<PdfText> {
  try {
    const uri = uriFor(relativePath);
    if (!uri) return UNREADABLE;
    const bytes = await readBytes(uri);
    if (bytes.length === 0 || bytes.length > MAX_PDF_BYTES) return UNREADABLE;
    // Laisse l'écran afficher « Lecture… » avant le calcul.
    await new Promise((resolve) => setTimeout(resolve, 0));
    return extractPdfText(bytes, inflateBytes);
  } catch (error) {
    console.warn('[pdf] lecture impossible', error);
    return UNREADABLE;
  }
}
