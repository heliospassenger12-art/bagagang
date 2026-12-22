import { todayISO } from '@/domain/dates';
import { scanBarcodeFromImage, type PickedDocument } from '@/services/documents';
import { readPdfText } from '@/services/pdfText';
import { passToTicketDraft, readPkpass } from '@/services/pkpass';

import { detectFromImage, detectFromPass, detectFromPdf, type TicketDetection } from './ticketModel';

export interface TicketAnalysis {
  detection: TicketDetection;
  /** Texte lu dans un PDF (vide pour une image, une carte Wallet ou un PDF sans texte). */
  text: string;
}

/**
 * Regarde ce que le fichier importé nous apprend (code-barres, carte Wallet, texte d'un PDF,
 * nom du fichier). Tout est lu sur le téléphone : le fichier n'est envoyé nulle part.
 */
export async function analyseTicketFile(document: PickedDocument): Promise<TicketAnalysis> {
  if (document.fileKind === 'image') {
    const barcode = await scanBarcodeFromImage(document.file);
    return { detection: detectFromImage(barcode, document.fileName, new Date()), text: '' };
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
