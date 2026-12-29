/** La carte en PDF, pour le site : les mêmes pages que sur téléphone (`printHtml`), d'après `printPlan`. */
import { imagePdf, type PdfImagePage } from '@/domain/pdfWriter';
import type { DrawnPostcard } from '@/domain/postcardDelivery';
import type { PrintPage, PrintPlan } from '@/domain/postcardPrint';
import { CARD_WHITE } from '@/domain/postcardPalette';
import { loadImage } from '@/services/canvasTools';

import { newSheet, penOf, photograph, SYSTEM_FONT } from './cardCanvas';

const DOTS_PER_MM = 300 / 25.4;
const POINTS_PER_MM = 72 / 25.4;
/** Un point CSS, en millimètres : l'unité des traits et de la légende de `printHtml`. */
const CSS_PIXEL_MM = 25.4 / 96;
const MARK_COLOR = '#555555';
const JPEG_QUALITY = 0.92;

/** Une face seule par page : son image est rangée telle quelle, sans perte. */
async function wholePage(uri: string): Promise<PdfImagePage> {
  const image = await loadImage(uri);
  return { jpeg: new Uint8Array(await (await fetch(uri)).arrayBuffer()), width: image.naturalWidth, height: image.naturalHeight };
}

async function cutSheet(page: PrintPage, plan: PrintPlan, faces: DrawnPostcard, caption: string): Promise<PdfImagePage> {
  const sheet = newSheet(plan.pageWidthMm * DOTS_PER_MM, plan.pageHeightMm * DOTS_PER_MM);
  const { width, height } = sheet;
  try {
    const pen = penOf(sheet);
    pen.fillStyle = CARD_WHITE;
    pen.fillRect(0, 0, width, height);
    pen.scale(width / plan.pageWidthMm, height / plan.pageHeightMm);
    for (const face of page.images) pen.drawImage(await loadImage(faces[face.side]), face.x, face.y, face.w, face.h);
    pen.strokeStyle = MARK_COLOR;
    pen.lineWidth = 0.6 * CSS_PIXEL_MM;
    pen.beginPath();
    for (const mark of page.marks) {
      pen.moveTo(mark.x1, mark.y1);
      pen.lineTo(mark.x2, mark.y2);
    }
    pen.stroke();
    if (page.caption) {
      pen.fillStyle = MARK_COLOR;
      pen.font = `${9 * CSS_PIXEL_MM}px ${SYSTEM_FONT}`;
      pen.textAlign = 'center';
      pen.textBaseline = 'top';
      pen.fillText(caption, page.caption.x + page.caption.w / 2, page.caption.y);
    }
    return { jpeg: new Uint8Array(await (await photograph(sheet, JPEG_QUALITY)).arrayBuffer()), width, height };
  } finally {
    sheet.width = 0;
  }
}

/** Fabrique le PDF et rend son adresse `blob:` (à libérer), ou `null`. */
export async function drawCardPdf(plan: PrintPlan, faces: DrawnPostcard, texts: { title: string; caption: string }): Promise<string | null> {
  try {
    const pages: PdfImagePage[] = [];
    for (const page of plan.pages) {
      const [face] = page.images;
      pages.push(plan.layout === 'a4-sheet' || !face ? await cutSheet(page, plan, faces, texts.caption) : await wholePage(faces[face.side]));
    }
    const points = (mm: number) => Math.round(mm * POINTS_PER_MM * 1000) / 1000;
    const parts = imagePdf(pages, { width: points(plan.pageWidthMm), height: points(plan.pageHeightMm) }, texts.title);
    return URL.createObjectURL(new Blob(parts as BlobPart[], { type: 'application/pdf' }));
  } catch (error) {
    console.warn('[carte] PDF impossible', error instanceof Error ? error.message : '');
    return null;
  }
}
