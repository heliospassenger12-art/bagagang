/** Où se tient chacun dans « Qui vient ? » : une seule scène, qui reste petite même quand le gang grandit. */

/** Au-delà, une dernière place dit « +8 ». */
export const MAX_FIGURES = 12;
/** Taille d'un adulte quand on n'est que quatre ; plus petite à mesure que le gang grandit. */
export const FULL_HEIGHT = 150;
const ONE_ROW = 6;
const SECOND_ROW_HEIGHT = 86;
const MOST_SPREAD = 104;
/** Place d'un prénom sous les pieds. */
export const NAME_HEIGHT = 24;
const EDGE = 10;
const TOP = 16;
const GAP = 8;
/** Largeur du plus large des voyageurs, bras et jouet compris, pour une taille d'adulte de 1. */
const WIDEST = 0.46;

export interface StageLayout {
  height: number;
  /** Taille d'un adulte, en points. */
  tall: number;
  /** Largeur d'une place. */
  cell: number;
  /** Coin haut gauche de chaque place (hauteur `tall` + le prénom). */
  slots: readonly { x: number; y: number }[];
}

export function stageLayout(count: number, width: number): StageLayout {
  const rows = count > ONE_ROW ? 2 : 1;
  const columns = Math.max(1, Math.ceil(count / rows));
  const cell = Math.min(MOST_SPREAD, (width - EDGE * 2) / columns);
  const tall = Math.round(Math.min(rows === 1 ? FULL_HEIGHT : SECOND_ROW_HEIGHT, (cell - 4) / WIDEST));
  const line = tall + NAME_HEIGHT;
  const slots = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    // La dernière rangée peut être moins longue : elle reste au milieu.
    const inRow = Math.min(columns, count - row * columns);
    return { x: (width - inRow * cell) / 2 + (index % columns) * cell, y: TOP + row * (line + GAP) };
  });
  return { height: TOP + rows * line + (rows - 1) * GAP + EDGE, tall, cell, slots };
}
