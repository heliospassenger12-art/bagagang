"""Casse le décor de chaque pochette en éclats de papier : ils volent vers nous quand on la choisit (`StartVeil`).

    python3 -I docs/pochettes/eclats.py      (demande numpy et Pillow)

Écrit `assets/images/start/<pochette>-eclats.webp` (une planche de cases) et `src/features/start/shards.ts` (leur place).
"""
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
ART = os.path.join(ROOT, 'assets', 'images', 'start')
SAND = np.array([0xF7, 0xF4, 0xEF], float)
# Ce que l'on voit du décor dans le cadre d'une pochette (`Pack.tsx` : 0,9 × 1,42 fois sa largeur, décor agrandi de 1,12) ;
# PACK : la largeur de la pochette, cadre compris, à la même échelle.
WIDE, TALL, PACK = 679, 1071, 754.5
CELL, COLS = 330, 4
# Point d'impact, puis des germes en anneaux : petits éclats au centre, grands sur les bords.
IMPACT = (0.5, 0.52)
RINGS = ((1, 0.0), (5, 0.2), (10, 0.47))
EDGE = 7


def seeds():
    rng = np.random.default_rng(12)
    points = []
    for count, radius in RINGS:
        for i in range(count):
            angle = 2 * np.pi * (i + rng.uniform(-0.22, 0.22)) / count + radius
            r = radius * rng.uniform(0.86, 1.14)
            points.append(((IMPACT[0] + np.cos(angle) * r) * WIDE, (IMPACT[1] + np.sin(angle) * r * 1.3) * TALL))
    return np.array(points)


def cells():
    points = seeds()
    y, x = np.mgrid[0:TALL, 0:WIDE]
    far = np.sqrt((x[None] - points[:, 0, None, None]) ** 2 + (y[None] - points[:, 1, None, None]) ** 2)
    owner = far.argmin(0)
    order = np.sort(far, 0)
    # Distance au bord : la tranche de papier, claire.
    rim = np.minimum.reduce([(order[1] - order[0]) / 2, x + 1, WIDE - x, y + 1, TALL - y])
    return [k for k in range(len(points)) if (owner == k).any()], owner, rim


def main():
    kept, owner, rim = cells()
    boxes = []
    for k in kept:
        ys, xs = np.nonzero(owner == k)
        boxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    big = max(max(b[2] - b[0], b[3] - b[1]) for b in boxes)
    scale = min(1, (CELL - 4) / big)
    rows = -(-len(kept) // COLS)
    for way in ('organize', 'import', 'ideas', 'future', 'past'):
        scene = Image.open(os.path.join(ART, f'{way}-fond.webp')).convert('RGB')
        left, top = (scene.width - WIDE) // 2, (scene.height - TALL) // 2
        ink = np.asarray(scene.crop((left, top, left + WIDE, top + TALL)), float)
        paper = np.clip((EDGE - rim) / 1.5, 0, 1)[..., None]
        ink = ink * (1 - paper) + SAND * paper
        sheet = Image.new('RGBA', (COLS * CELL, rows * CELL))
        for n, (k, (x0, y0, x1, y1)) in enumerate(zip(kept, boxes)):
            alpha = np.clip(rim[y0:y1, x0:x1], 0, 1) * (owner[y0:y1, x0:x1] == k) * 255
            piece = Image.fromarray(np.dstack([ink[y0:y1, x0:x1], alpha]).astype('uint8'), 'RGBA')
            piece = piece.resize((max(1, round((x1 - x0) * scale)), max(1, round((y1 - y0) * scale))), Image.LANCZOS)
            sheet.paste(piece, (n % COLS * CELL + (CELL - piece.width) // 2, n // COLS * CELL + (CELL - piece.height) // 2))
        path = os.path.join(ART, f'{way}-eclats.webp')
        sheet.save(path, quality=80, method=6)
        print(way, sheet.size, os.path.getsize(path) // 1024, 'Ko')
    lines = [
        '/** FICHIER GÉNÉRÉ par `docs/pochettes/eclats.py` : ne pas l\'éditer à la main. */',
        '/** La planche d\'éclats : cases carrées ; `cell` = côté d\'une case, en part de la largeur de la pochette. */',
        f'export const SHARD_SHEET = {{ columns: {COLS}, rows: {rows}, cell: {CELL / scale / PACK:.4f} }} as const;',
        '/** Milieu de chaque éclat depuis le milieu du décor, en part de la largeur de la pochette. */',
        'export const SHARDS: readonly (readonly [x: number, y: number])[] = [',
        *(f'  [{((x0 + x1) / 2 - WIDE / 2) / PACK:.3f}, {((y0 + y1) / 2 - TALL / 2) / PACK:.3f}],' for x0, y0, x1, y1 in boxes),
        '];',
    ]
    with open(os.path.join(ROOT, 'src', 'features', 'start', 'shards.ts'), 'w') as out:
        out.write('\n'.join(lines) + '\n')


main()
