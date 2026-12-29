/** Un code QR en un seul tracé, à remplir d'une couleur foncée sur fond blanc. Fichier PUR. */
import { create } from 'qrcode';

export interface QrDrawing {
  /** Côté du code, en carrés : c'est aussi le côté du dessin. */
  cells: number;
  path: string;
}

export function qrDrawing(text: string): QrDrawing {
  const { size, data } = create(text, { errorCorrectionLevel: 'M' }).modules;
  let path = '';
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!data[y * size + x]) continue;
      const from = x;
      while (x + 1 < size && data[y * size + x + 1]) x += 1;
      // Un rien plus haut qu'un carré : sans cela, l'impression laisse un fil blanc entre deux rangées.
      path += `M${from} ${y}h${x + 1 - from}v1.03h-${x + 1 - from}z`;
    }
  }
  return { cells: size, path };
}
