/** Le livre du voyage en page HTML, pour l'impression en PDF sur téléphone (`tripBookPdf.ts`). Fichier PUR. */
import { escapeHtml } from './postcardPrint';
import { BOOK_PAGE, raysPath, type BookElement, type BookPage } from './tripBook';

export interface BookPictures {
  /** Adresses `data:` : l'impression sur iPhone ne sait pas lire un fichier de l'app. `null` : photo illisible. */
  of: (element: Extract<BookElement, { kind: 'photo' | 'cover' | 'sticker' }>) => string | null;
  /** Police des titres, en `data:`. */
  font: string | null;
}

const pct = (value: number, total: number) => `${Math.round((value / total) * 1e6) / 1e4}%`;

function place(box: { x: number; y: number; w: number; h: number; tilt?: number }): string {
  const { width, height } = BOOK_PAGE;
  return `left:${pct(box.x, width)};top:${pct(box.y, height)};width:${pct(box.w, width)};height:${pct(box.h, height)}${box.tilt ? `;transform:rotate(${box.tilt}deg)` : ''}`;
}

function elementHtml(element: BookElement, index: number, pictures: BookPictures): string {
  const at = place(element);
  const vw = (value: number) => `${Math.round((value / BOOK_PAGE.width) * 1e5) / 1e3}vw`;
  switch (element.kind) {
    case 'rect':
      return `<i style="${at};background:${element.color};opacity:${element.opacity ?? 1};border-radius:${vw(element.radius ?? 0)}"></i>`;
    case 'rays':
      return (
        `<svg style="${at}" viewBox="0 0 ${element.w} ${element.h}"><defs><radialGradient id="r${index}"><stop offset="0" stop-color="${element.color}" stop-opacity="${element.strength}"/>` +
        `<stop offset="1" stop-color="${element.color}" stop-opacity="0"/></radialGradient></defs><path d="${raysPath(element.w)}" fill="url(#r${index})"/></svg>`
      );
    case 'code':
      return `<svg style="${at}" viewBox="0 0 ${element.cells} ${element.cells}"><path d="${element.path}" fill="${element.color}"/></svg>`;
    case 'text':
      return `<p style="${at};font-size:${vw(element.size)};color:${element.color};text-align:${element.align};-webkit-line-clamp:${element.lines}">${escapeHtml(element.text)}</p>`;
    default: {
      const picture = pictures.of(element);
      return picture ? `<img src="${picture}" style="${at};object-fit:${element.kind === 'sticker' ? 'contain' : 'cover'}">` : '';
    }
  }
}

export function tripBookHtml(pages: readonly BookPage[], pictures: BookPictures): string {
  let count = 0;
  const body = pages
    .map((page) => `<section style="background:${page.background}">${page.elements.map((element) => elementHtml(element, (count += 1), pictures)).join('')}</section>`)
    .join('');
  const font = pictures.font ? `@font-face{font-family:Livre;src:url(${pictures.font})}` : '';
  // Hauteur un rien plus courte que la page : sinon l'arrondi ajoute une page blanche entre deux.
  return (
    `<!doctype html><html><head><meta charset="utf-8"><style>${font}@page{margin:0}html,body{margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}` +
    `section{position:relative;width:100%;height:0;padding-top:${pct(BOOK_PAGE.height * 0.999, BOOK_PAGE.width)};overflow:hidden;page-break-inside:avoid;page-break-after:always}section:last-child{page-break-after:auto}` +
    `section>*{position:absolute;margin:0}p{font-family:Livre,-apple-system,sans-serif;font-weight:700;line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden}</style></head><body>${body}</body></html>`
  );
}
