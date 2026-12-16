import { scanBarcodeFromImage, type PickedDocument } from '@/services/documents';
import { passToTicketDraft, readPkpass } from '@/services/pkpass';

import { detectFromImage, detectFromPass, detectFromPdf, type TicketDetection } from './ticketModel';

/** Regarde ce que le fichier importé nous apprend (code-barres, carte Wallet, nom du fichier). */
export async function analyseTicket(document: PickedDocument): Promise<TicketDetection> {
  if (document.fileKind === 'image') {
    const barcode = await scanBarcodeFromImage(document.file);
    return detectFromImage(barcode, document.fileName, new Date());
  }
  if (document.fileKind === 'pkpass') {
    const pass = await readPkpass(document.file);
    return detectFromPass(pass ? passToTicketDraft(pass) : null, pass?.barcode ?? null, document.fileName);
  }
  return detectFromPdf(document.fileName);
}
