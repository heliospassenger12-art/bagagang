"""Découpe la planche des autocollants BagaGang (6 × 4, fond gris uni, liseré blanc) en images détourées.

    python3 -I docs/autocollants/decouper.py <planche.png>      (demande numpy, scipy et Pillow)

Écrit `assets/images/stickers/<nom>.webp`, `src/ui/stickers.ts` et `src/domain/postcardPictures.ts`
(leurs proportions). Consigne de la planche : `docs/autocollants/CONSIGNE.md`.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'assets', 'images', 'stickers')
NAMES = ['crew', 'selfie', 'writer', 'mailer', 'photographer', 'filmmaker',
         'paperPlane', 'trunk', 'instant', 'snapshots', 'scrapbook', 'worldGlobe',
         'parasol', 'sunsetIsle', 'chalet', 'beacon', 'scooter', 'van',
         'hotAir', 'regatta', 'cones', 'pizza', 'campfire', 'clapper']
BIG = 640
ALERT = '/** GÉNÉRÉ par `docs/autocollants/decouper.py` : ne pas modifier à la main. */\n'


HELPERS = '''
/** Dans l'ordre du choix des autocollants. */
export const PICTURE_STICKER_IDS = Object.keys(PICTURE_STICKERS) as [PictureStickerId, ...PictureStickerId[]];

export function isPictureSticker(id: string): id is PictureStickerId {
  return id in PICTURE_STICKERS;
}
'''


def main(path):
    sheet = Image.open(path).convert('RGB')
    if sheet.width > 5000:  # Le sigle d'une vraie marque sur le van : un simple rond crème à la place.
        k = sheet.width / 1900
        ImageDraw.Draw(sheet).ellipse([1589 * k, 673 * k, 1615 * k, 699 * k], fill=(238, 226, 200), outline=(43, 62, 74), width=6)
    ink = np.asarray(sheet, float)
    grey = np.median(ink[:40].reshape(-1, 3), 0)
    far = np.abs(ink - grey).max(2)
    # Le fond : tout ce qui est gris ET relié au bord de la planche (un gris à l'intérieur d'un dessin reste).
    zones, _ = ndimage.label(far < 26)
    edge = np.unique(np.concatenate([zones[0], zones[-1], zones[:, 0], zones[:, -1]]))
    back = np.isin(zones, edge[edge > 0])
    solid = ndimage.binary_opening(~back, iterations=2)
    blobs, count = ndimage.label(ndimage.binary_dilation(solid, iterations=14))
    boxes = ndimage.find_objects(blobs)
    sizes = ndimage.sum(solid, blobs, range(1, count + 1))
    cells = {}
    cw, ch = sheet.width / 6, sheet.height / 4
    for i, box in enumerate(boxes):
        if sizes[i] < 900:
            continue
        cy, cx = (box[0].start + box[0].stop) / 2, (box[1].start + box[1].stop) / 2
        cells.setdefault(int(cy / ch) * 6 + int(cx / cw), []).append(i + 1)
    os.makedirs(OUT, exist_ok=True)
    ratios = []
    for n, name in enumerate(NAMES):
        mask = np.isin(blobs, cells[n]) & solid
        ys, xs = np.nonzero(mask)
        t, b, l, r = ys.min() - 4, ys.max() + 5, xs.min() - 4, xs.max() + 5
        alpha = Image.fromarray((mask[t:b, l:r] * 255).astype('uint8')).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.6))
        art = sheet.crop((l, t, r, b)).convert('RGBA')
        art.putalpha(alpha)
        k = BIG / max(art.size)
        art = art.resize((round(art.width * k), round(art.height * k)), Image.LANCZOS)
        art.save(os.path.join(OUT, f'{name}.webp'), quality=86, method=6)
        ratios.append((name, round(art.width / art.height, 3)))
    with open(os.path.join(ROOT, 'src', 'domain', 'postcardPictures.ts'), 'w') as f:
        f.write(ALERT + '\n/** Autocollants illustrés de BagaGang : largeur divisée par hauteur. */\nexport const PICTURE_STICKERS = {\n')
        f.writelines(f'  {n}: {v},\n' for n, v in ratios)
        f.write('} as const;\n\nexport type PictureStickerId = keyof typeof PICTURE_STICKERS;\n' + HELPERS)
    with open(os.path.join(ROOT, 'src', 'ui', 'stickers.ts'), 'w') as f:
        f.write("import type { ImageSourcePropType } from 'react-native';\n\nimport type { PictureStickerId } from '@/domain/postcardPictures';\n\n" + ALERT)
        f.write('\n/** Les dessins des autocollants illustrés : sur les cartes postales, et pour égayer les pages de souvenirs. */\nexport const STICKER_PICTURES: Record<PictureStickerId, ImageSourcePropType> = {\n')
        f.writelines(f"  {n}: require('@/assets/images/stickers/{n}.webp'),\n" for n, _ in ratios)
        f.write('};\n')
    print(ratios)


main(sys.argv[1])
