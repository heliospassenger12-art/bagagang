/**
 * La date de prise de vue rangée dans un JPEG : le navigateur ne la donne pas, il faut la lire. On ne sort QUE la date et
 * son décalage horaire, jamais le lieu ni l'appareil. Fichier PUR ; un fichier bizarre ou abîmé donne `null`.
 */
const WANTED: Record<number, string> = {
  0x0132: 'DateTime',
  0x9003: 'DateTimeOriginal',
  0x9004: 'DateTimeDigitized',
  0x9010: 'OffsetTime',
  0x9011: 'OffsetTimeOriginal',
  0x9012: 'OffsetTimeDigitized',
};
const EXIF_FOLDER = 0x8769;
const TEXT = 2;

/** Début du bloc TIFF dans le JPEG, ou -1. */
function findTiff(view: DataView): number {
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return -1;
  let at = 2;
  while (at + 10 <= view.byteLength) {
    const marker = view.getUint16(at);
    // Début de l'image elle-même, ou fichier abîmé : plus rien à lire.
    if (marker === 0xffda || marker >> 8 !== 0xff) return -1;
    if (marker === 0xffe1 && view.getUint32(at + 4) === 0x45786966) return at + 10;
    at += 2 + view.getUint16(at + 2);
  }
  return -1;
}

export function readJpegDates(bytes: Uint8Array): Record<string, string> | null {
  try {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const tiff = findTiff(view);
    if (tiff < 0) return null;
    const little = view.getUint16(tiff) === 0x4949;
    const u16 = (at: number) => view.getUint16(tiff + at, little);
    const u32 = (at: number) => view.getUint32(tiff + at, little);
    const found: Record<string, string> = {};
    const folder = (start: number, deep: boolean) => {
      const count = Math.min(u16(start), 200);
      for (let index = 0; index < count; index += 1) {
        const entry = start + 2 + index * 12;
        const tag = u16(entry);
        if (tag === EXIF_FOLDER && !deep) folder(u32(entry + 8), true);
        const name = WANTED[tag];
        if (!name || u16(entry + 2) !== TEXT) continue;
        const length = Math.min(u32(entry + 4), 40);
        const at = tiff + (length > 4 ? u32(entry + 8) : entry + 8);
        if (at + length > bytes.length) continue;
        found[name] = String.fromCharCode(...bytes.subarray(at, at + length)).replace(/\0[\s\S]*$/, '').trim();
      }
    };
    folder(u32(4), false);
    return Object.keys(found).length > 0 ? found : null;
  } catch {
    // Lecture hors du fichier : données abîmées.
    return null;
  }
}
