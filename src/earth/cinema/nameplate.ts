/**
 * « BagaGang » écrit sur les flancs des véhicules : le nom de l'app, jamais celui d'une compagnie. TOUT est ici : pour changer de
 * police, remplacer `FONT.file` (et le fichier dans `public/earth/fonts/`), puis `npm run earth`. Rien n'est peint dans les
 * modèles : le nom est dessiné au chargement, puis projeté à plat sur chaque côté.
 */
import { brand } from '@/ui/brand';

import type { VehicleKind } from '../travellers/models';
import type { GL, Picture } from './gfx';

const FONT = { file: 'fonts/fredoka.ttf', family: 'BagaPlaque', weight: '600' };

/** Les couleurs du logo sur fond clair, sur fond Lagon, ou en autocollant bordé de clair (là où rien d'autre ne se lirait). */
type Finish = 'light' | 'dark' | 'sticker';

export interface Plate {
  finish: Finish;
  /** Milieu (avant, haut), puis largeur et hauteur, en part de la longueur du modèle. */
  at: readonly [forward: number, up: number, wide: number, high: number];
}

export const PLATES: Record<VehicleKind, Plate> = {
  plane: { finish: 'light', at: [0.06, 0.046, 0.25, 0.0625] },
  train: { finish: 'sticker', at: [0.03, 0.078, 0.28, 0.07] },
  coach: { finish: 'dark', at: [0.012, 0.122, 0.3, 0.075] },
  car: { finish: 'sticker', at: [-0.01, 0.265, 0.4, 0.1] },
  boat: { finish: 'dark', at: [0.0, 0.142, 0.42, 0.105] },
};

const { lagon, corail, soleil, sable } = brand.colors;
const INKS: Record<Finish, readonly [string, string, string]> = { light: [lagon, soleil, corail], dark: [sable, corail, soleil], sticker: [lagon, soleil, corail] };
/** Quatre fois plus large que haut, comme les plaques ci-dessus. */
const SIZE = { width: 1024, height: 256 };

async function loadFont(assets: string, version: string): Promise<string> {
  try {
    const face = new FontFace(FONT.family, `url(${JSON.stringify(`${assets}/${FONT.file}${version}`)})`);
    document.fonts.add(await face.load());
    return FONT.family;
  } catch {
    // Sans la police, les lettres rondes du téléphone.
    return 'ui-rounded, system-ui, sans-serif';
  }
}

/** Dessine le nom une fois pour toutes. */
export async function makePlate(gl: GL, finish: Finish, name: string, assets: string, version: string): Promise<Picture | null> {
  const family = await loadFont(assets, version);
  const canvas = document.createElement('canvas');
  Object.assign(canvas, SIZE);
  const pen = canvas.getContext('2d');
  if (!pen || gl.isContextLost()) return null;
  // Trois morceaux si c'est bien notre nom ; tout autre mot reste d'une seule couleur.
  const parts: readonly string[] = name === brand.name ? brand.wordmark : [name];
  const font = (size: number) => (pen.font = `${FONT.weight} ${size}px ${family}`);
  font(200);
  const edge = finish === 'sticker' ? 30 : 0;
  const size = Math.min(210, (200 * (SIZE.width - 60 - edge * 2)) / pen.measureText(name).width);
  font(size);
  pen.textBaseline = 'alphabetic';
  let x = (SIZE.width - pen.measureText(name).width) / 2;
  const y = SIZE.height * 0.5 + size * 0.27;
  if (edge) {
    pen.lineJoin = 'round';
    pen.lineWidth = edge * 1.5;
    pen.strokeStyle = sable;
    pen.strokeText(name, x, y);
  }
  parts.forEach((part, i) => {
    pen.fillStyle = INKS[finish][i];
    pen.fillText(part, x, y);
    x += pen.measureText(part).width;
  });
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  return { texture, target: gl.TEXTURE_2D };
}
