"""La mer de nuages du haut de l'accueil, prise au bas du décor de « Mon voyage de A à Z ». Aucun crédit, aucune image neuve.

    python3 -I docs/pochettes/nuages.py      (demande numpy, OpenCV et Pillow)

Écrit `assets/images/start/nuages.webp` : elle s'efface vers le haut, pour se poser sur le lagon de la marque.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ART = Path(__file__).resolve().parents[2] / 'assets' / 'images' / 'start'
# Le décor fait 800 × 1200 ; on garde le bas, à partir de cette ligne.
TOP = 875
# Le bout de billet, le petit avion et les pointillés qui y dépassent encore (en points du décor).
SCRAPS = (
    ((372, 960), (430, 888), (478, 906), (462, 950), (410, 992), (376, 970)),
    ((270, 850), (400, 850), (400, 922), (376, 960), (345, 960), (300, 928)),
    ((312, 934), (350, 934), (352, 972), (316, 972)),
)
DASHES = ((236, 875, 256, 910), (250, 900, 300, 922), (290, 914, 332, 936), (325, 928, 356, 972))

scene = cv2.imread(str(ART / 'organize-fond.webp'))[TOP:]
height, width = scene.shape[:2]
mask = np.zeros((height, width), np.uint8)
for points in SCRAPS:
    cv2.fillPoly(mask, [np.array([(x, y - TOP) for x, y in points], np.int32)], 255)
for x1, y1, x2, y2 in DASHES:
    cv2.line(mask, (x1, y1 - TOP), (x2, y2 - TOP), 255, 13)
scene = cv2.cvtColor(cv2.inpaint(scene, mask, 7, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)

fade = np.clip(np.arange(height) / (height * 0.42), 0, 1)
alpha = np.repeat((fade * fade * (3 - 2 * fade) * 255).astype(np.uint8)[:, None], width, axis=1)
Image.fromarray(np.dstack([scene, alpha]), 'RGBA').save(ART / 'nuages.webp', quality=82, method=6)
print(f'{width} × {height}')
