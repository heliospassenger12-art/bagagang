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
  // PDF : le texte, et le code-barres s'il est rangé comme une image dans le fichier.
  const [read, barcode] = await Promise.all([readPdfText(document.file), scanBarcodeFromImage(document.file, 'pdf')]);
  const fromPdf = detectFromPdf(document.fileName, read, todayISO());
  if (!barcode) return { detection: fromPdf, text: read.text };
  // Carte d'embarquement : le code dit le vol, le siège, le dossier.
  const fromCode = detectFromImage(barcode, document.fileName, new Date(), read.text);
  return { detection: fromCode.source === 'boardingPass' ? fromCode : { ...fromPdf, barcode }, text: read.text };
}

/** Comme `analyseTicketFile`, pour qui ne veut que les champs reconnus. */
export async function analyseTicket(document: PickedDocument): Promise<TicketDetection> {
  return (await analyseTicketFile(document)).detection;
}
