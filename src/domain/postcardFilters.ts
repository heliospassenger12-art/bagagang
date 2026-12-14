/**
 * Filtres photo des cartes postales.
 *
 * Chaque filtre est une « matrice de couleur » : 20 nombres (4 lignes de 5) qui recalculent le rouge,
 * le vert, le bleu et l'opacité de chaque point de la photo — le format de `feColorMatrix` en SVG.
 * Un même tableau sert donc à l'écran, à la capture en image et dans un navigateur.
 *
 * `veil` est le repli : un voile de couleur posé sur la photo, visible seulement si le vrai filtre
 * ne peut pas s'afficher sur l'appareil.
 */
import type { PostcardFilterId } from './postcards';

/** 4 lignes × 5 colonnes, ligne par ligne : R, G, B, A puis le décalage (0 à 1). */
export type ColorMatrix = number[];

export const IDENTITY_MATRIX: ColorMatrix = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];

/** Applique `first` puis `second` : renvoie la matrice équivalente. */
export function composeMatrices(first: ColorMatrix, second: ColorMatrix): ColorMatrix {
  const out: number[] = [];
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 5; column += 1) {
      let value = 0;
      for (let k = 0; k < 4; k += 1) value += second[row * 5 + k] * first[k * 5 + column];
      // La cinquième colonne est le décalage : celui de la seconde matrice s'ajoute.
      if (column === 4) value += second[row * 5 + 4];
      out.push(Math.round(value * 10000) / 10000);
    }
  }
  return out;
}

function chain(...matrices: ColorMatrix[]): ColorMatrix {
  return matrices.reduce((result, matrix) => composeMatrices(result, matrix), IDENTITY_MATRIX);
}

/** 0 = noir et blanc, 1 = inchangé, plus de 1 = couleurs renforcées. */
export function saturationMatrix(amount: number): ColorMatrix {
  const s = amount;
  return [
    0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0, 0,
    0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0, 0,
    0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s, 0, 0,
    0, 0, 0, 1, 0,
  ];
}

/** 0 = inchangé, 1 = sépia complet. */
export function sepiaMatrix(amount: number): ColorMatrix {
  const keep = 1 - amount;
  return [
    0.393 + 0.607 * keep, 0.769 - 0.769 * keep, 0.189 - 0.189 * keep, 0, 0,
    0.349 - 0.349 * keep, 0.686 + 0.314 * keep, 0.168 - 0.168 * keep, 0, 0,
    0.272 - 0.272 * keep, 0.534 - 0.534 * keep, 0.131 + 0.869 * keep, 0, 0,
    0, 0, 0, 1, 0,
  ];
}

/** 1 = inchangé ; le gris moyen ne bouge pas. */
export function contrastMatrix(amount: number): ColorMatrix {
  const offset = (1 - amount) / 2;
  return [amount, 0, 0, 0, offset, 0, amount, 0, 0, offset, 0, 0, amount, 0, offset, 0, 0, 0, 1, 0];
}

/** Multiplie chaque couleur (1 = inchangé) et ajoute un décalage commun (0 = aucun). */
export function gainMatrix(red: number, green: number, blue: number, lift = 0): ColorMatrix {
  return [red, 0, 0, 0, lift, 0, green, 0, 0, lift, 0, 0, blue, 0, lift, 0, 0, 0, 1, 0];
}

export interface FilterVeil {
  color: string;
  opacity: number;
}

export interface PostcardFilter {
  id: PostcardFilterId;
  matrix: ColorMatrix;
  /** Voile de repli, `null` quand aucun voile ne s'en approche (original, éclatant). */
  veil: FilterVeil | null;
}

export const POSTCARD_FILTERS: Record<PostcardFilterId, PostcardFilter> = {
  none: { id: 'none', matrix: IDENTITY_MATRIX, veil: null },
  mono: { id: 'mono', matrix: chain(saturationMatrix(0), contrastMatrix(1.08)), veil: { color: '#7A7A7A', opacity: 0.4 } },
  sepia: { id: 'sepia', matrix: chain(sepiaMatrix(0.85), contrastMatrix(1.03)), veil: { color: '#704214', opacity: 0.34 } },
  vintage: {
    id: 'vintage',
    matrix: chain(sepiaMatrix(0.42), saturationMatrix(0.85), gainMatrix(0.94, 0.9, 0.82, 0.07)),
    veil: { color: '#C8A26B', opacity: 0.26 },
  },
  warm: { id: 'warm', matrix: chain(gainMatrix(1.1, 1.02, 0.88), saturationMatrix(1.08)), veil: { color: '#FF9A3C', opacity: 0.16 } },
  cool: { id: 'cool', matrix: chain(gainMatrix(0.9, 1, 1.12), saturationMatrix(1.02)), veil: { color: '#3C8CFF', opacity: 0.16 } },
  vivid: { id: 'vivid', matrix: chain(saturationMatrix(1.45), contrastMatrix(1.1)), veil: null },
  soft: {
    id: 'soft',
    matrix: chain(contrastMatrix(0.86), gainMatrix(1.04, 1.04, 1.04, 0.02), saturationMatrix(0.92)),
    veil: { color: '#FFFFFF', opacity: 0.16 },
  },
  fade: { id: 'fade', matrix: chain(saturationMatrix(0.68), gainMatrix(0.86, 0.86, 0.86, 0.1)), veil: { color: '#FFFFFF', opacity: 0.24 } },
  noir: {
    id: 'noir',
    matrix: chain(saturationMatrix(0), contrastMatrix(1.42), gainMatrix(0.96, 0.96, 0.96)),
    veil: { color: '#000000', opacity: 0.34 },
  },
};

/** Matrice d'un filtre sous la forme attendue par `feColorMatrix` : 20 nombres séparés par des espaces. */
export function filterMatrixValues(filter: PostcardFilterId): string {
  return (POSTCARD_FILTERS[filter] ?? POSTCARD_FILTERS.none).matrix.join(' ');
}

/** Applique une matrice à une couleur (rouge, vert, bleu de 0 à 1) : utile aux tests et aux aperçus. */
export function applyMatrix(matrix: ColorMatrix, rgb: [number, number, number]): [number, number, number] {
  const [r, g, b] = rgb;
  const channel = (row: number) =>
    Math.min(1, Math.max(0, matrix[row * 5] * r + matrix[row * 5 + 1] * g + matrix[row * 5 + 2] * b + matrix[row * 5 + 4]));
  return [channel(0), channel(1), channel(2)];
}
