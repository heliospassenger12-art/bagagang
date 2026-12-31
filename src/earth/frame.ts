/** Ce qui n'est pas dans l'image n'est pas dessiné : même calcul pour la ville et pour la vue « À bord ». */

/** Une boîte touche-t-elle l'image ? `matrix` mène de ses mesures à l'écran, rangée par colonnes. Dans le doute, oui. */
export function boxInFrame(matrix: ArrayLike<number>, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
  let outside = 31;
  for (let i = 0; i < 8; i++) {
    const x = i & 1 ? x1 : x0;
    const y = i & 2 ? y1 : y0;
    const z = i & 4 ? z1 : z0;
    const cx = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
    const cy = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
    const cw = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
    // Une boîte n'est écartée que si ses huit coins sont du même côté, hors de l'image.
    outside &= (cx < -cw ? 1 : 0) | (cx > cw ? 2 : 0) | (cy < -cw ? 4 : 0) | (cy > cw ? 8 : 0) | (cw < 0 ? 16 : 0);
    if (!outside) return true;
  }
  return false;
}
