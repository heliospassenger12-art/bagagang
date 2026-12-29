/**
 * Écrire dans un `<canvas>` comme le navigateur écrit à l'écran : les retours à la ligne, l'alignement et la ligne de
 * base sont LUS dans une boîte invisible de la page, puis dessinés. Le texte de l'image est donc celui de l'aperçu.
 */
export interface Writing {
  family: string;
  weight: string;
  size: number;
  lineHeight: number;
  /** Espace ajouté après chaque lettre. */
  spacing?: number;
  align?: 'left' | 'center' | 'right';
}

export interface LaidText {
  width: number;
  height: number;
  /** `y` : ligne de base. */
  pieces: { text: string; x: number; y: number }[];
}

/** Sans ce réglage (vieux navigateur), un texte aux lettres espacées est écrit lettre par lettre. */
const canSpace = typeof CanvasRenderingContext2D !== 'undefined' && 'letterSpacing' in CanvasRenderingContext2D.prototype;

const fontOf = ({ weight, size, family }: Writing) => `${weight} ${size}px ${family}`;

function invisibleBox(writing: Writing, whiteSpace: 'pre-wrap' | 'nowrap', room?: number): HTMLDivElement {
  const box = document.createElement('div');
  const { style } = box;
  style.position = 'fixed';
  style.left = '0';
  style.top = '0';
  style.visibility = 'hidden';
  style.width = 'max-content';
  if (room !== undefined) style.maxWidth = `${room}px`;
  style.font = fontOf(writing);
  style.lineHeight = `${writing.lineHeight}px`;
  style.letterSpacing = `${writing.spacing ?? 0}px`;
  style.textAlign = writing.align ?? 'left';
  style.whiteSpace = whiteSpace;
  style.overflowWrap = 'break-word';
  return box;
}

/** Distance entre le haut d'une ligne et sa ligne de base. */
function baselineOf(writing: Writing): number {
  const box = invisibleBox(writing, 'nowrap');
  const mark = document.createElement('span');
  mark.style.display = 'inline-block';
  box.append(mark, 'x');
  document.body.append(box);
  const y = mark.getBoundingClientRect().bottom - box.getBoundingClientRect().top;
  box.remove();
  return y;
}

/** Les lettres telles qu'on les voit : un émoji composé reste entier. */
function lettersOf(text: string): string[] {
  if (typeof Intl === 'undefined' || !('Segmenter' in Intl)) return Array.from(text);
  return Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), (part) => part.segment);
}

function lay(text: string, writing: Writing, room?: number): LaidText & { lines: string[] } {
  const box = invisibleBox(writing, room === undefined ? 'nowrap' : 'pre-wrap', room);
  const node = document.createTextNode(text);
  box.append(node);
  const first = baselineOf(writing);
  document.body.append(box);
  const origin = box.getBoundingClientRect();
  const range = document.createRange();
  const lines: string[] = [];
  const pieces: LaidText['pieces'] = [];
  let at = 0;
  let previous = -1;
  for (const letter of lettersOf(text)) {
    range.setStart(node, at);
    at += letter.length;
    range.setEnd(node, at);
    const place = range.getClientRects()[0];
    if (!place || letter === '\n') continue;
    const line = Math.max(0, Math.floor((place.top + place.height / 2 - origin.top) / writing.lineHeight));
    lines[line] = (lines[line] ?? '') + letter;
    const piece = pieces[pieces.length - 1];
    if (piece && line === previous && (canSpace || !writing.spacing)) piece.text += letter;
    else pieces.push({ text: letter, x: place.left - origin.left, y: first + line * writing.lineHeight });
    previous = line;
  }
  box.remove();
  return { width: origin.width, height: origin.height, pieces, lines };
}

/** Le texte dans une boîte à sa taille, de `room` points de large au plus (sans `room` : sur une ligne, aussi large qu'il faut). */
export function layText(text: string, writing: Writing, room?: number): LaidText {
  return lay(text, writing, room);
}

/** Le texte aligné dans une colonne de `room` points et de `most` lignes au plus : au-delà, il finit par « … ». */
export function layColumn(text: string, writing: Writing, room: number, most: number): LaidText {
  const single = most === 1;
  const placed = (laid: LaidText, down = 0) => {
    const spare = room - laid.width;
    const slide = writing.align === 'center' ? spare / 2 : writing.align === 'right' ? spare : 0;
    return laid.pieces.map((piece) => ({ ...piece, x: piece.x + slide, y: piece.y + down }));
  };
  const all = lay(text, writing, single ? undefined : room);
  const count = Math.max(1, all.lines.length);
  if (single ? all.width <= room + 0.5 : count <= most) return { width: room, height: count * writing.lineHeight, pieces: placed(all) };
  // La dernière ligne permise finit par « … », raccourcie s'il le faut pour qu'il tienne.
  const top = (most - 1) * writing.lineHeight;
  const rest = lettersOf(all.lines[most - 1] ?? '');
  let end = rest.length;
  let cut = lay(`${rest.join('').trimEnd()}…`, writing);
  while (end > 1 && cut.width > room) {
    end -= 1;
    cut = lay(`${rest.slice(0, end).join('').trimEnd()}…`, writing);
  }
  return { width: room, height: top + writing.lineHeight, pieces: [...placed(all).filter((piece) => piece.y < top), ...placed(cut, top)] };
}

export function writeText(pen: CanvasRenderingContext2D, laid: LaidText, writing: Writing, color: string, x = 0, y = 0): void {
  pen.font = fontOf(writing);
  pen.textAlign = 'left';
  pen.textBaseline = 'alphabetic';
  pen.fillStyle = color;
  if (canSpace) pen.letterSpacing = `${writing.spacing ?? 0}px`;
  for (const piece of laid.pieces) pen.fillText(piece.text, x + piece.x, y + piece.y);
}
