/**
 * Impression d'une carte postale : mise en page PURE (aucun import React ni Expo).
 *
 * On fabrique une petite page HTML qui contient les images finales de la carte (incorporées en
 * base64, car l'impression sur iPhone ne sait pas lire un fichier de l'app). Trois mises en page :
 *
 * - `a6-front`  : une page au format de la carte (A6), recto seul ;
 * - `a6-duplex` : deux pages A6, recto puis verso, pour une impression recto verso ;
 * - `a4-sheet`  : une feuille A4 avec le recto et le verso à leur taille réelle et des traits de coupe.
 *
 * Toutes les positions sont calculées en millimètres puis écrites en POURCENTAGES de la page : sur
 * iPhone, le moteur d'impression compte les « mm » du CSS 33 % trop grands, alors que les
 * pourcentages tombent juste partout.
 */
import { POSTCARD_LONG_MM, POSTCARD_SHORT_MM, type PostcardOrientation, type PostcardSide } from './postcards';

export const PRINT_LAYOUT_IDS = ['a6-front', 'a6-duplex', 'a4-sheet'] as const;
export type PrintLayoutId = (typeof PRINT_LAYOUT_IDS)[number];

export function isPrintLayoutId(value: unknown): value is PrintLayoutId {
  return typeof value === 'string' && (PRINT_LAYOUT_IDS as readonly string[]).includes(value);
}

/** Feuille A4, en millimètres. */
export const A4_SHORT_MM = 210;
export const A4_LONG_MM = 297;
/** Trait de coupe : longueur, et distance qui le sépare du coin de la carte (en millimètres). */
export const CROP_MARK_MM = 6;
export const CROP_MARK_OFFSET_MM = 2;

/** Un point d'imprimerie vaut 1/72 de pouce ; un pouce vaut 25,4 mm. */
const POINTS_PER_MM = 72 / 25.4;

/** Rectangle sur la page, en millimètres depuis le coin haut gauche. */
export interface PrintBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PrintImage extends PrintBox {
  side: PostcardSide;
}

/** Trait de coupe : un segment horizontal ou vertical, en millimètres. */
export interface PrintMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PrintPage {
  images: PrintImage[];
  marks: PrintMark[];
  /** Place de la légende (« découpez en suivant les traits »), ou `null` s'il n'y en a pas. */
  caption: PrintBox | null;
}

export interface PrintPlan {
  layout: PrintLayoutId;
  /** Taille de la page en millimètres. */
  pageWidthMm: number;
  pageHeightMm: number;
  /** Taille de la page en points (1/72 de pouce), arrondie : c'est l'unité attendue par le téléphone. */
  widthPt: number;
  heightPt: number;
  orientation: 'portrait' | 'landscape';
  pages: PrintPage[];
  /** Faces nécessaires pour cette mise en page. */
  sides: PostcardSide[];
}

function mmToPt(mm: number): number {
  return Math.round(mm * POINTS_PER_MM);
}

/** Taille de la carte en millimètres selon son sens. */
export function cardSizeMm(orientation: PostcardOrientation): { w: number; h: number } {
  return orientation === 'portrait'
    ? { w: POSTCARD_SHORT_MM, h: POSTCARD_LONG_MM }
    : { w: POSTCARD_LONG_MM, h: POSTCARD_SHORT_MM };
}

/** Les huit traits de coupe d'une carte : deux par coin, tournés vers l'extérieur. */
export function cropMarks(box: PrintBox): PrintMark[] {
  const near = CROP_MARK_OFFSET_MM;
  const far = CROP_MARK_OFFSET_MM + CROP_MARK_MM;
  const marks: PrintMark[] = [];
  for (const x of [box.x, box.x + box.w]) {
    for (const y of [box.y, box.y + box.h]) {
      const dx = x === box.x ? -1 : 1;
      const dy = y === box.y ? -1 : 1;
      // Trait horizontal, dans le prolongement du bord haut ou bas.
      marks.push({ x1: x + dx * near, y1: y, x2: x + dx * far, y2: y });
      // Trait vertical, dans le prolongement du bord gauche ou droit.
      marks.push({ x1: x, y1: y + dy * near, x2: x, y2: y + dy * far });
    }
  }
  return marks;
}

function plan(
  layout: PrintLayoutId,
  pageWidthMm: number,
  pageHeightMm: number,
  pages: PrintPage[],
): PrintPlan {
  const sides: PostcardSide[] = [];
  for (const page of pages) for (const image of page.images) if (!sides.includes(image.side)) sides.push(image.side);
  return {
    layout,
    pageWidthMm,
    pageHeightMm,
    widthPt: mmToPt(pageWidthMm),
    heightPt: mmToPt(pageHeightMm),
    orientation: pageWidthMm > pageHeightMm ? 'landscape' : 'portrait',
    pages,
    sides,
  };
}

/** Mise en page d'impression pour une carte dans le sens donné. */
export function printPlan(layout: PrintLayoutId, orientation: PostcardOrientation): PrintPlan {
  const card = cardSizeMm(orientation);
  const full = (side: PostcardSide): PrintPage => ({
    images: [{ side, x: 0, y: 0, w: card.w, h: card.h }],
    marks: [],
    caption: null,
  });

  if (layout === 'a6-front') return plan(layout, card.w, card.h, [full('front')]);
  if (layout === 'a6-duplex') return plan(layout, card.w, card.h, [full('front'), full('back')]);

  // Feuille A4 : les deux faces à taille réelle, centrées, avec une marge égale entre elles.
  if (orientation === 'portrait') {
    // Cartes en portrait : feuille A4 couchée, les deux faces côte à côte.
    const pageW = A4_LONG_MM;
    const pageH = A4_SHORT_MM;
    const gap = (pageW - card.w * 2) / 3;
    const y = (pageH - card.h) / 2;
    const front: PrintImage = { side: 'front', x: gap, y, w: card.w, h: card.h };
    const back: PrintImage = { side: 'back', x: gap * 2 + card.w, y, w: card.w, h: card.h };
    return plan(layout, pageW, pageH, [
      {
        images: [front, back],
        marks: [...cropMarks(front), ...cropMarks(back)],
        caption: { x: 0, y: y + card.h + 14, w: pageW, h: 8 },
      },
    ]);
  }
  // Cartes en paysage : feuille A4 debout, le recto au-dessus du verso.
  const pageW = A4_SHORT_MM;
  const pageH = A4_LONG_MM;
  const gap = (pageH - card.h * 2) / 3;
  const x = (pageW - card.w) / 2;
  const front: PrintImage = { side: 'front', x, y: gap, w: card.w, h: card.h };
  const back: PrintImage = { side: 'back', x, y: gap * 2 + card.h, w: card.w, h: card.h };
  return plan(layout, pageW, pageH, [
    {
      images: [front, back],
      marks: [...cropMarks(front), ...cropMarks(back)],
      caption: { x: 0, y: pageH - gap / 2 - 2, w: pageW, h: 8 },
    },
  ]);
}

// ---------------------------------------------------------------------------
// Page HTML
// ---------------------------------------------------------------------------

/** Remplace les caractères qui ont un sens en HTML. */
export function escapeHtml(text: string): string {
  return (typeof text === 'string' ? text : '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Adresse `data:` d'une image JPEG à partir de son contenu en base64. */
export function jpegDataUri(base64: string): string {
  return `data:image/jpeg;base64,${(typeof base64 === 'string' ? base64 : '').replace(/[^A-Za-z0-9+/=]/g, '')}`;
}

/** Pourcentage arrondi à 4 décimales (assez pour tomber juste à l'impression). */
function pct(value: number, total: number): string {
  return `${Math.round((value / total) * 1000000) / 10000}%`;
}

function mm(value: number): string {
  return `${Math.round(value * 100) / 100}mm`;
}

export interface PrintHtmlInput {
  /** Images incorporées (adresses `data:`). Une face demandée par la mise en page mais absente est laissée vide. */
  images: Partial<Record<PostcardSide, string>>;
  /** Titre du document (nom de la tâche d'impression). */
  title: string;
  /** Légende de la feuille A4, déjà traduite. */
  caption?: string;
}

/**
 * Page HTML complète, prête pour `expo-print`. Chaque page est une boîte à la proportion exacte du
 * papier ; images et traits de coupe y sont placés en pourcentages.
 */
export function printHtml(printPlanValue: PrintPlan, input: PrintHtmlInput): string {
  const { pageWidthMm: pageW, pageHeightMm: pageH } = printPlanValue;
  // Hauteur de la boîte en pourcentage de sa largeur, un cheveu en dessous de la proportion du
  // papier : une boîte qui dépasserait d'un demi-point ferait sortir une page blanche de plus.
  const ratio = Math.floor((pageH / pageW) * 10000 - 15) / 100;

  const pages = printPlanValue.pages
    .map((page, index) => {
      const last = index === printPlanValue.pages.length - 1;
      const images = page.images
        .map((image) => {
          const source = input.images[image.side];
          if (!source) return '';
          const style = `left:${pct(image.x, pageW)};top:${pct(image.y, pageH)};width:${pct(image.w, pageW)};height:${pct(image.h, pageH)}`;
          return `<img class="card" style="${style}" src="${escapeHtml(source)}" alt="">`;
        })
        .join('');
      const marks = page.marks
        .map((mark) => {
          const horizontal = mark.y1 === mark.y2;
          const left = Math.min(mark.x1, mark.x2);
          const top = Math.min(mark.y1, mark.y2);
          const style = horizontal
            ? `left:${pct(left, pageW)};top:${pct(top, pageH)};width:${pct(Math.abs(mark.x2 - mark.x1), pageW)};border-top:0.6px solid #555555`
            : `left:${pct(left, pageW)};top:${pct(top, pageH)};height:${pct(Math.abs(mark.y2 - mark.y1), pageH)};border-left:0.6px solid #555555`;
          return `<div class="mark" style="${style}"></div>`;
        })
        .join('');
      const caption =
        page.caption && input.caption
          ? `<div class="caption" style="left:${pct(page.caption.x, pageW)};top:${pct(page.caption.y, pageH)};width:${pct(page.caption.w, pageW)}">${escapeHtml(input.caption)}</div>`
          : '';
      return `<div class="page${last ? ' last' : ''}">${images}${marks}${caption}</div>`;
    })
    .join('\n');

  return [
    '<!DOCTYPE html>',
    '<html lang="fr">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(input.title)}</title>`,
    '<style>',
    // Taille et marges de la page pour les moteurs qui lisent `@page` (Android, navigateurs).
    `@page { size: ${mm(pageW)} ${mm(pageH)}; margin: 0; }`,
    '* { box-sizing: border-box; }',
    'html, body { margin: 0; padding: 0; background: #FFFFFF; -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
    `.page { position: relative; width: 100%; height: 0; padding-top: ${ratio}%; overflow: hidden; page-break-after: always; break-after: page; page-break-inside: avoid; break-inside: avoid; }`,
    '.page.last { page-break-after: auto; break-after: auto; }',
    '.card { position: absolute; display: block; }',
    '.mark { position: absolute; width: 0; height: 0; }',
    '.caption { position: absolute; text-align: center; font: 9px -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif; color: #555555; }',
    '</style>',
    '</head>',
    '<body>',
    pages,
    '</body>',
    '</html>',
  ].join('\n');
}
