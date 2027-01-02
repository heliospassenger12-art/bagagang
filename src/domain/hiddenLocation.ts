/**
 * Photos et vidéos : efface la POSITION cachée dans le fichier (adresse de la maison, de l'hôtel…) avant l'envoi.
 * Le fichier garde exactement la même longueur : on remplace la position par des zéros, rien n'est déplacé.
 * L'image, son sens et sa date ne changent pas.
 */
const GPS_POINTER = 0x8825;
const TYPE_SIZES = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
const MAX_ENTRIES = 512;
/** Premiers blocs possibles d'un fichier HEIC, MOV ou MP4, et marques des photos. */
const BOXES = ['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'];
const PHOTO_BRAND = /^(hei|hev|mif|msf|avi)/;

function ascii(text: string): number[] {
  return [...text].map((char) => char.charCodeAt(0));
}

function indexOf(bytes: Uint8Array, wanted: readonly number[], from: number): number {
  for (let at = bytes.indexOf(wanted[0], from); at !== -1; at = bytes.indexOf(wanted[0], at + 1)) {
    if (wanted.every((value, index) => bytes[at + index] === value)) return at;
  }
  return -1;
}

/** Bloc EXIF (format TIFF) commençant à `start` : vide la partie GPS. `true` s'il y en avait une. */
function clearGps(bytes: Uint8Array, start: number): boolean {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const little = bytes[start] === 0x49 && bytes[start + 1] === 0x49;
  if (!little && !(bytes[start] === 0x4d && bytes[start + 1] === 0x4d)) return false;
  const fits = (at: number, length: number) => at >= start && at + length <= bytes.length;
  if (!fits(start, 8) || view.getUint16(start + 2, little) !== 42) return false;
  const main = start + view.getUint32(start + 4, little);
  if (!fits(main, 2)) return false;
  let cleared = false;
  const count = Math.min(view.getUint16(main, little), MAX_ENTRIES);
  for (let index = 0; index < count; index++) {
    const entry = main + 2 + index * 12;
    if (!fits(entry, 12)) break;
    if (view.getUint16(entry, little) !== GPS_POINTER) continue;
    const gps = start + view.getUint32(entry + 8, little);
    if (!fits(gps, 2)) continue;
    const gpsCount = Math.min(view.getUint16(gps, little), MAX_ENTRIES);
    for (let line = 0; line < gpsCount; line++) {
      const at = gps + 2 + line * 12;
      if (!fits(at, 12)) break;
      const length = (TYPE_SIZES[view.getUint16(at + 2, little)] ?? 0) * view.getUint32(at + 4, little);
      const value = start + view.getUint32(at + 8, little);
      if (length > 4 && fits(value, length)) bytes.fill(0, value, value + length);
      bytes.fill(0, at, at + 12);
    }
    // Une liste GPS vide : les lecteurs d'images n'y voient aucune position.
    bytes.fill(0, gps, gps + 2);
    cleared = true;
  }
  return cleared;
}

const isDigit = (value: number) => value >= 0x30 && value <= 0x39;

/** Texte XMP : « exif:GPSLatitude="45,46.07N" » ou « <exif:GPSLatitude>45,46.07N< » : chiffres remplacés par 0. */
function clearXmp(bytes: Uint8Array): void {
  const name = ascii('exif:GPS');
  for (let at = indexOf(bytes, name, 0); at !== -1; at = indexOf(bytes, name, at + name.length)) {
    let cursor = at + name.length;
    const end = Math.min(bytes.length, cursor + 200);
    while (cursor < end && bytes[cursor] !== 0x3d && bytes[cursor] !== 0x3e) cursor++; // = ou >
    cursor++;
    const quote = bytes[cursor] === 0x22 || bytes[cursor] === 0x27 ? bytes[cursor++] : 0x3c; // fin : guillemet ou <
    for (; cursor < end && bytes[cursor] !== quote; cursor++) if (isDigit(bytes[cursor])) bytes[cursor] = 0x30;
  }
}

/** Vidéos : position écrite en texte « +45.7678+004.8366+170.000/ » (norme ISO 6709). */
function clearVideo(bytes: Uint8Array): void {
  // Autre écriture (norme 3GPP) : un bloc « loci » avec la longitude et la latitude en chiffres.
  const loci = ascii('loci');
  for (let at = indexOf(bytes, loci, 4); at !== -1; at = indexOf(bytes, loci, at + 4)) {
    const size = (bytes[at - 4] << 24) | (bytes[at - 3] << 16) | (bytes[at - 2] << 8) | bytes[at - 1];
    if (size >= 27 && size < 1000 && at - 4 + size <= bytes.length) bytes.fill(0, at + 10, at - 4 + size);
  }
  const sign = (value: number) => value === 0x2b || value === 0x2d;
  const number = (from: number, digits: number): number => {
    if (!sign(bytes[from])) return -1;
    let at = from + 1;
    while (at < from + 1 + digits) if (!isDigit(bytes[at++])) return -1;
    if (bytes[at++] !== 0x2e || !isDigit(bytes[at])) return -1;
    while (at < bytes.length && isDigit(bytes[at])) at++;
    return at;
  };
  for (let at = 0; at < bytes.length - 12; at++) {
    if (!sign(bytes[at])) continue;
    const middle = number(at, 2);
    const end = middle === -1 ? -1 : number(middle, 3);
    if (end === -1) continue;
    for (; at < bytes.length && (sign(bytes[at]) || isDigit(bytes[at]) || bytes[at] === 0x2e); at++) {
      if (isDigit(bytes[at])) bytes[at] = 0x30;
    }
  }
}

function crc32(bytes: Uint8Array, from: number, to: number): number {
  let crc = 0xffffffff;
  for (let at = from; at < to; at++) {
    crc ^= bytes[at];
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** PNG : chaque bloc porte une somme de contrôle, refaite si le bloc a changé. */
function clearPng(bytes: Uint8Array): void {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let at = 8; at + 12 <= bytes.length; ) {
    const end = at + 8 + view.getUint32(at);
    if (end + 4 > bytes.length) return;
    const kind = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    if (kind === 'eXIf') clearGps(bytes, at + 8);
    if (kind === 'iTXt') clearXmp(bytes.subarray(at + 8, end));
    if (kind === 'eXIf' || kind === 'iTXt') view.setUint32(end, crc32(bytes, at + 4, end));
    at = end + 4;
  }
}

/** Octets à lire au début d'un bloc de vidéo pour connaître sa taille et son genre. */
export const VIDEO_BLOCK_HEADER = 16;

/**
 * Début d'un bloc de vidéo : sa taille, et s'il porte les images et le son (« mdat », bien trop lourd à parcourir et sans position).
 * `left` = ce qu'il reste du fichier à partir de ce bloc. `null` : bloc inhabituel, à traiter comme « tout le reste ».
 */
export function readVideoBlock(header: Uint8Array, left: number): { size: number; heavy: boolean } | null {
  if (header.length < 8) return null;
  const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
  let size = view.getUint32(0);
  if (size === 1 && header.length >= 16) size = view.getUint32(8) * 2 ** 32 + view.getUint32(12);
  if (size === 0) size = left;
  if (size < 8 || size > left) return null;
  return { size, heavy: String.fromCharCode(...header.subarray(4, 8)) === 'mdat' };
}

/** Vidéo : ses blocs de description, sans les images et le son. */
function videoNotes(bytes: Uint8Array): Uint8Array[] {
  const parts: Uint8Array[] = [];
  for (let at = 0; at + 8 <= bytes.length; ) {
    const block = readVideoBlock(bytes.subarray(at, at + VIDEO_BLOCK_HEADER), bytes.length - at);
    // Fichier inhabituel : on parcourt tout le reste, par prudence.
    if (!block) return [...parts, bytes.subarray(at)];
    if (!block.heavy) parts.push(bytes.subarray(at, at + block.size));
    at += block.size;
  }
  return parts;
}

/** Un bloc de description de vidéo, lu seul (gros fichiers, voir `services/locationFreeCopy.ts`). Modifié sur place. */
export function eraseVideoNotes(part: Uint8Array): void {
  clearXmp(part);
  clearVideo(part);
}

/** Vidéo (MOV, MP4) d'après ses 12 premiers octets. Une photo HEIC a la même enveloppe, mais pas la même marque. */
export function looksLikeVideo(start: Uint8Array): boolean {
  const text = (at: number, length: number) => String.fromCharCode(...start.subarray(at, at + length));
  return BOXES.includes(text(4, 4)) && !PHOTO_BRAND.test(text(8, 4));
}

/** Modifie `bytes` sur place. Un fichier qui n'est ni une photo ni une vidéo (PDF…) n'est pas touché. */
export function eraseHiddenLocation(bytes: Uint8Array): void {
  const text = (at: number, length: number) => String.fromCharCode(...bytes.subarray(at, at + length));
  if (text(1, 3) === 'PNG') return clearPng(bytes);
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const webp = text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP';
  const boxed = BOXES.includes(text(4, 4)); // HEIC, MOV, MP4
  if (looksLikeVideo(bytes)) {
    for (const part of videoNotes(bytes)) eraseVideoNotes(part);
    return;
  }
  // Photo brute (DNG, TIFF) : le fichier entier est un bloc EXIF.
  if (['II*\0', 'MM\0*'].includes(text(0, 4))) {
    clearGps(bytes, 0);
    clearXmp(bytes);
    return;
  }
  if (!jpeg && !webp && !boxed) return;
  const header = ascii('Exif\0\0');
  for (let at = indexOf(bytes, header, 0); at !== -1; at = indexOf(bytes, header, at + 1)) clearGps(bytes, at + header.length);
  if (webp) {
    const chunk = indexOf(bytes, ascii('EXIF'), 12);
    if (chunk !== -1) clearGps(bytes, chunk + 8);
  }
  clearXmp(bytes);
}
