/**
 * « Habillage » du montage joué dans Escale : filtres de couleur, vignettage, bandes cinéma, grain.
 * Données et calculs PURS (les couleurs de l'image, comme celles des filtres des cartes postales,
 * sont des données : elles ne dépendent pas du thème clair ou sombre).
 */
import { POSTCARD_FILTERS, type ColorMatrix } from './postcardFilters';
import type { MontageFilterId } from './types';

export interface MontageFilterSpec {
  /** Matrice de couleur (format `feColorMatrix`) appliquée aux photos. */
  matrix: ColorMatrix;
  /** Voile de couleur : repli pour les vidéos (on ne peut pas y appliquer la matrice). */
  veil: { color: string; opacity: number } | null;
}

/** Les filtres du montage reprennent exactement ceux des cartes postales. */
export function montageFilter(id: MontageFilterId): MontageFilterSpec {
  const spec = POSTCARD_FILTERS[id] ?? POSTCARD_FILTERS.none;
  // « Éclatant » n'a pas de voile pour les cartes : pour une vidéo on renforce un peu les couleurs chaudes.
  const veil = id === 'vivid' ? { color: '#FF5A1F', opacity: 0.08 } : spec.veil;
  return { matrix: spec.matrix, veil };
}

export function matrixValues(matrix: ColorMatrix): string {
  return matrix.join(' ');
}

/** Couleur des bandes cinéma, du fond des fondus au noir et du vignettage. */
export const FILM_BLACK = '#000000';
/** Opacité du vignettage au bord de l'image. */
export const VIGNETTE_OPACITY = 0.62;
/** Hauteur de chaque bande cinéma, en part de la hauteur du cadre. */
export const LETTERBOX_RATIO = 0.1;
/** Opacité du grain posé sur l'image. */
export const GRAIN_OPACITY = 0.13;
/** Côté d'une tuile de grain (points) : la tuile est répétée, jamais agrandie, pour un grain fin. */
export const GRAIN_TILE = 128;

// ---------------------------------------------------------------------------
// Grain : petite image PNG de bruit fabriquée par programme (aucun fichier à livrer)
// ---------------------------------------------------------------------------

const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

export function crc32(bytes: readonly number[] | Uint8Array, start = 0, end = bytes.length): number {
  let c = 0xffffffff;
  for (let i = start; i < end; i += 1) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < bytes.length; i += 1) {
    a = (a + bytes[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += BASE64[(triple >> 18) & 63] + BASE64[(triple >> 12) & 63];
    out += i + 1 < bytes.length ? BASE64[(triple >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? BASE64[triple & 63] : '=';
  }
  return out;
}

function uint32(value: number): number[] {
  return [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

function chunk(type: string, data: Uint8Array): number[] {
  const body = [...type].map((char) => char.charCodeAt(0)).concat(Array.from(data));
  return [...uint32(data.length), ...body, ...uint32(crc32(body))];
}

/** Image PNG en niveaux de gris avec transparence, données non compressées (blocs « stockés »). */
export function encodeGrayAlphaPng(width: number, height: number, pixels: Uint8Array): Uint8Array {
  const raw = new Uint8Array(height * (1 + width * 2));
  for (let y = 0; y < height; y += 1) {
    raw[y * (1 + width * 2)] = 0;
    raw.set(pixels.subarray(y * width * 2, (y + 1) * width * 2), y * (1 + width * 2) + 1);
  }
  const zlib: number[] = [0x78, 0x01];
  for (let offset = 0; offset < raw.length || offset === 0; offset += 65535) {
    const size = Math.min(65535, raw.length - offset);
    const last = offset + size >= raw.length ? 1 : 0;
    zlib.push(last, size & 255, size >> 8, ~size & 255, (~size >> 8) & 255);
    for (let i = 0; i < size; i += 1) zlib.push(raw[offset + i]);
    if (raw.length === 0) break;
  }
  zlib.push(...uint32(adler32(raw)));
  const header = new Uint8Array([...uint32(width), ...uint32(height), 8, 4, 0, 0, 0]);
  const bytes = [
    137, 80, 78, 71, 13, 10, 26, 10,
    ...chunk('IHDR', header),
    ...chunk('IDAT', Uint8Array.from(zlib)),
    ...chunk('IEND', new Uint8Array(0)),
  ];
  return Uint8Array.from(bytes);
}

/** Bruit de grain (points clairs et sombres, plus ou moins transparents), toujours le même pour une graine donnée. */
export function grainPixels(size: number, seed = 7): Uint8Array {
  let state = seed;
  const next = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const pixels = new Uint8Array(size * size * 2);
  for (let i = 0; i < size * size; i += 1) {
    const value = next();
    pixels[i * 2] = value < 0.5 ? 0 : 255;
    pixels[i * 2 + 1] = Math.round(Math.abs(value - 0.5) * 2 * 160);
  }
  return pixels;
}

const cachedGrain = new Map<number, string>();

/** Adresse `data:` de l'image de grain (fabriquée une seule fois par taille). */
export function grainDataUri(size = GRAIN_TILE): string {
  const known = cachedGrain.get(size);
  if (known) return known;
  const uri = `data:image/png;base64,${toBase64(encodeGrayAlphaPng(size, size, grainPixels(size)))}`;
  cachedGrain.set(size, uri);
  return uri;
}
