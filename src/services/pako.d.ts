/**
 * Ce que l'app utilise de `pako` (décompression zlib en JavaScript pur, déjà là avec `jszip`) :
 * de quoi lire les flux compressés d'un PDF. Déclaration écrite à la main, la version 1 de pako
 * n'apportant pas ses types.
 */
declare module 'pako' {
  export class Inflate {
    constructor(options?: { chunkSize?: number });
    /** Code d'erreur zlib (0 : tout va bien). */
    err: number;
    /** Appelée à chaque morceau décompressé. */
    onData: (chunk: Uint8Array) => void;
    push(data: Uint8Array, final?: boolean): boolean;
  }
}
