/**
 * Un PDF fait d'images : une photo JPEG par page. Écrit à la main (le format est simple), pour ne pas ajouter une
 * bibliothèque à l'app. Fichier PUR.
 */
export interface PdfImagePage {
  /** Le fichier JPEG, tel quel. */
  jpeg: Uint8Array;
  /** Taille de l'image en pixels. */
  width: number;
  height: number;
}

/** Texte des propriétés du PDF : UTF-16 en hexadécimal, pour les accents. */
function hexText(text: string): string {
  return `<FEFF${Array.from({ length: text.length }, (_, index) => text.charCodeAt(index).toString(16).padStart(4, '0')).join('')}>`;
}

const bytesOf = (text: string) => Uint8Array.from(text, (letter) => letter.charCodeAt(0));

/**
 * Les morceaux du fichier, à mettre bout à bout (`new Blob(morceaux)`) : aucune copie des images. `bleed` : ce que
 * l'imprimeur coupera de chaque côté, écrit dans le fichier (cadre de coupe, « TrimBox »).
 */
export function imagePdf(pages: readonly PdfImagePage[], sheet: { width: number; height: number }, title: string, bleed = 0): Uint8Array[] {
  const cut = bleed > 0 ? ` /BleedBox [0 0 ${sheet.width} ${sheet.height}] /TrimBox [${bleed} ${bleed} ${sheet.width - bleed} ${sheet.height - bleed}]` : '';
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (part: Uint8Array | string) => {
    const bytes = typeof part === 'string' ? bytesOf(part) : part;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, write: () => void) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    write();
    push('\nendobj\n');
  };
  const stream = (head: string, bytes: Uint8Array) => {
    push(`<< ${head} /Length ${bytes.length} >>\nstream\n`);
    push(bytes);
    push('\nendstream');
  };

  // Quatre octets au-delà de 127 : le fichier est reconnu comme binaire.
  push(Uint8Array.from([...bytesOf('%PDF-1.4\n%'), 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  object(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
  object(2, () => push(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${4 + index * 3} 0 R`).join(' ')}] >>`));
  object(3, () => push(`<< /Title ${hexText(title)} /Producer (BagaGang) >>`));
  pages.forEach((page, index) => {
    const id = 4 + index * 3;
    object(id, () =>
      push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${sheet.width} ${sheet.height}]${cut} /Contents ${id + 1} 0 R /Resources << /XObject << /Im ${id + 2} 0 R >> >> >>`),
    );
    object(id + 1, () => stream('', bytesOf(`q ${sheet.width} 0 0 ${sheet.height} 0 0 cm /Im Do Q`)));
    object(id + 2, () =>
      stream(`/Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, page.jpeg),
    );
  });
  const start = length;
  const size = 4 + pages.length * 3;
  const rows = Array.from({ length: size - 1 }, (_, index) => `${String(offsets[index + 1]).padStart(10, '0')} 00000 n \n`).join('');
  push(`xref\n0 ${size}\n0000000000 65535 f \n${rows}trailer\n<< /Size ${size} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return parts;
}
