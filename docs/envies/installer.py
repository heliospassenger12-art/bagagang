"""Range les dix affiches de « Où partir ? » dans l'app : `assets/images/envies/<envie>.webp` et `<envie>-mini.webp`.

    python3 -I docs/envies/installer.py <dossier des png>      (0.png … 9.png, dans l'ordre d'`ENVIES` ; demande Pillow et numpy)

Affiche aussi la couleur du haut de chaque ciel : elle prolonge l'image au-dessus (`src/ui/envieColors.ts`).
"""
import os
import sys

import numpy as np
from PIL import Image

ENVIES = ['cartes-postales', 'mer', 'montagne', 'grand-nord', 'villes', 'iles', 'histoire', 'nature', 'vignobles', 'hors-sentiers']
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'images', 'envies')
# Le carré de la vignette, là où l'affiche se reconnaît : (gauche, haut, côté), en part de la largeur.
MINI = {'cartes-postales': (0.05, 0.4, 0.8), 'mer': (0.2, 0.4, 0.8), 'montagne': (0.1, 0.2, 0.8), 'grand-nord': (0.15, 0.25, 0.85), 'villes': (0.2, 0.3, 0.8), 'iles': (0, 0.2, 0.8), 'histoire': (0.05, 0.25, 0.85), 'nature': (0.05, 0.5, 0.8), 'vignobles': (0.1, 0.1, 0.9), 'hors-sentiers': (0.1, 0.2, 0.85)}

os.makedirs(OUT, exist_ok=True)
for n, key in enumerate(ENVIES):
    image = Image.open(os.path.join(sys.argv[1], f'{n}.png')).convert('RGB')
    w = image.width
    image.resize((1080, 1440), Image.LANCZOS).save(os.path.join(OUT, f'{key}.webp'), quality=78, method=6)
    x, y, side = (round(v * w) for v in MINI[key])
    image.crop((x, y, x + side, y + side)).resize((264, 264), Image.LANCZOS).save(os.path.join(OUT, f'{key}-mini.webp'), quality=80, method=6)
    pixels = np.asarray(image)
    band = lambda a, b: '#%02X%02X%02X' % tuple(int(v) for v in np.median(pixels[int(a * len(pixels)):int(b * len(pixels))].reshape(-1, 3), 0))
    print(key, band(0, 0.03), band(0.9, 1), os.path.getsize(os.path.join(OUT, f'{key}.webp')) // 1024, 'Ko')
