import { todayISO } from '@/domain/dates';
import { scanBarcodeFromImage, type PickedDocument } from '@/services/documents';
import { readImageText } from '@/services/imageText';
import { readPdfText } from '@/services/pdfText';
import { passToTicketDraft, readPkpass } from '@/services/pkpass';

import { detectFromImage, detectFromPass, detectFromPdf, type TicketDetection } from './ticketModel';

export interface TicketAnalysis {
  detection: TicketDetection;
  /** Texte lu dans un PDF ou sur une image (vide si rien n'est lisible). */
  text: string;
}

/**
 * Regarde ce que le fichier importé nous apprend (code-barres, carte Wallet, texte d'un PDF ou d'une image,
 * nom du fichier). Tout est lu sur le téléphone : le fichier n'est envoyé nulle part.
 */
export async function analyseTicketFile(document: PickedDocument): Promise<TicketAnalysis> {
  if (document.fileKind === 'image') {
    const [barcode, text] = await Promise.all([scanBarcodeFromImage(document.file), readImageText(document.file)]);
    return { detection: detectFromImage(barcode, document.fileName, new Date(), text), text };
  }
  if (document.fileKind === 'pkpass') {
    const pass = await readPkpass(document.file);
    return { detection: detectFromPass(pass ? passToTicketDraft(pass) : null, pass?.barcode ?? null, document.fileName), text: '' };
  }
  const read = await readPdfText(document.file);
  return { detection: detectFromPdf(document.fileName, read, todayISO()), text: read.text };
}

/** Comme `analyseTicketFile`, pour qui ne veut que les champs reconnus. */
export async function analyseTicket(document: PickedDocument): Promise<TicketDetection> {
  return (await analyseTicketFile(document)).detection;
}
