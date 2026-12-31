/**
 * Écrit les triangles d'un morceau de ville dans un bloc compact, prêt pour la carte graphique.
 *
 * Un sommet = 24 octets :
 *   x, y         position dans la tuile (0 à 8192 ; peut déborder un peu)
 *   z, u         hauteur et distance le long du mur, en décimètres
 *   ax, ay       pied de l'immeuble (sert à le poser sur le relief et à le faire « pousser »)
 *   nx, ny, nz   direction de la face ; genre de surface
 *   couleur      numéro dans la palette, nuance, couleur du toit (blocs lointains), hasard
 *   longueur, h  longueur du mur et hauteur sous le toit, en décimètres (pour placer les fenêtres)
 */
export const UNITS = 8192;
export const STRIDE = 24;

/** Genres de surface (lus par le dessin, voir `shaders.ts`). */
export const SURFACE = {
  /** Mur avec fenêtres. */
  wall: 0,
  /** Mur sans fenêtres (église, garage, pignon). */
  plain: 1,
  /** Toit en pente. */
  slope: 2,
  /** Toit plat. */
  flat: 3,
  /** Façade vitrée. */
  glass: 4,
  /** Entrepôt, usine. */
  shed: 5,
  /** Immeuble lointain, sans détail. */
  block: 6,
} as const;
export type Surface = (typeof SURFACE)[keyof typeof SURFACE];

export interface MeshData {
  vertices: ArrayBuffer;
  indices: Uint32Array<ArrayBuffer>;
  /** Début des triangles de chaque case (voir `SIDES`). Dernier nombre : la fin. */
  cells: Uint32Array<ArrayBuffer>;
  /** La place exacte de chaque case, immeubles qui débordent compris : `BOX` nombres par case. */
  boxes: Int32Array<ArrayBuffer>;
}

/** Un morceau est rangé en cases (tant par côté) : hors de l'image, elles ne sont pas dessinées. Vu de près, une dernière case tient les clochers. */
export const SIDES = { near: 6, far: 6 } as const;
/** Une case : x et y les plus petits, puis les plus grands (unités de tuile), et le point le plus haut (décimètres). */
export const BOX = 5;

/** Ce qui ne change pas d'un sommet à l'autre dans un même immeuble. */
export interface Brush {
  /** Pied de l'immeuble, en unités de tuile. */
  ax: number;
  ay: number;
  /** Unités de tuile par mètre. */
  scale: number;
  /** Hasard propre à l'immeuble, de 0 à 255. */
  seed: number;
  /** Couleur du toit des blocs lointains. */
  roof: number;
}

const clamp = (value: number, min: number, max: number) => (value < min ? min : value > max ? max : value);

export class MeshWriter {
  count = 0;
  indexCount = 0;
  brush: Brush = { ax: 0, ay: 0, scale: 1, seed: 0, roof: 0 };
  private room = 8192;
  private buffer = new ArrayBuffer(this.room * STRIDE);
  private i16 = new Int16Array(this.buffer);
  private u16 = new Uint16Array(this.buffer);
  private i8 = new Int8Array(this.buffer);
  private u8 = new Uint8Array(this.buffer);
  private indices = new Uint32Array(16384);

  private grow() {
    this.room *= 2;
    const next = new ArrayBuffer(this.room * STRIDE);
    new Uint8Array(next).set(this.u8);
    this.buffer = next;
    this.i16 = new Int16Array(next);
    this.u16 = new Uint16Array(next);
    this.i8 = new Int8Array(next);
    this.u8 = new Uint8Array(next);
  }

  /** `x`, `y`, `z`, `u`, `length`, `eave` en mètres ; renvoie le numéro du sommet. */
  vertex(x: number, y: number, z: number, u: number, nx: number, ny: number, nz: number, surface: Surface, color: number, shade: number, length: number, eave: number): number {
    if (this.count === this.room) this.grow();
    const { ax, ay, scale, seed, roof } = this.brush;
    const at = this.count * STRIDE;
    const h = at >> 1;
    this.i16[h] = clamp(Math.round(ax + x * scale), -32768, 32767);
    this.i16[h + 1] = clamp(Math.round(ay + y * scale), -32768, 32767);
    this.u16[h + 2] = clamp(Math.round(z * 10), 0, 65535);
    this.u16[h + 3] = clamp(Math.round(u * 10), 0, 65535);
    this.i16[h + 4] = clamp(Math.round(ax), -32768, 32767);
    this.i16[h + 5] = clamp(Math.round(ay), -32768, 32767);
    this.i8[at + 12] = Math.round(nx * 127);
    this.i8[at + 13] = Math.round(ny * 127);
    this.i8[at + 14] = Math.round(nz * 127);
    this.i8[at + 15] = surface;
    this.u8[at + 16] = color;
    this.u8[at + 17] = clamp(Math.round(shade * 255), 0, 255);
    this.u8[at + 18] = roof;
    this.u8[at + 19] = seed;
    this.u16[h + 10] = clamp(Math.round(length * 10), 0, 65535);
    this.u16[h + 11] = clamp(Math.round(eave * 10), 0, 65535);
    return this.count++;
  }

  triangle(a: number, b: number, c: number) {
    if (this.indexCount + 3 > this.indices.length) {
      const next = new Uint32Array(this.indices.length * 2);
      next.set(this.indices);
      this.indices = next;
    }
    this.indices[this.indexCount++] = a;
    this.indices[this.indexCount++] = b;
    this.indices[this.indexCount++] = c;
  }

  /** Quatre sommets dans l'ordre du contour. */
  quad(a: number, b: number, c: number, d: number) {
    this.triangle(a, b, c);
    this.triangle(a, c, d);
  }

  finish(starts: readonly number[]): MeshData {
    const cells = Uint32Array.from([...starts, this.indexCount]);
    const boxes = new Int32Array(starts.length * BOX);
    for (let cell = 0; cell < starts.length; cell++) {
      let [left, top, right, bottom, peak] = [32767, 32767, -32768, -32768, 0];
      for (let i = cells[cell]; i < cells[cell + 1]; i++) {
        const h = (this.indices[i] * STRIDE) >> 1;
        const x = this.i16[h];
        const y = this.i16[h + 1];
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
        if (this.u16[h + 2] > peak) peak = this.u16[h + 2];
      }
      boxes.set([left, top, right, bottom, peak], cell * BOX);
    }
    return { vertices: this.buffer.slice(0, this.count * STRIDE), indices: this.indices.slice(0, this.indexCount), cells, boxes };
  }
}
